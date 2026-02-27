import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, In, MoreThan } from 'typeorm';
import {
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { QuizzesService } from './quizzes.service';
import { Quiz, QuizQuestion, QuizAnswerOption } from 'src/db/entity/quizzes.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { User } from 'src/db/entity/user.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { UserService } from '../user/user.service';
import { CompanyService } from '../company/company.service';
import { RedisService } from 'src/shared/service/redis/redis.service';
import { Role } from 'src/shared/enum/role.enum';
import { NewQuizDto } from 'src/shared/dto/quiz/quiz.dto';
import {
  UpdateQuizDto,
  UpdateQuestionDto,
  UpdateAnswerOptionDto,
} from 'src/shared/dto/quiz/updateQuiz.dto';
import { CompleteQuizDto, QuizAnswerDto } from 'src/shared/dto/quiz/complete_quiz.dto';

const mockUser = {
  id: 'user-123',
  auth0Id: 'auth0|test123',
  email: 'test@example.com',
  totalQuestionsAnswered: 0,
  totalCorrectAnswers: 0,
  overAllRating: 0,
};

const mockCompanyUser = {
  id: 'cu-123',
  user: mockUser,
  role: Role.ADMIN,
  company: { id: 'comp-123', name: 'TestCompany' },
};

const mockCompany = {
  id: 'comp-123',
  name: 'TestCompany',
};

const mockQuizBase = {
  id: 'quiz-123',
  frequencyInDays: 7,
  company: { id: 'comp-123', name: 'TestCompany' },
  createdBy: mockUser,
  questions: [],
};

const mockQuizWithRelations = {
  ...mockQuizBase,
  title: 'Test Quiz',
  description: 'Test Description',
  questions: [
    {
      id: 'q-1',
      question: 'What is 2+2?',
      correctOptionId: 'opt-1',
      options: [
        { id: 'opt-1', text: '4' },
        { id: 'opt-2', text: '5' },
      ],
    },
  ],
};

const mockQuizQuestion = {
  id: 'q-1',
  question: 'What is 2+2?',
  correctOptionId: 'opt-1',
  quiz: mockQuizBase,
  options: [{ id: 'opt-1', text: '4' }],
};

const mockQuizForCompletion = {
  ...mockQuizBase,
  id: 'quiz-123',
  frequencyInDays: 7,
  questions: [
    {
      id: 'q-1',
      question: 'What is 2+2?',
      correctOptionId: 'opt-1',
      options: [
        { id: 'opt-1', text: '4' },
        { id: 'opt-2', text: '5' },
      ],
    },
    {
      id: 'q-2',
      question: 'What is 3+3?',
      correctOptionId: 'opt-4',
      options: [
        { id: 'opt-3', text: '5' },
        { id: 'opt-4', text: '6' },
      ],
    },
  ],
};

const mockQuizComplete = {
  id: 'qc-123',
  user: { id: 'user-123' },
  quiz: { id: 'quiz-123' },
  company: { id: 'comp-123' },
  totalQuestions: 2,
  correctAnswers: 2,
  score: 1,
  answers: [
    { questionId: 'q-1', selectedOptionId: 'opt-1', isCorrect: true },
    { questionId: 'q-2', selectedOptionId: 'opt-4', isCorrect: true },
  ],
  completedAt: new Date(),
};

describe('QuizzesService', () => {
  let service: QuizzesService;
  let quizRepo: Repository<Quiz>;
  let companyUserRepo: Repository<CompanyUser>;
  let quizQuestionRepo: Repository<QuizQuestion>;
  let quizAnswerOptionRepo: Repository<QuizAnswerOption>;
  let quizCompleteRepo: Repository<QuizComplete>;
  let userRepo: Repository<User>;
  let paginationService: PaginationService;
  let userService: UserService;
  let companyService: CompanyService;
  let redisService: RedisService;
  let eventEmitter: EventEmitter2;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuizzesService,
        {
          provide: getRepositoryToken(Quiz),
          useValue: {
            create: jest.fn((dto) => ({ ...dto })),
            save: jest.fn((entities) =>
              Promise.resolve(Array.isArray(entities) ? entities : [entities]),
            ),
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
            create: jest.fn((dto) => ({ ...dto, id: dto.id || `q-${Date.now()}` })),
            find: jest.fn(),
            save: jest.fn((entities) =>
              Promise.resolve(Array.isArray(entities) ? entities : [entities]),
            ),
          },
        },
        {
          provide: getRepositoryToken(QuizAnswerOption),
          useValue: {
            create: jest.fn((dto, index) => ({
              ...dto,
              id: dto.id || `opt-${index || 1}`,
            })),
            save: jest.fn((entities) =>
              Promise.resolve(Array.isArray(entities) ? entities : [entities]),
            ),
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
          useValue: {
            save: jest.fn(),
          },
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

    service = module.get<QuizzesService>(QuizzesService);
    quizRepo = module.get<Repository<Quiz>>(getRepositoryToken(Quiz));
    companyUserRepo = module.get<Repository<CompanyUser>>(getRepositoryToken(CompanyUser));
    quizQuestionRepo = module.get<Repository<QuizQuestion>>(getRepositoryToken(QuizQuestion));
    quizAnswerOptionRepo = module.get<Repository<QuizAnswerOption>>(
      getRepositoryToken(QuizAnswerOption),
    );
    quizCompleteRepo = module.get<Repository<QuizComplete>>(getRepositoryToken(QuizComplete));
    userRepo = module.get<Repository<User>>(getRepositoryToken(User));
    paginationService = module.get<PaginationService>(PaginationService);
    userService = module.get<UserService>(UserService);
    companyService = module.get<CompanyService>(CompanyService);
    redisService = module.get<RedisService>(RedisService);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getQuizzes', () => {
    const companyName = 'TestCompany';
    const page = 1;
    const limit = 10;

    it('should return paginated quizzes for a company', async () => {
      const mockPaginatedResult = { data: [mockQuizWithRelations], total: 1 };
      (paginationService.paginate as jest.Mock).mockResolvedValue(mockPaginatedResult);

      const result = await service.getQuizzes(companyName, page, limit);

      expect(paginationService.paginate).toHaveBeenCalledWith(quizRepo, page, limit, {
        where: { company: { name: companyName } },
        relations: ['company'],
      });
      expect(result).toEqual({
        data: [
          {
            id: mockQuizWithRelations.id,
            title: mockQuizWithRelations.title,
            description: mockQuizWithRelations.description,
            frequencyInDays: mockQuizWithRelations.frequencyInDays,
            companyName: mockQuizWithRelations.company.name,
          },
        ],
        total: 1,
        page,
        limit,
      });
    });

    it('should return empty array when no quizzes found', async () => {
      (paginationService.paginate as jest.Mock).mockResolvedValue({ data: [], total: 0 });
      const result = await service.getQuizzes(companyName);
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should use default pagination values', async () => {
      (paginationService.paginate as jest.Mock).mockResolvedValue({ data: [], total: 0 });
      await service.getQuizzes(companyName);
      expect(paginationService.paginate).toHaveBeenCalledWith(quizRepo, 1, 10, expect.any(Object));
    });
  });

  describe('createQuiz', () => {
    const userId = 'user-123';
    const companyName = 'TestCompany';

    const newQuizDto: NewQuizDto = {
      title: 'New Quiz',
      description: 'New Description',
      frequencyInDays: 14,
      company: 'TestCompany',
      question: [
        {
          question: 'What is JS?',
          correctOptionId: '1',
          options: [{ text: 'Language' }, { text: 'Framework' }],
        },
      ],
    };

    it('should create a quiz successfully', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue(mockCompanyUser);

      (quizRepo.create as jest.Mock).mockImplementation((dto) => ({
        id: 'quiz-123',
        ...dto,
        company: mockCompany,
        createdBy: mockUser,
        questions: [],
      }));

      (quizRepo.save as jest.Mock).mockResolvedValue({
        id: 'quiz-123',
        title: newQuizDto.title,
        description: newQuizDto.description,
        frequencyInDays: newQuizDto.frequencyInDays,
        company: mockCompany,
        createdBy: mockUser,
        questions: [],
      });

      (quizAnswerOptionRepo.save as jest.Mock).mockResolvedValue([
        { id: 'opt-1', text: 'Language' },
        { id: 'opt-2', text: 'Framework' },
      ]);

      (quizQuestionRepo.save as jest.Mock).mockResolvedValue({
        id: 'q-1',
        question: 'What is JS?',
        correctOptionId: 'opt-1',
        options: [
          { id: 'opt-1', text: 'Language' },
          { id: 'opt-2', text: 'Framework' },
        ],
      });

      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);

      const result = await service.createQuiz(userId, companyName, newQuizDto);

      expect(userService.getUserByIdOrAuth0Id).toHaveBeenCalledWith(userId);

      expect(companyUserRepo.findOne).toHaveBeenCalledWith({
        where: {
          user: { id: userId },
          role: In([Role.OWNER, Role.ADMIN]),
          company: { name: companyName },
        },
        relations: ['company', 'user'],
      });

      expect(quizRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: newQuizDto.title,
          description: newQuizDto.description,
          company: mockCompany,
          createdBy: mockUser,
        }),
      );

      expect(quizRepo.save).toHaveBeenCalledTimes(1);

      expect(result).toEqual({
        id: mockQuizWithRelations.id,
        title: mockQuizWithRelations.title,
        description: mockQuizWithRelations.description,
        frequencyInDays: mockQuizWithRelations.frequencyInDays,
        companyId: mockQuizWithRelations.company.id,
        questions: mockQuizWithRelations.questions.map((q: any) => ({
          id: q.id,
          question: q.question,
          correctOptionId: q.correctOptionId,
          options: q.options.map((o: any) => ({
            id: o.id,
            text: o.text,
          })),
        })),
        message: 'Quiz successfully created',
      });
    });

    it('should throw UnauthorizedException when userId is missing', async () => {
      await expect(service.createQuiz('', companyName, newQuizDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw NotFoundException when user does not exist', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(null);

      await expect(service.createQuiz(userId, companyName, newQuizDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when user is not owner/admin', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.createQuiz(userId, companyName, newQuizDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when quiz not found after creation', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue(mockCompanyUser);

      (quizRepo.create as jest.Mock).mockReturnValue({
        ...mockQuizBase,
        title: 'Test',
        id: 'quiz-123',
      });

      (quizRepo.save as jest.Mock).mockResolvedValue({ id: 'quiz-123' });

      (quizAnswerOptionRepo.save as jest.Mock).mockResolvedValue([
        { id: 'opt-1', text: 'Language' },
      ]);

      (quizRepo.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.createQuiz(userId, companyName, newQuizDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateQuiz', () => {
    const userId = 'user-123';
    const quizId = 'quiz-123';
    const companyName = 'TestCompany';

    const updateDto: UpdateQuizDto = {
      title: 'Updated Title',
      description: 'Updated Description',
      frequencyInDays: 30,
      questions: [],
    };

    it('should update quiz successfully', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizRepo.save as jest.Mock).mockImplementation((entity) =>
        Promise.resolve({ ...entity, id: entity?.id || 'quiz-123' }),
      );
      (quizQuestionRepo.save as jest.Mock).mockResolvedValue(mockQuizWithRelations.questions);
      (quizRepo.findOne as jest.Mock)
        .mockResolvedValueOnce(mockQuizWithRelations)
        .mockResolvedValue(mockQuizWithRelations);

      const result = await service.updateQuiz(userId, quizId, companyName, updateDto);

      expect(userService.getUserByIdOrAuth0Id).toHaveBeenCalledWith(userId);
      expect(quizRepo.findOne).toHaveBeenCalledWith({
        where: { id: quizId, company: { name: companyName } },
        relations: ['questions', 'questions.options', 'company'],
      });
      expect(quizQuestionRepo.save).toHaveBeenCalled();
      expect(quizRepo.save).toHaveBeenCalled();
      expect(result.message).toBe('Quiz successfully updated');
    });

    it('should throw UnauthorizedException when userId is missing', async () => {
      await expect(service.updateQuiz('', quizId, companyName, updateDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw NotFoundException when user does not exist', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(null);
      await expect(service.updateQuiz(userId, quizId, companyName, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when quiz not found', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(null);
      await expect(service.updateQuiz(userId, quizId, companyName, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should update only provided fields (partial update)', async () => {
      const partialUpdateDto: UpdateQuizDto = {
        title: 'Only Title Changed',
        description: mockQuizWithRelations.description,
        frequencyInDays: mockQuizWithRelations.frequencyInDays,
        questions: [],
      };

      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizRepo.save as jest.Mock).mockImplementation((entity) =>
        Promise.resolve({ ...entity, id: entity?.id || 'quiz-123' }),
      );
      (quizQuestionRepo.save as jest.Mock).mockResolvedValue(mockQuizWithRelations.questions);
      (quizRepo.findOne as jest.Mock)
        .mockResolvedValueOnce(mockQuizWithRelations)
        .mockResolvedValue(mockQuizWithRelations);

      await service.updateQuiz(userId, quizId, companyName, partialUpdateDto);

      expect(quizRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Only Title Changed',
          description: mockQuizWithRelations.description,
          frequencyInDays: mockQuizWithRelations.frequencyInDays,
        }),
      );
    });

    it('should handle update with questions array', async () => {
      const updateWithQuestions: UpdateQuizDto = {
        title: 'Updated',
        description: 'Updated',
        frequencyInDays: 10,
        questions: [
          {
            id: 'q-1',
            question: 'New question?',
            correctOptionId: 'opt-2',
            options: [{ id: 'opt-1', text: 'New text' }],
          },
        ],
      };

      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizRepo.save as jest.Mock).mockImplementation((entity) =>
        Promise.resolve({ ...entity, id: entity?.id || 'quiz-123' }),
      );
      (quizQuestionRepo.save as jest.Mock).mockResolvedValue(mockQuizWithRelations.questions);
      (quizRepo.findOne as jest.Mock)
        .mockResolvedValueOnce(mockQuizWithRelations)
        .mockResolvedValue(mockQuizWithRelations);

      const result = await service.updateQuiz(userId, quizId, companyName, updateWithQuestions);

      expect(result.title).toBe('Updated');
      expect(quizQuestionRepo.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException when correctOptionId does not match any option', async () => {
      const invalidUpdate: UpdateQuizDto = {
        title: 'Test',
        description: 'Test',
        frequencyInDays: 5,
        questions: [
          {
            id: 'q-1',
            question: 'Test?',
            correctOptionId: 'non-existent-id',
            options: [],
          },
        ],
      };

      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);

      await expect(service.updateQuiz(userId, quizId, companyName, invalidUpdate)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('deleteQuiz', () => {
    const userId = 'user-123';
    const quizId = 'quiz-123';
    const companyName = 'TestCompany';

    it('should soft delete a quiz successfully', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizRepo.softRemove as jest.Mock).mockResolvedValue(mockQuizWithRelations);

      await service.deleteQuiz(userId, quizId, companyName);

      expect(userService.getUserByIdOrAuth0Id).toHaveBeenCalledWith(userId);
      expect(quizRepo.findOne).toHaveBeenCalledWith({
        where: { id: quizId, company: { name: companyName } },
        relations: ['questions', 'questions.options', 'company'],
      });
      expect(quizRepo.softRemove).toHaveBeenCalledWith(mockQuizWithRelations);
    });

    it('should throw UnauthorizedException when userId is missing', async () => {
      await expect(service.deleteQuiz('', quizId, companyName)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw NotFoundException when user does not exist', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(null);
      await expect(service.deleteQuiz(userId, quizId, companyName)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when quiz not found', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(null);
      await expect(service.deleteQuiz(userId, quizId, companyName)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should not call softRemove if quiz not found', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(null);
      try {
        await service.deleteQuiz(userId, quizId, companyName);
      } catch (e) {}
      expect(quizRepo.softRemove).not.toHaveBeenCalled();
    });
  });

  describe('completeQuiz', () => {
    const userId = 'user-123';
    const quizId = 'quiz-123';
    const companyName = 'TestCompany';

    const completeQuizDto: CompleteQuizDto = {
      quizId,
      companyName,
      answers: [{ selectedOptionId: 'opt-1' }, { selectedOptionId: 'opt-4' }],
    };

    beforeEach(() => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (companyService.getCompanyByName as jest.Mock).mockResolvedValue(mockCompany);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizForCompletion);
    });

    it('should complete quiz successfully with all correct answers', async () => {
      (quizCompleteRepo.create as jest.Mock).mockReturnValue(mockQuizComplete);
      (quizCompleteRepo.save as jest.Mock).mockResolvedValue(mockQuizComplete);
      (quizCompleteRepo.find as jest.Mock)
        .mockResolvedValueOnce([mockQuizComplete])
        .mockResolvedValueOnce([mockQuizComplete]);
      (userRepo.save as jest.Mock).mockResolvedValue(mockUser);
      (redisService.storeQuizAnswers as jest.Mock).mockResolvedValue(true);

      const result = await service.completeQuiz(userId, quizId, companyName, completeQuizDto);

      expect(companyService.getCompanyByName).toHaveBeenCalledWith(userId, companyName);
      expect(quizRepo.findOne).toHaveBeenCalledWith({
        where: { id: quizId, company: { name: companyName } },
        relations: ['questions', 'questions.options'],
      });
      expect(quizCompleteRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: { id: userId },
          quiz: { id: quizId },
          company: { id: mockCompany.id },
          totalQuestions: 2,
          correctAnswers: 2,
          score: 1,
        }),
      );
      expect(quizCompleteRepo.save).toHaveBeenCalled();
      expect(userRepo.save).toHaveBeenCalled();

      expect(redisService.storeQuizAnswers).toHaveBeenCalledWith(
        expect.objectContaining({
          userId,
          quizId,
          completionId: mockQuizComplete.id,
        }),
      );

      expect(result).toEqual({
        quizId,
        totalQuestions: 2,
        correctAnswers: 2,
        score: 1,
        companyRating: expect.any(Number),
        globalRating: expect.any(Number),
        message: 'Quiz completed successfully',
      });
    });

    it('should complete quiz with mixed correct/incorrect answers', async () => {
      const partialAnswersDto: CompleteQuizDto = {
        quizId,
        companyName,
        answers: [{ selectedOptionId: 'opt-1' }, { selectedOptionId: 'opt-3' }],
      };

      const partialCompletion = {
        ...mockQuizComplete,
        correctAnswers: 1,
        score: 0.5,
        answers: [
          { questionId: 'q-1', selectedOptionId: 'opt-1', isCorrect: true },
          { questionId: 'q-2', selectedOptionId: 'opt-3', isCorrect: false },
        ],
      };

      (quizCompleteRepo.create as jest.Mock).mockReturnValue(partialCompletion);
      (quizCompleteRepo.save as jest.Mock).mockResolvedValue(partialCompletion);
      (quizCompleteRepo.find as jest.Mock)
        .mockResolvedValueOnce([partialCompletion])
        .mockResolvedValueOnce([partialCompletion]);
      (userRepo.save as jest.Mock).mockResolvedValue(mockUser);
      (redisService.storeQuizAnswers as jest.Mock).mockResolvedValue(true);

      const result = await service.completeQuiz(userId, quizId, companyName, partialAnswersDto);

      expect(result.correctAnswers).toBe(1);
      expect(result.score).toBe(0.5);
    });

    it('should throw UnauthorizedException when userId is missing', async () => {
      await expect(service.completeQuiz('', quizId, companyName, completeQuizDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw NotFoundException when user does not exist', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(null);
      await expect(
        service.completeQuiz(userId, quizId, companyName, completeQuizDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when company does not exist', async () => {
      (companyService.getCompanyByName as jest.Mock).mockResolvedValue(null);
      await expect(
        service.completeQuiz(userId, quizId, companyName, completeQuizDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when quiz does not exist', async () => {
      (quizRepo.findOne as jest.Mock).mockResolvedValue(null);
      await expect(
        service.completeQuiz(userId, quizId, companyName, completeQuizDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when quiz retake frequency not met', async () => {
      const recentCompletion = { completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) };
      (quizCompleteRepo.findOne as jest.Mock).mockResolvedValue(recentCompletion);

      await expect(
        service.completeQuiz(userId, quizId, companyName, completeQuizDto),
      ).rejects.toThrow(ConflictException);
    });

    it('should allow retake when frequency period has passed', async () => {
      const oldCompletion = { completedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) };
      (quizCompleteRepo.findOne as jest.Mock).mockResolvedValue(oldCompletion);
      (quizCompleteRepo.create as jest.Mock).mockReturnValue(mockQuizComplete);
      (quizCompleteRepo.save as jest.Mock).mockResolvedValue(mockQuizComplete);
      (quizCompleteRepo.find as jest.Mock)
        .mockResolvedValueOnce([mockQuizComplete])
        .mockResolvedValueOnce([mockQuizComplete]);
      (userRepo.save as jest.Mock).mockResolvedValue(mockUser);
      (redisService.storeQuizAnswers as jest.Mock).mockResolvedValue(true);

      const result = await service.completeQuiz(userId, quizId, companyName, completeQuizDto);
      expect(result.message).toBe('Quiz completed successfully');
    });

    it('should throw BadRequestException for invalid optionId', async () => {
      const invalidDto: CompleteQuizDto = {
        quizId,
        companyName,
        answers: [{ selectedOptionId: 'invalid-opt-id' }],
      };
      await expect(service.completeQuiz(userId, quizId, companyName, invalidDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for duplicate answer to same question', async () => {
      const duplicateDto: CompleteQuizDto = {
        quizId,
        companyName,
        answers: [{ selectedOptionId: 'opt-1' }, { selectedOptionId: 'opt-2' }],
      };
      await expect(service.completeQuiz(userId, quizId, companyName, duplicateDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when not all questions answered', async () => {
      const incompleteDto: CompleteQuizDto = {
        quizId,
        companyName,
        answers: [{ selectedOptionId: 'opt-1' }],
      };
      await expect(
        service.completeQuiz(userId, quizId, companyName, incompleteDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should calculate and return company and global ratings', async () => {
      (quizCompleteRepo.create as jest.Mock).mockReturnValue(mockQuizComplete);
      (quizCompleteRepo.save as jest.Mock).mockResolvedValue(mockQuizComplete);
      (quizCompleteRepo.find as jest.Mock)
        .mockResolvedValueOnce([
          { correctAnswers: 3, totalQuestions: 4, user: mockUser },
          { correctAnswers: 2, totalQuestions: 2, user: mockUser },
        ])
        .mockResolvedValueOnce([{ correctAnswers: 5, totalQuestions: 6, user: mockUser }]);
      (userRepo.save as jest.Mock).mockResolvedValue(mockUser);
      (redisService.storeQuizAnswers as jest.Mock).mockResolvedValue(true);

      const result = await service.completeQuiz(userId, quizId, companyName, completeQuizDto);

      expect(result.companyRating).toBeCloseTo(0.8333, 4);
      expect(result.globalRating).toBeCloseTo(0.8333, 4);
    });

    it('should update user statistics after completion', async () => {
      const userWithStats = { ...mockUser, totalQuestionsAnswered: 0, totalCorrectAnswers: 0 };
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(userWithStats);
      (quizCompleteRepo.create as jest.Mock).mockReturnValue(mockQuizComplete);
      (quizCompleteRepo.save as jest.Mock).mockResolvedValue(mockQuizComplete);
      (quizCompleteRepo.find as jest.Mock)
        .mockResolvedValueOnce([mockQuizComplete])
        .mockResolvedValueOnce([mockQuizComplete]);
      (userRepo.save as jest.Mock).mockResolvedValue({
        ...userWithStats,
        totalQuestionsAnswered: 2,
        totalCorrectAnswers: 2,
        overAllRating: 1,
      });
      (redisService.storeQuizAnswers as jest.Mock).mockResolvedValue(true);

      await service.completeQuiz(userId, quizId, companyName, completeQuizDto);

      expect(userRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          totalQuestionsAnswered: 2,
          totalCorrectAnswers: 2,
          overAllRating: 1,
        }),
      );
    });

    it('should handle quiz with frequencyInDays = 0 (no retake restriction)', async () => {
      const noFrequencyQuiz = { ...mockQuizForCompletion, frequencyInDays: 0 };
      (quizRepo.findOne as jest.Mock).mockResolvedValue(noFrequencyQuiz);
      (quizCompleteRepo.create as jest.Mock).mockReturnValue(mockQuizComplete);
      (quizCompleteRepo.save as jest.Mock).mockResolvedValue(mockQuizComplete);
      (quizCompleteRepo.find as jest.Mock)
        .mockResolvedValueOnce([mockQuizComplete])
        .mockResolvedValueOnce([mockQuizComplete]);
      (userRepo.save as jest.Mock).mockResolvedValue(mockUser);
      (redisService.storeQuizAnswers as jest.Mock).mockResolvedValue(true);

      const result = await service.completeQuiz(userId, quizId, companyName, completeQuizDto);
      expect(quizCompleteRepo.findOne).not.toHaveBeenCalled();
      expect(result.message).toBe('Quiz completed successfully');
    });
  });
});
