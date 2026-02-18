import { getRepositoryToken } from '@nestjs/typeorm';
import { Quiz, QuizQuestion, QuizAnswerOption } from 'src/db/entity/quizzes.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { QuizzesController } from './quizzes.controller';
import { QuizzesService } from './quizzes.service';
import { Test, TestingModule } from '@nestjs/testing';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { UserService } from '../user/user.service';

describe('QuizzesController', () => {
  let controller: QuizzesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuizzesController],
      providers: [
        QuizzesService,
        {
          provide: getRepositoryToken(Quiz),
          useValue: {},
        },
        {
          provide: getRepositoryToken(QuizQuestion),
          useValue: {},
        },
        {
          provide: getRepositoryToken(QuizAnswerOption),
          useValue: {},
        },
        {
          provide: getRepositoryToken(CompanyUser),
          useValue: {},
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
      ],
    }).compile();

    controller = module.get<QuizzesController>(QuizzesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
