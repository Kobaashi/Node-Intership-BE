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
  // Change types to 'any' to allow Jest mock methods (mockResolvedValue, etc.)
  let quizCompleteRepo: any;
  let userRepo: any;
  let quizRepo: any;
  let companyUserRepo: any;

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

  /* ============================================================
     calculateScore
  ============================================================ */
  describe('calculateScore', () => {
    it('should calculate percentage correctly', () => {
      const result = (service as any).calculateScore(5, 10);
      expect(result).toBe(50);
    });

    it('should return 0 if total is 0', () => {
      const result = (service as any).calculateScore(5, 0);
      expect(result).toBe(0);
    });
  });

  /* ============================================================
     groupByDate
  ============================================================ */
  describe('groupByDate', () => {
    it('should group quiz completions by date and average scores', () => {
      const completions = [
        { completedAt: new Date('2026-02-27'), correctAnswers: 2, totalQuestions: 4 },
        { completedAt: new Date('2026-02-27'), correctAnswers: 4, totalQuestions: 4 },
      ] as any;

      const result = (service as any).groupByDate(completions);
      expect(result[0].averageScore).toBe(75);
    });
  });

  /* ============================================================
     getUserIdsForCompany
  ============================================================ */
  describe('getUserIdsForCompany', () => {
    it('should return array of userIds', async () => {
      // Fixed: mockResolve -> mockResolvedValue
      companyUserRepo.find.mockResolvedValue([
        { user: { id: 'u1' } },
        { user: { id: 'u2' } },
      ] as any);

      const result = await (service as any).getUserIdsForCompany('c1');
      expect(result).toEqual(['u1', 'u2']);
    });
  });

  /* ============================================================
     getUserPersonalAnalytics
  ============================================================ */
  describe('getUserPersonalAnalytics', () => {
    const userId = 'u1';

    it('should return default if no completions', async () => {
      quizCompleteRepo.find.mockResolvedValue([]);

      const result = await service.getUserPersonalAnalytics(userId);
      expect(result.overallAverageScore).toBe(0);
      expect(result.rating).toBe(0);
      expect(result.quizDynamics).toEqual([]);
      expect(result.lastCompletions).toEqual([]);
    });

    it('should calculate analytics with completions', async () => {
      const completions = [
        {
          user: { id: userId },
          quiz: { id: 'q1', title: 'Quiz 1' },
          completedAt: new Date('2026-02-27'),
          correctAnswers: 4,
          totalQuestions: 5,
        },
      ] as any;

      quizCompleteRepo.find.mockResolvedValueOnce(completions).mockResolvedValueOnce(completions);

      const result = await service.getUserPersonalAnalytics(userId);
      expect(result.overallAverageScore).toBe(80);
      expect(result.rating).toBe(1);
      expect(result.quizDynamics.length).toBe(1);
      expect(result.lastCompletions.length).toBe(1);
    });
  });

  /* ============================================================
     getCompanyUsersAnalytics
  ============================================================ */
  describe('getCompanyUsersAnalytics', () => {
    const companyId = 'c1';

    it('should return empty array if no users', async () => {
      jest.spyOn(service as any, 'getUserIdsForCompany').mockResolvedValue([]);
      const result = await service.getCompanyUsersAnalytics(companyId);
      expect(result).toEqual([]);
    });

    it('should return analytics for users', async () => {
      jest.spyOn(service as any, 'getUserIdsForCompany').mockResolvedValue(['u1']);
      userRepo.find.mockResolvedValue([{ id: 'u1', firstName: 'A', secondName: 'B' }] as any);
      quizCompleteRepo.find.mockResolvedValue([
        { user: { id: 'u1' }, correctAnswers: 4, totalQuestions: 5, completedAt: new Date() },
      ] as any);

      const result = await service.getCompanyUsersAnalytics(companyId);
      expect(result[0].averageScore).toBe(80);
      expect(result[0].userName).toBe('A B');
    });
  });

  /* ============================================================
     getCompanyOverallDynamics
  ============================================================ */
  describe('getCompanyOverallDynamics', () => {
    const companyId = 'c1';

    it('should return empty if no users', async () => {
      jest.spyOn(service as any, 'getUserIdsForCompany').mockResolvedValue([]);
      const result = await service.getCompanyOverallDynamics(companyId);
      expect(result).toEqual([]);
    });

    it('should return grouped dynamics', async () => {
      jest.spyOn(service as any, 'getUserIdsForCompany').mockResolvedValue(['u1']);
      quizCompleteRepo.find.mockResolvedValue([
        {
          user: { id: 'u1' },
          correctAnswers: 4,
          totalQuestions: 5,
          completedAt: new Date('2026-02-27'),
        },
      ] as any);

      const result = await service.getCompanyOverallDynamics(companyId);
      expect(result[0].averageScore).toBe(80);
    });
  });
});
