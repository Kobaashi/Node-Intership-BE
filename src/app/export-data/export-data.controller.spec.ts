import { Test, TestingModule } from '@nestjs/testing';
import { ExportDataController } from './export-data.controller';

describe('ExportDataController', () => {
  let controller: ExportDataController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExportDataController],
    }).compile();

    controller = module.get<ExportDataController>(ExportDataController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
