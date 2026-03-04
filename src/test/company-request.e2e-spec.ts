process.env.NODE_ENV = 'test';
require('dotenv').config({ path: '.env.test' });

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../db/entity/user.entity';
import { Company } from '../db/entity/company.entity';
import { CompanyUser } from '../db/entity/company_user.entity';
import { Status } from '../shared/enum/status.enum';
import { Role } from '../shared/enum/role.enum';
import * as jwt from 'jsonwebtoken';
import { UserRequest } from 'src/db/entity/request.entity';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { DatabaseHelper } from './helper/database.helper';
import { CompanyResponse } from 'src/shared/dto/company/company_response.dto';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';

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

describe('CompanyRequestController (e2e) - Accept Request', () => {
  let app: INestApplication<App>;
  let dbHelper: DatabaseHelper;
  let userRepo: Repository<User>;
  let companyRepo: Repository<Company>;
  let requestRepo: Repository<UserRequest>;
  let companyUserRepo: Repository<CompanyUser>;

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
        .useValue(mockAuth0Strategy)
        .overrideProvider('REDIS_CLIENT')
        .useValue(mockRedisClient)
        .overrideGuard(CompanyRoleGuard)
        .useValue({
          canActivate: () => true,
        })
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
              request.user = { id: payload.id, email: payload.email };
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
      requestRepo = dbHelper.getRepository<UserRequest>(UserRequest);
      companyUserRepo = dbHelper.getRepository<CompanyUser>(CompanyUser);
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

  it('✅ should allow company owner to accept user request', async () => {
    const owner = await userRepo.save({
      email: 'owner@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Owner',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const user = await userRepo.save({
      email: 'user@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'John',
      lastName: 'Doe',
      secondName: 'Doe',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'TestCompany',
      description: 'Test company',
      visible: 'visible',
      owner: owner,
    });

    await companyUserRepo.save({
      user: owner,
      company,
      role: Role.OWNER,
    });

    await requestRepo.save({
      user,
      company,
      message: 'Request to join',
      status: Status.PENDING,
    });

    const token = createAccessToken(owner);

    const response = await request(app.getHttpServer())
      .post('/request/accepted')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'TestCompany',
        userEmail: 'user@test.com',
      })
      .expect(201);

    expect(response.body).toMatchObject({
      status: Status.ACCEPTED,
    });
  });

  it('❌ should return 404 if company does not exist', async () => {
    const owner = await userRepo.save({
      email: 'owner@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Owner',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'ExistingCompany',
      description: 'Test',
      visible: 'visible',
      owner: owner,
    });
    await companyUserRepo.save({ user: owner, company, role: Role.OWNER });

    const token = createAccessToken(owner);

    const response = await request(app.getHttpServer())
      .post('/request/accepted')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'UnknownCompany',
        userEmail: 'user@test.com',
      })
      .expect(404);

    expect(response.body).toMatchObject({
      message: 'Company not found',
    });
  });

  it('❌ should return 403 if non-owner tries to accept request', async () => {
    const owner = await userRepo.save({
      email: 'owner@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Owner',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const notOwner = await userRepo.save({
      email: 'member@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Member',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'TestCompany',
      description: 'Test',
      visible: 'visible',
      owner: owner,
    });

    await companyUserRepo.save({ user: owner, company, role: Role.OWNER });

    const token = createAccessToken(notOwner);

    const response = await request(app.getHttpServer())
      .post('/request/accepted')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'TestCompany',
        userEmail: 'user@test.com',
      })
      .expect(403);

    expect(response.body).toMatchObject({
      statusCode: 403,
      message: 'Only company owner can accept this request',
    });
  });

  it('❌ should return 404 if no pending request exists', async () => {
    const owner = await userRepo.save({
      email: 'owner@test.com',
      passwordHash: await bcrypt.hash('hashed', 10),
      firstName: 'Owner',
      lastName: 'User',
      secondName: 'User',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'TestCompany',
      description: 'Test',
      visible: 'visible',
      owner: owner,
    });

    await companyUserRepo.save({ user: owner, company, role: Role.OWNER });

    const token = createAccessToken(owner);

    const response = await request(app.getHttpServer())
      .post('/request/accepted')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'TestCompany',
        userEmail: 'unknown@test.com',
      })
      .expect(404);

    expect(response.body.message).toMatch(/no pending invitation|request not found/i);
  });
});
