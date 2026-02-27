import { Test, TestingModule } from '@nestjs/testing';
import { ExportDataService } from './export-data.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Repository } from 'typeorm';
import { Role } from 'src/shared/enum/role.enum';
import { ExportFormat } from 'src/shared/enum/export.enum';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';

describe('ExportDataService', () => {
  let service: ExportDataService;
  let redis: any;
  let companyUserRepo: jest.Mocked<Repository<CompanyUser>>;

  beforeEach(async () => {
    redis = {
      keys: jest.fn(),
      multi: jest.fn(),
    };

    companyUserRepo = {
      findOne: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportDataService,
        { provide: 'REDIS_CLIENT', useValue: redis },
        {
          provide: getRepositoryToken(CompanyUser),
          useValue: companyUserRepo,
        },
      ],
    }).compile();

    service = module.get<ExportDataService>(ExportDataService);
  });

  describe('getAnswerKeys', () => {
    it('should return redis keys', async () => {
      redis.keys.mockResolvedValue(['key1', 'key2']);

      const result = await (service as any).getAnswerKeys({
        companyId: 'c1',
        userId: 'u1',
        quizId: 'q1',
      });

      expect(redis.keys).toHaveBeenCalled();
      expect(result).toEqual(['key1', 'key2']);
    });
  });

  describe('fetchAnswerData', () => {
    it('should return parsed answer data', async () => {
      const execMock = jest
        .fn()
        .mockResolvedValue([{ answers: JSON.stringify([{ a: 1 }]), companyId: 'c1' }]);

      redis.multi.mockReturnValue({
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

    it('should throw if user not in company', async () => {
      companyUserRepo.findOne.mockResolvedValue(null);

      await expect((service as any).validatePermissions('u1', 'u2', 'c1')).rejects.toThrow(
        NotFoundException,
      );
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
    const dto = {
      format: ExportFormat.JSON,
      userId: 'u1',
      quizId: 'q1',
    };

    it('should throw if companyId missing', async () => {
      await expect(service.exportQuizData('u1', dto as any, '')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw forbidden if no access', async () => {
      jest.spyOn<any, any>(service, 'validatePermissions').mockResolvedValue({
        canAccess: false,
        isAdmin: false,
      });

      await expect(service.exportQuizData('u1', dto as any, 'c1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return empty export if no keys', async () => {
      jest.spyOn<any, any>(service, 'validatePermissions').mockResolvedValue({
        canAccess: true,
        isAdmin: false,
      });

      jest.spyOn<any, any>(service, 'getAnswerKeys').mockResolvedValue([]);

      const result = await service.exportQuizData('u1', dto as any, 'c1');

      expect(result.content).toBe('');
    });

    it('should export JSON', async () => {
      jest.spyOn<any, any>(service, 'validatePermissions').mockResolvedValue({
        canAccess: true,
        isAdmin: false,
      });

      jest.spyOn<any, any>(service, 'getAnswerKeys').mockResolvedValue(['k1']);

      jest
        .spyOn<any, any>(service, 'fetchAnswerData')
        .mockResolvedValue([{ companyId: 'c1', test: 1 }]);

      const result = await service.exportQuizData('u1', dto as any, 'c1');

      expect(result.contentType).toBe('application/json');
    });

    it('should export CSV', async () => {
      jest.spyOn<any, any>(service, 'validatePermissions').mockResolvedValue({
        canAccess: true,
        isAdmin: false,
      });

      jest.spyOn<any, any>(service, 'getAnswerKeys').mockResolvedValue(['k1']);

      jest.spyOn<any, any>(service, 'fetchAnswerData').mockResolvedValue([{ companyId: 'c1' }]);

      const result = await service.exportQuizData(
        'u1',
        { ...dto, format: ExportFormat.CSV } as any,
        'c1',
      );

      expect(result.contentType).toBe('text/csv');
    });
  });
});
