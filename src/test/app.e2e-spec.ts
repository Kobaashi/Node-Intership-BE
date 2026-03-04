process.env.NODE_ENV = 'test';
require('dotenv').config({ path: '.env.test' });

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from 'src/app.module';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import request from 'supertest';
import { App } from 'supertest/types';
import cookieParser from 'cookie-parser';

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

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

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
  });

  afterAll(async () => {
    await app?.close?.();
  });

  it('/ (GET)', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);

    expect(response.status).toBe(200);
  });
});
