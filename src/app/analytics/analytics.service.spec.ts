import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { Quiz } from 'src/db/entity/quizzes.entity';
import { User } from 'src/db/entity/user.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Repository, In } from 'typeorm';
import { NotFoundException } from '@nestjs/common';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let quizCompleteRepo: jest.Mocked<Repository<QuizComplete>>;
  let userRepo: jest.Mocked<Repository<User>>;
  let quizRepo: jest.Mocked<Repository<Quiz>>;
  let companyUserRepo: jest.Mocked<Repository<CompanyUser>>;

  beforeEach(async () => {
    quizCompleteRepo = { find: jest.fn() } as any;
    userRepo = { find: jest.fn() } as any;
    quizRepo = { find: jest.fn() } as any;
    companyUserRepo = { find: jest.fn(), findOne: jest.fn() } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        { provide: getRepositoryToken(QuizComplete), useValue: quizCompleteRepo },
        { provide: getRepositoryToken(User), useValue: userRepo },
        { provide: getRepositoryToken(Quiz), useValue: quizRepo },
        { provide: getRepositoryToken(CompanyUser), useValue: companyUserRepo },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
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

  /* ============================================================
     getUserDetailsForAdmin
  ============================================================ */
  describe('getUserDetailsForAdmin', () => {
    const companyId = 'c1';
    const userId = 'u1';

    it('should throw if user not in company', async () => {
      companyUserRepo.findOne.mockResolvedValue(null);
      await expect(service.getUserDetailsForAdmin(companyId, userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return details with dynamics', async () => {
      companyUserRepo.findOne.mockResolvedValue({} as any);
      const completions = [
        {
          quiz: { id: 'q1' },
          completedAt: new Date('2026-02-27'),
          correctAnswers: 4,
          totalQuestions: 5,
        },
      ] as any;
      quizCompleteRepo.find.mockResolvedValue(completions);

      const result = await service.getUserDetailsForAdmin(companyId, userId);
      expect(result[0].averageScore).toBe(80);
      expect(result[0].quizId).toBe('q1');
    });
  });
});
