import { Test, TestingModule } from '@nestjs/testing';
import { ExportDataController } from './export-data.controller';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { ExportDataService } from './export-data.service';

describe('ExportDataController', () => {
  let controller: ExportDataController;
  let exportDataService: ExportDataService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExportDataController],
      providers: [
        {
          provide: ExportDataService,
          useValue: {
            exportQuizData: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ExportDataController>(ExportDataController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
