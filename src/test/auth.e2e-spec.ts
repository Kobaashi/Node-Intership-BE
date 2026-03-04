process.env.NODE_ENV = 'test';
require('dotenv').config({ path: '.env.test' });

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from 'src/app.module';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import request from 'supertest';
import { App } from 'supertest/types';
import { DatabaseHelper } from './helper/database.helper';
import { UserFactory } from './helper/user.factory';
import { Repository } from 'typeorm';
import { User } from 'src/db/entity/user.entity';
import { UserSession } from 'src/db/entity/userSession.entity';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';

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

describe('AuthController (e2e)', () => {
  let app: INestApplication<App>;
  let dbHelper: DatabaseHelper;
  let userFactory: UserFactory;
  let userRepo: Repository<User>;
  let sessionRepo: Repository<UserSession>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Auth0Strategy)
      .useValue(mockAuth0Strategy)
      .overrideProvider('REDIS_CLIENT')
      .useValue(mockRedisClient)
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();

    dbHelper = new DatabaseHelper(app);
    userRepo = dbHelper.getRepository(User);
    sessionRepo = dbHelper.getRepository(UserSession);
    userFactory = new UserFactory(userRepo, sessionRepo);
  });

  beforeEach(async () => {
    await dbHelper?.clearDatabase();
  });

  afterAll(async () => {
    try {
      await dbHelper?.close?.();
      await app?.close?.();
    } catch (e) {}
  });

  it('/auth/login (POST) - valid credentials → 201 + cookies', async () => {
    const testEmail = 'login-test@test.com';
    const testPassword = '123456';
    const passwordHash = await bcrypt.hash(testPassword, 10);

    await userRepo.save({
      email: testEmail,
      passwordHash,
      firstName: 'Login',
      lastName: 'Test',
      secondName: 'Testovich',
    });

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: testEmail, password: testPassword })
      .expect(201);

    expect(response.body).toEqual({
      email: testEmail,
      message: 'Login successful',
    });

    const cookies: string[] = Array.isArray(response.headers['set-cookie'])
      ? response.headers['set-cookie']
      : [response.headers['set-cookie']];

    expect(cookies.some((c) => c.startsWith('accessToken='))).toBe(true);
    expect(cookies.some((c) => c.startsWith('refreshToken='))).toBe(true);
  });

  it('/auth/login (POST) - wrong password → 401', async () => {
    await userRepo.save({
      email: 'wrong-pass@test.com',
      passwordHash: await bcrypt.hash('correct-password', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
    });

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'wrong-pass@test.com', password: 'wrong-password' })
      .expect(401);

    expect(response.body).toMatchObject({
      message: 'Invalid credentials',
      statusCode: 401,
    });
  });

  it('✅ /auth/refresh-token (POST) - valid token → new tokens', async () => {
    const { refreshToken } = await userFactory.createWithSession({
      email: 'refresh-success@test.com',
    });

    const response = await request(app.getHttpServer())
      .post('/auth/refresh-token')
      .set('Cookie', [`refreshToken=${refreshToken}`])
      .expect(201);

    expect(response.body).toEqual({
      message: 'Token refreshed successfully',
    });

    const cookies: string[] = Array.isArray(response.headers['set-cookie'])
      ? response.headers['set-cookie']
      : [response.headers['set-cookie']];

    expect(cookies.some((c) => c.startsWith('accessToken='))).toBe(true);
    expect(cookies.some((c) => c.startsWith('refreshToken='))).toBe(true);
  });

  it('❌ /auth/refresh-token (POST) - no token → 401', async () => {
    const response = await request(app.getHttpServer()).post('/auth/refresh-token').expect(401);

    expect(response.body).toMatchObject({
      message: 'No refresh token provided',
      statusCode: 401,
    });
  });

  it('❌ /auth/refresh-token (POST) - invalid token (no matching session) → 401', async () => {
    const fakeToken = crypto.randomBytes(64).toString('hex');

    const response = await request(app.getHttpServer())
      .post('/auth/refresh-token')
      .set('Cookie', [`refreshToken=${fakeToken}`])
      .expect(401);

    expect(response.body).toMatchObject({
      message: 'Invalid refresh token',
      statusCode: 401,
    });
  });

  it('❌ /auth/refresh-token (POST) - expired session in DB → 401', async () => {
    const { user } = await userFactory.createWithExpiredSession({
      email: 'expired-session@test.com',
    });

    const payload = { id: user.id, email: user.email };
    const signedToken = jwt.sign(payload, process.env.TOKEN_SECRET || 'test-secret', {
      expiresIn: '7d',
    });

    const response = await request(app.getHttpServer())
      .post('/auth/refresh-token')
      .set('Cookie', [`refreshToken=${signedToken}`])
      .expect(401);

    expect(response.body).toMatchObject({
      message: 'Invalid refresh token',
      statusCode: 401,
    });
  });

  it('❌ /auth/refresh-token (POST) - revoked session → 401', async () => {
    const { user } = await userFactory.createWithSession({
      email: 'revoked-session@test.com',
    });

    await sessionRepo.update({ userId: user.id }, { revoked: true });

    const payload = { id: user.id, email: user.email };
    const signedToken = jwt.sign(payload, process.env.TOKEN_SECRET || 'test-secret', {
      expiresIn: '7d',
    });

    const response = await request(app.getHttpServer())
      .post('/auth/refresh-token')
      .set('Cookie', [`refreshToken=${signedToken}`])
      .expect(401);

    expect(response.body).toMatchObject({
      message: 'Invalid refresh token',
      statusCode: 401,
    });
  });
});
