import { getRepositoryToken } from '@nestjs/typeorm';
import { Quiz, QuizQuestion, QuizAnswerOption } from 'src/db/entity/quizzes.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { User } from 'src/db/entity/user.entity';
import { QuizzesController } from './quizzes.controller';
import { QuizzesService } from './quizzes.service';
import { Test, TestingModule } from '@nestjs/testing';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { UserService } from '../user/user.service';
import { CompanyService } from '../company/company.service';
import { RedisService } from 'src/shared/service/redis/redis.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('QuizzesController', () => {
  let controller: QuizzesController;
  let quizzesService: QuizzesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuizzesController],
      providers: [
        QuizzesService,
        {
          provide: getRepositoryToken(Quiz),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            softRemove: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(QuizQuestion),
          useValue: {
            find: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(QuizAnswerOption),
          useValue: {},
        },
        {
          provide: getRepositoryToken(CompanyUser),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(QuizComplete),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            save: jest.fn(),
          },
        },
        {
          provide: PaginationService,
          useValue: {
            paginate: jest.fn().mockResolvedValue({ data: [], total: 0 }),
          },
        },
        {
          provide: UserService,
          useValue: {
            getUserByIdOrAuth0Id: jest.fn().mockResolvedValue({
              id: 'test-user-id',
              auth0Id: 'auth0|test',
            }),
          },
        },
        {
          provide: CompanyService,
          useValue: {
            getCompanyByName: jest.fn().mockResolvedValue({
              id: 'test-company-id',
              name: 'TestCompany',
            }),
          },
        },
        {
          provide: RedisService,
          useValue: {
            get: jest.fn(),
            set: jest.fn().mockResolvedValue(true),
            del: jest.fn(),
            storeQuizAnswers: jest.fn().mockResolvedValue(true),
          },
        },
        {
          provide: EventEmitter2,
          useValue: {
            emit: jest.fn(),
            on: jest.fn(),
            once: jest.fn(),
            off: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<QuizzesController>(QuizzesController);
    quizzesService = module.get<QuizzesService>(QuizzesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
