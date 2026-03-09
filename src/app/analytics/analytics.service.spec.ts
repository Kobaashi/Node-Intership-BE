import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AnalyticsService } from './analytics.service';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { User } from 'src/db/entity/user.entity';
import { Quiz } from 'src/db/entity/quizzes.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let quizCompleteRepo: Repository<QuizComplete>;
  let userRepo: Repository<User>;
  let quizRepo: Repository<Quiz>;
  let companyUserRepo: Repository<CompanyUser>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: getRepositoryToken(QuizComplete),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Quiz),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(CompanyUser),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
    quizCompleteRepo = module.get<Repository<QuizComplete>>(getRepositoryToken(QuizComplete));
    userRepo = module.get<Repository<User>>(getRepositoryToken(User));
    quizRepo = module.get<Repository<Quiz>>(getRepositoryToken(Quiz));
    companyUserRepo = module.get<Repository<CompanyUser>>(getRepositoryToken(CompanyUser));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getUserPersonalAnalytics', () => {
    it('should return default values when no completions found', async () => {
      (quizCompleteRepo.find as jest.Mock).mockResolvedValue([]);

      const result = await service.getUserPersonalAnalytics('user-123');

      expect(result).toEqual({
        overallAverageScore: 0,
        rating: 0,
        quizDynamics: [],
        lastCompletions: [],
      });
    });

    it('should calculate analytics when completions exist', async () => {
      const mockCompletions = [
        {
          id: 'qc-1',
          user: { id: 'user-123' },
          quiz: { id: 'quiz-1', title: 'Test Quiz' },
          correctAnswers: 8,
          totalQuestions: 10,
          completedAt: new Date('2024-01-01'),
        },
      ];

      (quizCompleteRepo.find as jest.Mock)
        .mockResolvedValueOnce(mockCompletions)
        .mockResolvedValueOnce(mockCompletions);

      const result = await service.getUserPersonalAnalytics('user-123');

      expect(result.overallAverageScore).toBe(80);
      expect(result.rating).toBe(1);
      expect(result.quizDynamics).toHaveLength(1);
    });
  });

  describe('getCompanyUsersAnalytics', () => {
    it('should return empty array when no users in company', async () => {
      (companyUserRepo.find as jest.Mock).mockResolvedValue([]);

      const result = await service.getCompanyUsersAnalytics('comp-123');

      expect(result).toEqual([]);
    });

    it('should return user analytics with scores', async () => {
      const mockCompanyUsers = [{ user: { id: 'user-123' } }, { user: { id: 'user-456' } }];

      const mockUsers = [
        { id: 'user-123', firstName: 'John', secondName: 'Doe' },
        { id: 'user-456', firstName: 'Jane', secondName: 'Smith' },
      ];

      const mockCompletions = [
        {
          user: { id: 'user-123' },
          correctAnswers: 9,
          totalQuestions: 10,
          completedAt: new Date('2024-01-01'),
        },
      ];

      (companyUserRepo.find as jest.Mock).mockResolvedValue(mockCompanyUsers);
      (userRepo.find as jest.Mock).mockResolvedValue(mockUsers);
      (quizCompleteRepo.find as jest.Mock).mockResolvedValue(mockCompletions);

      const result = await service.getCompanyUsersAnalytics('comp-123');

      expect(result).toHaveLength(2);
      expect(result[0].averageScore).toBe(90);
      expect(result[0].userName).toBe('John Doe');
    });
  });
});
