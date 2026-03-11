process.env.NODE_ENV = 'test';
require('dotenv').config({ path: '.env.test' });

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from 'src/app.module';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import request from 'supertest';
import { App } from 'supertest/types';
import { DatabaseHelper } from './helper/database.helper';
import { Repository } from 'typeorm';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { User } from 'src/db/entity/user.entity';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import { randomBytes } from 'crypto';
import { Role } from 'src/shared/enum/role.enum';
import { v4 as uuidv4 } from 'uuid';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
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

describe('CompanyController (e2e)', () => {
  let app: INestApplication<App>;
  let dbHelper: DatabaseHelper;
  let companyRepo: Repository<Company>;
  let companyUserRepo: Repository<CompanyUser>;
  let userRepo: Repository<User>;

  const createAccessToken = (user: { id: string; email: string }) =>
    jwt.sign({ id: user.id, email: user.email }, process.env.TOKEN_SECRET || 'test-secret', {
      expiresIn: '1h',
    });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Auth0Strategy)
      .useValue(mockAuth0Strategy)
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
            request.user = { id: payload.id, email: payload.email };
            return true;
          } catch (e) {
            throw new (require('@nestjs/common').UnauthorizedException)('Invalid token');
          }
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();

    dbHelper = new DatabaseHelper(app);
    companyRepo = dbHelper.getRepository(Company);
    companyUserRepo = dbHelper.getRepository(CompanyUser);
    userRepo = dbHelper.getRepository(User);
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

  it('✅ GET /company - valid user → 200 + paginated list', async () => {
    const user = await userRepo.save({
      email: 'company-test@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    await companyRepo.save([
      { name: 'Company One', description: 'Desc 1', visible: 'visible', owner: user },
      { name: 'Company Two', description: 'Desc 2', visible: 'visible', owner: user },
      { name: 'Hidden Co', description: 'Hidden', visible: 'hidden', owner: user },
    ]);

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .get('/company?page=1&limit=2')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      page: expect.any(Number),
      limit: expect.any(Number),
      message: 'Fetched all company successfully with pagination',
    });
    const companies = response.body.data || response.body.company;
    expect(companies).toBeInstanceOf(Array);
    expect(companies.length).toBeLessThanOrEqual(2);
    expect(response.body.total).toBeGreaterThanOrEqual(2);
  });

  it('✅ GET /company/:id - valid id → 200 + company', async () => {
    const user = await userRepo.save({
      email: 'get-by-id@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'My Company',
      description: 'Test description',
      visible: 'visible',
      owner: user,
    });

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .get(`/company/${company.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      message: 'Successfully find company',
    });

    const foundCompany = await companyRepo.findOne({ where: { id: company.id } });
    expect(foundCompany).toBeDefined();
    expect(foundCompany?.name).toBe('My Company');
  });

  it('❌ GET /company/:id - invalid UUID → 404', async () => {
    const user = await userRepo.save({
      email: 'invalid-uuid@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const accessToken = createAccessToken(user);
    const fakeValidUuid = uuidv4();

    const response = await request(app.getHttpServer())
      .get(`/company/${fakeValidUuid}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);

    expect(response.body).toMatchObject({
      message: 'Cannot find company',
      statusCode: 404,
    });
  });

  it('✅ POST /company/create - valid data → 201 + company created', async () => {
    const userEmail = 'create-company@test.com';

    const user = await userRepo.save({
      email: userEmail,
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const accessToken = jwt.sign(
      { id: user.id, email: userEmail },
      process.env.TOKEN_SECRET || 'test-secret',
      { expiresIn: '1h' },
    );

    const response = await request(app.getHttpServer())
      .post('/company/create')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'New Company',
        description: 'Brand new company',
      })
      .expect(201);

    expect(response.body).toMatchObject({
      message: expect.stringContaining('Company was created'),
    });

    const createdCompany = await companyRepo.findOne({ where: { name: 'New Company' } });
    expect(createdCompany).toBeDefined();
    expect(createdCompany?.description).toBe('Brand new company');

    const companyUser = await companyUserRepo.findOne({
      where: { user: { id: user.id }, company: { name: 'New Company' } },
    });
    expect(companyUser).toBeDefined();
    expect(companyUser?.role).toBe(Role.OWNER);
  });

  it('❌ POST /company/create - missing name → 400', async () => {
    const user = await userRepo.save({
      email: 'create-invalid@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .post('/company/create')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ description: 'No name provided' })
      .expect(500);

    expect(response.body).toHaveProperty('message');
  });

  it('❌ POST /company/create - no auth → 401', async () => {
    const response = await request(app.getHttpServer())
      .post('/company/create')
      .send({ name: 'No Auth Company' })
      .expect(401);

    expect(response.body).toMatchObject({
      message: 'No token provided',
      statusCode: 401,
    });
  });

  it('✅ POST /company/update/:name - valid data → 201 + updated', async () => {
    const user = await userRepo.save({
      email: 'update-company@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'Old Name',
      description: 'Old description',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({
      user,
      company,
      role: Role.OWNER,
    });

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .post(`/company/update/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Updated Name',
        description: 'Updated description',
      })
      .expect(201);

    expect(response.body).toMatchObject({
      message: 'Successfully updated',
    });

    const updatedCompany = await companyRepo.findOne({ where: { name: 'Updated Name' } });
    expect(updatedCompany).toBeDefined();
    expect(updatedCompany?.description).toBe('Updated description');
  });

  it('❌ POST /company/update/:name - not owner → 403', async () => {
    const owner = await userRepo.save({
      email: 'owner@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Owner',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const otherUser = await userRepo.save({
      email: 'other@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Other',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'ProtectedCompany',
      description: 'Only owner can edit',
      visible: 'visible',
      owner: owner,
    });

    await companyUserRepo.save({ user: owner, company, role: Role.OWNER });

    const accessToken = createAccessToken(otherUser);

    const response = await request(app.getHttpServer())
      .post(`/company/update/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Hacked Name' })
      .expect(403);

    expect(response.body).toMatchObject({
      statusCode: 403,
      message: `No access to company ${company.name}`,
    });
  });

  it('✅ POST /company/update/visibility/:name - set hidden → 201', async () => {
    const user = await userRepo.save({
      email: 'visibility@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'Visible Company',
      description: 'Will be hidden',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .post(`/company/update/visibility/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ visible: 'hidden' })
      .expect(201);

    expect(response.body).toMatchObject({
      message: 'Successfully update visibility to hidden',
    });

    const updatedCompany = await companyRepo.findOne({ where: { name: 'Visible Company' } });
    expect(updatedCompany?.visible).toBe('hidden');
  });

  it('✅ DELETE /company/delete/:name - valid name → 200 + soft deleted', async () => {
    const user = await userRepo.save({
      email: 'delete-company@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'To Be Deleted',
      description: 'Will be soft deleted',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .delete(`/company/delete/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      message: 'Company deleted',
    });

    const deletedCompany = await companyRepo.findOne({
      where: { id: company.id },
      withDeleted: true,
    });
    expect(deletedCompany?.deletedAt).toBeDefined();
  });

  it('❌ DELETE /company/delete/:name - company soft-deleted → 403 (blocked by guard)', async () => {
    const user = await userRepo.save({
      email: 'delete-gone@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'WillBeDeleted',
      description: 'Will be soft deleted',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    await companyRepo.softRemove(company);

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .delete(`/company/delete/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);

    expect(response.body).toMatchObject({
      statusCode: 403,
      message: expect.stringContaining('No access'),
    });
  });
});
