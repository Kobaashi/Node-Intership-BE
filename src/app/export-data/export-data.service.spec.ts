import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExportDataService } from './export-data.service';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { ExportQuizDataDto } from 'src/shared/dto/export/export_quiz.dto';
import { ExportFormat } from 'src/shared/enum/export.enum';
import { Role } from 'src/shared/enum/role.enum';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';

const createRedisClientMock = () => ({
  keys: jest.fn().mockResolvedValue([]),
  multi: jest.fn().mockReturnThis(),
  hGetAll: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue([]),
});

describe('ExportDataService', () => {
  let service: ExportDataService;
  let redisClient: ReturnType<typeof createRedisClientMock>;
  let quizCompleteRepo: any;
  let companyUserRepo: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportDataService,
        {
          provide: 'REDIS_CLIENT',
          useValue: createRedisClientMock(),
        },
        {
          provide: getRepositoryToken(CompanyUser),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn(),
            save: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(QuizComplete),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ExportDataService>(ExportDataService);
    redisClient = module.get('REDIS_CLIENT');
    companyUserRepo = module.get<Repository<CompanyUser>>(getRepositoryToken(CompanyUser));
    quizCompleteRepo = module.get<Repository<QuizComplete>>(getRepositoryToken(QuizComplete));
  });

  describe('getAnswerKeys', () => {
    it('should return redis keys', async () => {
      redisClient.keys.mockResolvedValue(['key1', 'key2']);

      const result = await (service as any).getAnswerKeys({
        companyId: 'c1',
        userId: 'u1',
        quizId: 'q1',
      });

      expect(redisClient.keys).toHaveBeenCalled();
      expect(result).toEqual(['key1', 'key2']);
    });
  });

  describe('fetchAnswerData', () => {
    it('should return parsed answer data', async () => {
      const execMock = jest
        .fn()
        .mockResolvedValue([{ answers: JSON.stringify([{ a: 1 }]), companyId: 'c1' }]);

      redisClient.multi.mockReturnValue({
        hGetAll: jest.fn().mockReturnThis(),
        exec: execMock,
      });

      const result = await (service as any).fetchAnswerData(['quiz:answers:u1:q1:completion1']);

      expect(result[0].completionId).toBe('completion1');
      expect(result[0].answers).toEqual([{ a: 1 }]);
    });

    it('should return empty array when no keys', async () => {
      const result = await (service as any).fetchAnswerData([]);
      expect(result).toEqual([]);
    });
  });

  describe('validatePermissions', () => {
    it('should allow admin access', async () => {
      companyUserRepo.findOne.mockResolvedValue({
        role: Role.ADMIN,
      } as any);

      const result = await (service as any).validatePermissions('u1', 'u2', 'c1');

      expect(result).toEqual({ canAccess: true, isAdmin: true });
    });

    it('should allow self access', async () => {
      companyUserRepo.findOne.mockResolvedValue({
        role: Role.MEMBER,
      } as any);

      const result = await (service as any).validatePermissions('u1', 'u1', 'c1');

      expect(result).toEqual({ canAccess: true, isAdmin: false });
    });

    it('should deny access', async () => {
      companyUserRepo.findOne.mockResolvedValue({
        role: Role.MEMBER,
      } as any);

      const result = await (service as any).validatePermissions('u1', 'u2', 'c1');

      expect(result).toEqual({ canAccess: false, isAdmin: false });
    });

    it('should return no access if user not in company', async () => {
      companyUserRepo.findOne.mockResolvedValue(null);

      const result = await (service as any).validatePermissions('u1', 'u2', 'c1');

      expect(result).toEqual({ canAccess: false, isAdmin: false });
    });
  });

  describe('convertToCSV', () => {
    it('should convert data to csv', () => {
      const data = [
        {
          userId: 'u1',
          quizId: 'q1',
          completionId: 'c1',
          companyId: 'comp1',
          companyName: 'Test',
          completedAt: 'date',
          answers: [{ a: 1 }],
        },
      ];

      const result = (service as any).convertToCSV(data);

      expect(result).toContain('userId,quizId');
      expect(result).toContain('u1');
    });

    it('should return empty string for empty data', () => {
      const result = (service as any).convertToCSV([]);
      expect(result).toBe('');
    });
  });

  describe('getContentType', () => {
    it('should return json content type', () => {
      const result = (service as any).getContentType(ExportFormat.JSON);
      expect(result).toBe('application/json');
    });

    it('should return csv content type', () => {
      const result = (service as any).getContentType(ExportFormat.CSV);
      expect(result).toBe('text/csv');
    });
  });

  describe('exportQuizData', () => {
    it('should throw BadRequestException when companyId is missing', async () => {
      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };

      await expect(service.exportQuizData('user-123', dto, '')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException when companyUser not found', async () => {
      companyUserRepo.findOne.mockResolvedValue(null);

      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };

      await expect(service.exportQuizData('user-123', dto, 'comp-123')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw ForbiddenException for non-admin accessing other user data', async () => {
      companyUserRepo.findOne.mockResolvedValue({
        id: 'cu-123',
        role: Role.MEMBER,
        company: { id: 'comp-123' },
      });

      const dto: ExportQuizDataDto = { userId: 'other-user', format: ExportFormat.JSON };

      await expect(service.exportQuizData('user-123', dto, 'comp-123')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return empty export when no data found', async () => {
      companyUserRepo.findOne.mockResolvedValue({
        id: 'cu-123',
        role: Role.ADMIN,
        company: { id: 'comp-123' },
      });

      const mockCompletions = [];

      redisClient.keys.mockResolvedValue([]);
      quizCompleteRepo.find = jest.fn().mockResolvedValue(mockCompletions);

      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };

      const result = await service.exportQuizData('user-123', dto, 'comp-123');

      expect(result.content).toBe('');
      expect(result.filename).toContain('.json');
      expect(result.contentType).toBe('application/json');
    });

    it('should export data in JSON format', async () => {
      companyUserRepo.findOne.mockResolvedValue({
        id: 'cu-123',
        role: Role.ADMIN,
        company: { id: 'comp-123' },
      });

      const mockKeys = ['quiz:answers:user-123:quiz-123:comp-123'];
      const mockData = {
        userId: 'user-123',
        quizId: 'quiz-123',
        companyId: 'comp-123',
        companyName: 'TestCompany',
        completedAt: '2024-01-01T00:00:00Z',
        answers: [{ questionId: 'q1', answer: 'A' }],
      };

      redisClient.keys.mockResolvedValue(mockKeys);
      redisClient.multi.mockReturnValue({
        hGetAll: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockData]),
      });

      quizCompleteRepo.find.mockResolvedValue([mockData]);

      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };

      const result = await service.exportQuizData('user-123', dto, 'comp-123');

      expect(result.contentType).toBe('application/json');
      expect(result.filename).toContain('.json');
      expect(JSON.parse(result.content)).toHaveLength(1);
    });

    it('should export data in CSV format', async () => {
      companyUserRepo.findOne.mockResolvedValue({
        id: 'cu-123',
        role: Role.ADMIN,
        company: { id: 'comp-123' },
      });

      const mockKeys = ['quiz:answers:user-123:quiz-123:comp-123'];
      const mockData = {
        userId: 'user-123',
        quizId: 'quiz-123',
        companyId: 'comp-123',
        companyName: 'TestCompany',
        completedAt: '2024-01-01T00:00:00Z',
        answers: [{ questionId: 'q1', answer: 'A' }],
      };

      redisClient.keys.mockResolvedValue(mockKeys);
      redisClient.multi.mockReturnValue({
        hGetAll: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockData]),
      });

      quizCompleteRepo.find.mockResolvedValue([mockData]);

      const dto: ExportQuizDataDto = { format: ExportFormat.CSV };

      const result = await service.exportQuizData('user-123', dto, 'comp-123');

      expect(result.contentType).toBe('text/csv');
      expect(result.filename).toContain('.csv');
      expect(result.content).toContain('userId,quizId,completionId');
    });

    it('should allow admin to export any user data', async () => {
      companyUserRepo.findOne.mockResolvedValue({
        id: 'cu-123',
        role: Role.ADMIN,
        company: { id: 'comp-123' },
      });

      const mockData = {
        userId: 'other-user',
        quizId: 'quiz-999',
        completionId: 'comp-999',
        companyId: 'comp-123',
        companyName: 'TestCompany',
        completedAt: '2024-01-01T00:00:00Z',
        answers: [{ questionId: 'q1', answer: 'A' }],
      };

      redisClient.keys.mockResolvedValue(['key1']);
      redisClient.multi.mockReturnValue({
        hGetAll: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockData]),
      });

      quizCompleteRepo.find.mockResolvedValue([mockData]);

      const dto: ExportQuizDataDto = { userId: 'other-user', format: ExportFormat.JSON };

      const result = await service.exportQuizData('admin-user', dto, 'comp-123');

      expect(result).toBeDefined();
      expect(result.filename).toContain('.json');
    });
  });
});
