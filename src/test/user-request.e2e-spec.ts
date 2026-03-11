process.env.NODE_ENV = 'test';
require('dotenv').config({ path: '.env.test' });

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { Repository } from 'typeorm';
import { User } from '../db/entity/user.entity';
import { Company } from '../db/entity/company.entity';
import { UserRequest } from 'src/db/entity/request.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Status } from '../shared/enum/status.enum';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import { DatabaseHelper } from './helper/database.helper';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';

const mockAuth0Strategy = {};

const mockRedisClient = {
  connect: jest.fn().mockResolvedValue(undefined),
  disconnect: jest.fn().mockResolvedValue(undefined),
  quit: jest.fn().mockResolvedValue(undefined),
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
  on: jest.fn().mockReturnThis(),
  removeAllListeners: jest.fn(),
};

describe('UserRequestController (e2e)', () => {
  let app: INestApplication<App>;
  let dbHelper: DatabaseHelper;
  let userRepo: Repository<User>;
  let companyRepo: Repository<Company>;
  let userRequestRepo: Repository<UserRequest>;

  const createAccessToken = (user: { id: string; email: string }) =>
    jwt.sign({ id: user.id, email: user.email }, process.env.TOKEN_SECRET || 'test-secret', {
      expiresIn: '1h',
    });

  beforeAll(async () => {
    try {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(Auth0Strategy)
        .useValue({})
        .overrideProvider('REDIS_CLIENT')
        .useValue(mockRedisClient)
        .overrideGuard(Jwt_Auth0Guard)
        .useValue({
          canActivate: (context: any) => {
            const request = context.switchToHttp().getRequest();
            const authHeader = request.headers.authorization;

            if (!authHeader?.startsWith('Bearer ')) {
              throw new (require('@nestjs/common').UnauthorizedException)('No token provided');
            }

            try {
              const token = authHeader.substring(7);
              const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
              request.user = {
                id: payload.id,
                email: payload.email,
                auth0Id: payload.auth0Id,
              };
              return true;
            } catch (e) {
              return false;
            }
          },
        })
        .compile();

      app = moduleFixture.createNestApplication();
      app.use(cookieParser());
      await app.init();

      dbHelper = new DatabaseHelper(app);
      userRepo = dbHelper.getRepository<User>(User);
      companyRepo = dbHelper.getRepository<Company>(Company);
      userRequestRepo = dbHelper.getRepository<UserRequest>(UserRequest);
    } catch (error) {
      console.error('❌ beforeAll failed:', error);
      throw error;
    }
  });

  beforeEach(async () => {
    await dbHelper?.clearDatabase?.();
  });

  afterAll(async () => {
    try {
      await app?.close?.();
    } catch (e) {}
  });

  it('✅ POST /user-request/send - success', async () => {
    const currentUser = await userRepo.save({
      email: 'testuser@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const companyOwner = await userRepo.save({
      email: 'owner@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Owner',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'TestCompany',
      description: 'Test company',
      visible: 'visible',
      owner: companyOwner,
    });

    const accessToken = createAccessToken(currentUser);

    const response = await request(app.getHttpServer())
      .post('/user-request/send')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ companyName: 'TestCompany', userEmail: 'testuser@test.com' })
      .expect(201);

    expect(response.body).toMatchObject({
      status: 'pending',
    });

    const savedRequest = await userRequestRepo.findOne({
      where: {
        user: { email: 'testuser@test.com' },
        company: { name: 'TestCompany' },
      },
    });
    expect(savedRequest).toBeDefined();
    expect(savedRequest?.status).toBe(Status.PENDING);
  });

  it('❌ POST /user-request/send - user not found → 401', async () => {
    const accessToken = createAccessToken({ email: 'nonexistent@test.com', id: 'fake-id' });

    const response = await request(app.getHttpServer())
      .post('/user-request/send')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ companyName: 'TestCompany', userEmail: 'nonexistent@test.com' })
      .expect(401);

    expect(response.body).toMatchObject({
      message: 'Such user dont exist',
      statusCode: 401,
    });
  });

  it('❌ POST /user-request/send - company not found → 404', async () => {
    const currentUser = await userRepo.save({
      email: 'testuser@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const accessToken = createAccessToken(currentUser);

    const response = await request(app.getHttpServer())
      .post('/user-request/send')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ companyName: 'NoCompany', userEmail: 'testuser@test.com' })
      .expect(404);

    expect(response.body).toMatchObject({
      message: 'Cannot find company',
      statusCode: 404,
    });
  });

  it('❌ POST /user-request/send - duplicate → 409', async () => {
    const currentUser = await userRepo.save({
      email: 'user@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const companyOwner = await userRepo.save({
      email: 'owner@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Owner',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'TestCompany',
      description: 'Test company',
      visible: 'visible',
      owner: companyOwner,
    });

    await userRequestRepo.save({
      user: currentUser,
      company,
      message: 'Invitation to company TestCompany',
      status: Status.PENDING,
    });

    const accessToken = createAccessToken(currentUser);

    const response = await request(app.getHttpServer())
      .post('/user-request/send')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ companyName: 'TestCompany', userEmail: 'user@test.com' })
      .expect(409);

    expect(response.body).toMatchObject({
      message: 'Request already sent',
      statusCode: 409,
    });
  });
});
