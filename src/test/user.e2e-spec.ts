// src/test/user.e2e-spec.ts
// ============================================================================
// ✅ КРОК 1: ЗМІННІ ОТОВЧЕННЯ - ПЕРЕД БУДЬ-ЯКИМИ IMPORT!
// ============================================================================
process.env.NODE_ENV = 'test';
require('dotenv').config({ path: '.env.test' });

// ============================================================================
// ✅ КРОК 2: ІМПОРТИ
// ============================================================================
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from 'src/app.module';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import request from 'supertest';
import { App } from 'supertest/types';
import { DatabaseHelper } from './helper/database.helper';
import { Repository } from 'typeorm';
import { User } from 'src/db/entity/user.entity';
import * as bcrypt from 'bcrypt';

// ============================================================================
// ✅ КРОК 3: МОКИ
// ============================================================================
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

// ============================================================================
// ✅ КРОК 4: ТЕСТ-СУЙТ
// ============================================================================
describe('UserController (e2e)', () => {
  let app: INestApplication<App>;
  let dbHelper: DatabaseHelper;
  let userRepo: Repository<User>;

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
    await app.init();

    dbHelper = new DatabaseHelper(app);
    userRepo = dbHelper.getRepository(User);
  });

  beforeEach(async () => {
    await dbHelper?.clearDatabase();
  });

  afterAll(async () => {
    try {
      await dbHelper?.close?.();
      await app?.close?.();
    } catch (e) {
      // Ігноруємо помилки cleanup
    }
  });

  // ============================================================================
  // 🎯 ТЕСТ 1: POST /user/create - valid data → 201 + user created
  // ============================================================================
  it('✅ POST /user/create - valid data → 201 + user created', async () => {
    const userData = {
      firstName: 'Test',
      lastName: 'User', // ← Add if required by your User entity
      secondName: 'Testovich',
      email: 'newuser@test.com',
      password: 'password123', // ≥ 6 chars for MinLength validation
    };

    const response = await request(app.getHttpServer())
      .post('/user/create')
      .send(userData)
      .expect(201);

    expect(response.body).toMatchObject({
      message: 'Create user successfully',
      users: expect.arrayContaining([
        expect.objectContaining({
          email: userData.email,
          firstName: userData.firstName,
          secondName: userData.secondName,
        }),
      ]),
    });

    // Verify user in DB
    const dbUser = await userRepo.findOne({ where: { email: userData.email } });
    expect(dbUser).toBeDefined();
    expect(dbUser?.passwordHash).not.toBe(userData.password); // Must be hashed!
  });

  // ============================================================================
  // 🎯 ТЕСТ 2: POST /user/create - duplicate email → 400
  // ============================================================================
  it('❌ POST /user/create - duplicate email → 400', async () => {
    // Create user first
    await userRepo.save({
      email: 'duplicate@test.com',
      passwordHash: await bcrypt.hash('pass123', 10),
      firstName: 'First',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    // Try to create again with same email
    const response = await request(app.getHttpServer())
      .post('/user/create')
      .send({
        firstName: 'Second',
        lastName: 'User',
        secondName: 'Testovich',
        email: 'duplicate@test.com', // ← Same email
        password: 'password123',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      message: 'Email already in use', // ← Fixed typo from "alredy"
      statusCode: 400,
    });
  });
});
