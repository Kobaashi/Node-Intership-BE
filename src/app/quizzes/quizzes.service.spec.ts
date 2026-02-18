import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';

import { QuizzesService } from './quizzes.service';
import { Quiz, QuizQuestion, QuizAnswerOption } from 'src/db/entity/quizzes.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { UserService } from '../user/user.service';
import { Role } from 'src/shared/enum/role.enum';
import { NewQuizDto } from 'src/shared/dto/quiz/quiz.dto';
import {
  UpdateQuizDto,
  UpdateQuestionDto,
  UpdateAnswerOptionDto,
} from 'src/shared/dto/quiz/updateQuiz.dto';

const mockUser = {
  id: 'user-123',
  auth0Id: 'auth0|test123',
  email: 'test@example.com',
};

const mockCompanyUser = {
  id: 'cu-123',
  user: mockUser,
  role: Role.ADMIN,
  company: { id: 'comp-123', name: 'TestCompany' },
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

describe('QuizzesService', () => {
  let service: QuizzesService;
  let quizRepo: Repository<Quiz>;
  let companyUserRepo: Repository<CompanyUser>;
  let quizQuestionRepo: Repository<QuizQuestion>;
  let paginationService: PaginationService;
  let userService: UserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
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
            find: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(QuizAnswerOption),
          useValue: {},
        },
        {
          provide: PaginationService,
          useValue: { paginate: jest.fn() },
        },
        {
          provide: UserService,
          useValue: { getUserByIdOrAuth0Id: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<QuizzesService>(QuizzesService);
    quizRepo = module.get<Repository<Quiz>>(getRepositoryToken(Quiz));
    companyUserRepo = module.get<Repository<CompanyUser>>(getRepositoryToken(CompanyUser));
    quizQuestionRepo = module.get<Repository<QuizQuestion>>(getRepositoryToken(QuizQuestion));
    paginationService = module.get<PaginationService>(PaginationService);
    userService = module.get<UserService>(UserService);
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
          correctOptionId: 'opt-1',
          options: ['Language', 'Framework'],
        },
      ],
    };

    it('should create a quiz successfully', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue(mockCompanyUser);

      (quizRepo.create as jest.Mock).mockReturnValue({
        ...mockQuizBase,
        title: newQuizDto.title,
        description: newQuizDto.description,
        frequencyInDays: newQuizDto.frequencyInDays,
        company: mockCompanyUser.company,
        createdBy: mockUser,
        questions: newQuizDto.question.map((q) => ({
          question: q.question,
          correctOptionId: q.correctOptionId,
          options: q.options.map((o) => ({ text: o })),
        })),
      });

      (quizRepo.save as jest.Mock).mockResolvedValue(mockQuizWithRelations);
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
          company: mockCompanyUser.company,
          createdBy: mockUser,
        }),
      );

      expect(quizRepo.save).toHaveBeenCalledTimes(1);
      expect(quizRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          title: newQuizDto.title,
          description: newQuizDto.description,
          frequencyInDays: newQuizDto.frequencyInDays,
          company: mockCompanyUser.company,
          createdBy: mockUser,
        }),
      );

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
          options: q.options.map((o: any) => ({ id: o.id, text: o.text })),
        })),
        message: 'Quiz successsfully created',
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
      (quizRepo.create as jest.Mock).mockReturnValue({ ...mockQuizBase, title: 'Test' });
      (quizRepo.save as jest.Mock).mockResolvedValue({ id: 'quiz-123' });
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

    const updateQuestionDto: UpdateQuestionDto = {
      question: 'Updated question?',
      correctOptionId: 'opt-2',
      options: [{ text: 'Option A' }, { text: 'Option B' }] as UpdateAnswerOptionDto[],
    };

    const updateAnswerDto: UpdateAnswerOptionDto = { text: 'Updated answer' };

    it('should update quiz successfully', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizQuestionRepo.find as jest.Mock).mockResolvedValue([mockQuizQuestion]);
      (quizQuestionRepo.save as jest.Mock).mockResolvedValue([mockQuizQuestion]);
      (quizRepo.save as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);

      const result = await service.updateQuiz(
        userId,
        quizId,
        companyName,
        updateDto,
        updateQuestionDto,
        updateAnswerDto,
      );

      expect(userService.getUserByIdOrAuth0Id).toHaveBeenCalledWith(userId);
      expect(quizRepo.findOne).toHaveBeenCalledWith({
        where: { id: quizId, company: { name: companyName } },
        relations: ['questions', 'questions.options', 'company'],
      });
      expect(quizQuestionRepo.find).toHaveBeenCalledWith({
        where: { quiz: { id: quizId } },
        relations: ['options'],
      });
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

    it('should throw NotFoundException when questions not found', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizQuestionRepo.find as jest.Mock).mockResolvedValue([]);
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
      (quizQuestionRepo.find as jest.Mock).mockResolvedValue([mockQuizQuestion]);
      (quizQuestionRepo.save as jest.Mock).mockResolvedValue([mockQuizQuestion]);
      (quizRepo.save as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);

      await service.updateQuiz(userId, quizId, companyName, partialUpdateDto);

      expect(quizRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Only Title Changed',
          description: mockQuizWithRelations.description,
          frequencyInDays: mockQuizWithRelations.frequencyInDays,
        }),
      );
    });

    it('should handle undefined update DTOs gracefully', async () => {
      (userService.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizQuestionRepo.find as jest.Mock).mockResolvedValue([mockQuizQuestion]);
      (quizQuestionRepo.save as jest.Mock).mockResolvedValue([mockQuizQuestion]);
      (quizRepo.save as jest.Mock).mockResolvedValue(mockQuizWithRelations);
      (quizRepo.findOne as jest.Mock).mockResolvedValue(mockQuizWithRelations);

      const result = await service.updateQuiz(
        userId,
        quizId,
        companyName,
        updateDto,
        undefined,
        undefined,
      );

      expect(result).toBeDefined();
      expect(result.message).toBe('Quiz successfully updated');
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
});
