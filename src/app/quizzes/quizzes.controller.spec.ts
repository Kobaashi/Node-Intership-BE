import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { QuizzesController } from './quizzes.controller';
import { QuizzesService } from './quizzes.service';
import { Quiz, QuizQuestion, QuizAnswerOption } from 'src/db/entity/quizzes.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { User } from 'src/db/entity/user.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { UserService } from '../user/user.service';
import { CompanyService } from '../company/company.service';
import { RedisService } from 'src/shared/service/redis/redis.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Role } from 'src/shared/enum/role.enum';
import { NewQuizDto } from 'src/shared/dto/quiz/quiz.dto';
import { UpdateQuizDto } from 'src/shared/dto/quiz/updateQuiz.dto';
import { CompleteQuizDto } from 'src/shared/dto/quiz/complete_quiz.dto';

const createRedisServiceMock = () => ({
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
  storeQuizAnswers: jest.fn().mockResolvedValue(true),
});

describe('QuizzesController', () => {
  let controller: QuizzesController;
  let service: QuizzesService;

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
          provide: getRepositoryToken(CompanyUser),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(QuizQuestion),
          useValue: {
            create: jest.fn(),
            find: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(QuizAnswerOption),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
          },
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
          useValue: { save: jest.fn() },
        },
        {
          provide: PaginationService,
          useValue: { paginate: jest.fn() },
        },
        {
          provide: UserService,
          useValue: { getUserByIdOrAuth0Id: jest.fn() },
        },
        {
          provide: CompanyService,
          useValue: { getCompanyByName: jest.fn() },
        },
        {
          provide: RedisService,
          useValue: createRedisServiceMock(),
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
    service = module.get<QuizzesService>(QuizzesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
