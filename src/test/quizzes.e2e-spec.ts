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
import { Quiz, QuizQuestion, QuizAnswerOption } from 'src/db/entity/quizzes.entity';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { User } from 'src/db/entity/user.entity';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import { Role } from 'src/shared/enum/role.enum';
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

describe('QuizzesController (e2e)', () => {
  let app: INestApplication<App>;
  let dbHelper: DatabaseHelper;
  let quizRepo: Repository<Quiz>;
  let questionRepo: Repository<QuizQuestion>;
  let answerOptionRepo: Repository<QuizAnswerOption>;
  let companyRepo: Repository<Company>;
  let companyUserRepo: Repository<CompanyUser>;
  let userRepo: Repository<User>;
  let quizCompleteRepo: Repository<QuizComplete>;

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
            return false;
          }
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();

    dbHelper = new DatabaseHelper(app);
    quizRepo = dbHelper.getRepository(Quiz);
    questionRepo = dbHelper.getRepository(QuizQuestion);
    answerOptionRepo = dbHelper.getRepository(QuizAnswerOption);
    companyRepo = dbHelper.getRepository(Company);
    companyUserRepo = dbHelper.getRepository(CompanyUser);
    userRepo = dbHelper.getRepository(User);
    quizCompleteRepo = dbHelper.getRepository(QuizComplete);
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

  it('✅ GET /quizzes/:companyName - valid company → 200 + quizzes list', async () => {
    const user = await userRepo.save({
      email: 'quizzes-test@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'TestCompany',
      description: 'Test company for quizzes',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    await quizRepo.save([
      {
        title: 'Quiz One',
        description: 'First quiz',
        frequencyInDays: 7,
        company,
        createdBy: user,
      },
      {
        title: 'Quiz Two',
        description: 'Second quiz',
        frequencyInDays: 14,
        company,
        createdBy: user,
      },
    ]);

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .get('/quizzes/TestCompany?page=1&limit=2')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      data: expect.arrayContaining([
        expect.objectContaining({ title: 'Quiz One' }),
        expect.objectContaining({ title: 'Quiz Two' }),
      ]),
      page: expect.any(String),
      limit: expect.any(String),
      total: 2,
    });
  });

  it('✅ POST /quizzes/:companyName - valid data → 201 + quiz created', async () => {
    const user = await userRepo.save({
      email: 'create-quiz@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'QuizCompany',
      description: 'Company for quiz creation',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    const accessToken = createAccessToken(user);

    const quizData = {
      title: 'New Quiz',
      description: 'Brand new quiz',
      frequencyInDays: 7,
      question: [
        {
          question: 'What is 2 + 2?',
          correctOptionId: '1',
          options: [{ text: '3' }, { text: '4' }, { text: '5' }],
        },
      ],
    };

    const response = await request(app.getHttpServer())
      .post(`/quizzes/create/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send(quizData)
      .expect(201);

    expect(response.body).toMatchObject({
      message: 'Quiz successfully created',
      title: 'New Quiz',
      questions: expect.arrayContaining([
        expect.objectContaining({
          question: 'What is 2 + 2?',
          options: expect.arrayContaining([expect.objectContaining({ text: '4' })]),
        }),
      ]),
    });

    const savedQuiz = await quizRepo.findOne({
      where: { title: 'New Quiz' },
      relations: ['questions', 'questions.options'],
    });
    expect(savedQuiz).toBeDefined();
    expect(savedQuiz?.questions.length).toBe(1);
  });

  it('❌ POST /quizzes/:companyName - not owner → 404', async () => {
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
      description: 'Only owner can create quizzes',
      visible: 'visible',
      owner: owner,
    });

    await companyUserRepo.save({ user: owner, company, role: Role.OWNER });

    const accessToken = createAccessToken(otherUser);

    const response = await request(app.getHttpServer())
      .post(`/quizzes/create/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Hacked Quiz',
        description: 'Should fail',
        frequencyInDays: 7,
        question: [],
      })
      .expect(403);

    expect(response.body).toMatchObject({
      message: `No access to company ${company.name}`,
      statusCode: 403,
    });
  });

  it('✅ PUT /quizzes/:quizId/:companyName - valid data → 200 + updated', async () => {
    const user = await userRepo.save({
      email: 'update-quiz@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'UpdateCompany',
      description: 'Company for quiz update',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    const quiz = await quizRepo.save({
      title: 'Old Quiz',
      description: 'Old description',
      frequencyInDays: 7,
      company,
      createdBy: user,
    });

    const question = await questionRepo.save({
      question: 'Old question?',
      correctOptionId: '',
      quiz,
    });

    const option = await answerOptionRepo.save({
      text: 'Old option',
      question,
    });

    await questionRepo.update(question.id, { correctOptionId: option.id });

    const accessToken = createAccessToken(user);

    const updateData = {
      title: 'Updated Quiz',
      description: 'Updated description',
      frequencyInDays: 14,
      questions: [
        {
          id: question.id,
          question: 'Updated question?',
          correctOptionId: option.id,
          options: [{ id: option.id, text: 'Updated option' }],
        },
      ],
    };

    const response = await request(app.getHttpServer())
      .patch(`/quizzes/update/${quiz.id}/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send(updateData)
      .expect(200);

    expect(response.body).toMatchObject({
      message: 'Quiz successfully updated',
      title: 'Updated Quiz',
      description: 'Updated description',
      frequencyInDays: 14,
    });
  });

  it('✅ DELETE /quizzes/:quizId/:companyName - valid → 200 + soft deleted', async () => {
    const user = await userRepo.save({
      email: 'delete-quiz@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'DeleteCompany',
      description: 'Company for quiz delete',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    const quiz = await quizRepo.save({
      title: 'To Be Deleted',
      description: 'Will be soft deleted',
      frequencyInDays: 7,
      company,
      createdBy: user,
    });

    const accessToken = createAccessToken(user);

    const response = await request(app.getHttpServer())
      .delete(`/quizzes/delete/${quiz.id}/${company.name}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      status: 'success',
      message: 'Quiz deleted',
    });

    const deletedQuiz = await quizRepo.findOne({
      where: { id: quiz.id },
      withDeleted: true,
    });
    expect(deletedQuiz?.deletedAt).toBeDefined();
  });

  it('✅ POST /quizzes/:quizId/complete/:companyName - valid answers → 200 + results', async () => {
    const user = await userRepo.save({
      email: 'complete-quiz@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'CompleteCompany',
      description: 'Company for quiz completion',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    const quiz = await quizRepo.save({
      title: 'Math Quiz',
      description: 'Simple math questions',
      frequencyInDays: 0,
      company,
      createdBy: user,
    });

    const question1 = await questionRepo.save({
      question: 'What is 2 + 2?',
      correctOptionId: '',
      quiz,
    });

    const option1a = await answerOptionRepo.save({ text: '3', question: question1 });
    const option1b = await answerOptionRepo.save({ text: '4', question: question1 });
    const option1c = await answerOptionRepo.save({ text: '5', question: question1 });

    await questionRepo.update(question1.id, { correctOptionId: option1b.id });

    const question2 = await questionRepo.save({
      question: 'What is 3 × 3?',
      correctOptionId: '',
      quiz,
    });

    const option2a = await answerOptionRepo.save({ text: '6', question: question2 });
    const option2b = await answerOptionRepo.save({ text: '9', question: question2 });
    const option2c = await answerOptionRepo.save({ text: '12', question: question2 });

    await questionRepo.update(question2.id, { correctOptionId: option2b.id });

    const accessToken = createAccessToken(user);

    const completionData = {
      answers: [{ selectedOptionId: option1b.id }, { selectedOptionId: option2b.id }],
    };

    const response = await request(app.getHttpServer())
      .post(`/quizzes/${company.name}/${quiz.id}/complete`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send(completionData)
      .expect(200);

    expect(response.body).toMatchObject({
      quizId: quiz.id,
      totalQuestions: 2,
      correctAnswers: 2,
      score: 1,
      message: 'Quiz completed successfully',
    });

    const completion = await quizCompleteRepo.findOne({
      where: { user: { id: user.id }, quiz: { id: quiz.id } },
    });
    expect(completion).toBeDefined();
    expect(Number(completion?.score)).toBe(1);

    const updatedUser = await userRepo.findOne({ where: { id: user.id } });
    expect(updatedUser?.totalQuestionsAnswered).toBe(2);
    expect(updatedUser?.totalCorrectAnswers).toBe(2);
    expect(Number(updatedUser?.overAllRating)).toBe(1);
  });

  it('❌ POST /quizzes/:quizId/complete/:companyName - frequency cooldown → 409', async () => {
    const user = await userRepo.save({
      email: 'cooldown@test.com',
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      deletedAt: null,
    });

    const company = await companyRepo.save({
      name: 'CooldownCompany',
      description: 'Company with frequency',
      visible: 'visible',
      owner: user,
    });

    await companyUserRepo.save({ user, company, role: Role.OWNER });

    const quiz = await quizRepo.save({
      title: 'Cooldown Quiz',
      description: 'Has 7-day frequency',
      frequencyInDays: 7,
      company,
      createdBy: user,
    });

    const question = await questionRepo.save({
      question: 'Test?',
      correctOptionId: '',
      quiz,
    });

    const correctOption = await answerOptionRepo.save({ text: 'Correct', question });
    await questionRepo.update(question.id, { correctOptionId: correctOption.id });

    const accessToken = createAccessToken(user);

    await request(app.getHttpServer())
      .post(`/quizzes/${company.name}/${quiz.id}/complete`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ answers: [{ selectedOptionId: correctOption.id }] })
      .expect(200);

    const response = await request(app.getHttpServer())
      .post(`/quizzes/${company.name}/${quiz.id}/complete`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ answers: [{ selectedOptionId: correctOption.id }] })
      .expect(409);

    expect(response.body).toMatchObject({
      message: expect.stringContaining('can retake'),
      statusCode: 409,
    });
  });
});
