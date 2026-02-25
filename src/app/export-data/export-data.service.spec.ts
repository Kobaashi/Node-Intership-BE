import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ExportDataService } from './export-data.service';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { ExportQuizDataDto } from 'src/shared/dto/export/export_quiz.dto';
import { ExportFormat } from 'src/shared/enum/export.enum';
import { Role } from 'src/shared/enum/role.enum';

const createRedisClientMock = () => ({
  keys: jest.fn().mockResolvedValue([]),
  multi: jest.fn().mockReturnThis(),
  hGetAll: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue([]),
});

describe('ExportDataService', () => {
  let service: ExportDataService;
  let redisClient: ReturnType<typeof createRedisClientMock>;
  let companyUserRepo: Repository<CompanyUser>;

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
      ],
    }).compile();

    service = module.get<ExportDataService>(ExportDataService);
    redisClient = module.get('REDIS_CLIENT');
    companyUserRepo = module.get<Repository<CompanyUser>>(getRepositoryToken(CompanyUser));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('exportQuizData', () => {
    it('should throw BadRequestException when companyId is missing', async () => {
      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };

      await expect(service.exportQuizData('user-123', dto, '')).rejects.toThrow(
        'Company id dont provided',
      );
    });

    it('should throw NotFoundException when companyUser not found', async () => {
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue(null);

      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };

      await expect(service.exportQuizData('user-123', dto, 'comp-123')).rejects.toThrow(
        'Such user dont find in such company',
      );
    });

    it('should return empty export when no data found', async () => {
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue({
        id: 'cu-123',
        role: Role.ADMIN,
        company: { id: 'comp-123' },
      });

      (redisClient.keys as jest.Mock).mockResolvedValue([]);

      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };

      const result = await service.exportQuizData('user-123', dto, 'comp-123');

      expect(result.content).toBe('');
      expect(result.filename).toContain('export.json');
      expect(result.contentType).toBe('application/json');
    });

    it('should export data in JSON format', async () => {
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue({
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
        answers: JSON.stringify([{ questionId: 'q1', answer: 'A' }]),
      };

      (redisClient.keys as jest.Mock).mockResolvedValue(mockKeys);
      (redisClient.multi as jest.Mock).mockReturnValue({
        hGetAll: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockData]),
      });

      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };

      const result = await service.exportQuizData('user-123', dto, 'comp-123');

      expect(result.contentType).toBe('application/json');
      expect(result.filename).toContain('.json');
      expect(JSON.parse(result.content)).toHaveLength(1);
    });

    it('should export data in CSV format', async () => {
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue({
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
        answers: JSON.stringify([{ questionId: 'q1', answer: 'A' }]),
      };

      (redisClient.keys as jest.Mock).mockResolvedValue(mockKeys);
      (redisClient.multi as jest.Mock).mockReturnValue({
        hGetAll: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockData]),
      });

      const dto: ExportQuizDataDto = { format: ExportFormat.CSV };

      const result = await service.exportQuizData('user-123', dto, 'comp-123');

      expect(result.contentType).toBe('text/csv');
      expect(result.filename).toContain('.csv');
      expect(result.content).toContain('userId,quizId,completionId');
    });

    it('should throw ForbiddenException for non-admin accessing other user data', async () => {
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue({
        id: 'cu-123',
        role: Role.MEMBER,
        company: { id: 'comp-123' },
      });

      const dto: ExportQuizDataDto = { userId: 'other-user', format: ExportFormat.JSON };

      await expect(service.exportQuizData('user-123', dto, 'comp-123')).rejects.toThrow(
        'You dont have enough permissions',
      );
    });

    it('should allow admin to export any user data', async () => {
      (companyUserRepo.findOne as jest.Mock).mockResolvedValue({
        id: 'cu-123',
        role: Role.ADMIN,
        company: { id: 'comp-123' },
      });

      (redisClient.keys as jest.Mock).mockResolvedValue([]);

      const dto: ExportQuizDataDto = { userId: 'other-user', format: ExportFormat.JSON };

      const result = await service.exportQuizData('admin-user', dto, 'comp-123');

      expect(result).toBeDefined();
      expect(result.filename).toContain('export.json');
    });
  });
});
