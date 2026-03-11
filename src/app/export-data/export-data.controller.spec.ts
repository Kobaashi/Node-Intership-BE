import { Test, TestingModule } from '@nestjs/testing';
import { Repository } from 'typeorm';
import type { Response } from 'express';
import { ExportDataController } from './export-data.controller';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ExportQuizDataDto } from 'src/shared/dto/export/export_quiz.dto';
import { ExportFormat } from 'src/shared/enum/export.enum';
import { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { ExportDataService } from './export-data.service';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';

const createRedisClientMock = () => ({
  keys: jest.fn().mockResolvedValue([]),
  multi: jest.fn().mockReturnThis(),
  hGetAll: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue([]),
});

const createResponseMock = () => {
  const res = {} as Partial<Response>;
  res.setHeader = jest.fn().mockReturnThis();
  res.send = jest.fn().mockReturnThis();
  return res as Response;
};

describe('ExportDataController', () => {
  let controller: ExportDataController;
  let exportDataService: ExportDataService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExportDataController],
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
            createQueryBuilder: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ExportDataController>(ExportDataController);
    exportDataService = module.get<ExportDataService>(ExportDataService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('exportQuizResults', () => {
    it('should call exportDataService.exportQuizData and send response', async () => {
      const mockResult = {
        content: 'test,content',
        filename: 'export.csv',
        contentType: 'text/csv',
      };

      jest.spyOn(exportDataService, 'exportQuizData').mockResolvedValue(mockResult);

      const dto: ExportQuizDataDto = {
        format: ExportFormat.CSV,
      };

      const user: UserFromJwt = { id: 'user-123' } as UserFromJwt;
      const res = createResponseMock();
      const companyId = 'comp-123';

      await controller.exportQuizResults(user, dto, res, companyId);

      expect(exportDataService.exportQuizData).toHaveBeenCalledWith(
        'user-123',
        expect.objectContaining({ format: ExportFormat.CSV }),
        'comp-123',
      );

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="export.csv"',
      );
      expect(res.send).toHaveBeenCalledWith('test,content');
    });

    it('should handle JSON format export', async () => {
      const mockResult = {
        content: '{"data": "test"}',
        filename: 'export.json',
        contentType: 'application/json',
      };

      jest.spyOn(exportDataService, 'exportQuizData').mockResolvedValue(mockResult);

      const dto: ExportQuizDataDto = { format: ExportFormat.JSON };
      const user: UserFromJwt = { id: 'user-456' } as UserFromJwt;
      const res = createResponseMock();
      const companyId = 'comp-456';

      await controller.exportQuizResults(user, dto, res, companyId);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'application/json');
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="export.json"',
      );
      expect(res.send).toHaveBeenCalledWith('{"data": "test"}');
    });
  });
});
