import { Test, TestingModule } from '@nestjs/testing';
import { IntitationController } from './intitation.controller';

describe('IntitationController', () => {
  let controller: IntitationController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [IntitationController],
    }).compile();

    controller = module.get<IntitationController>(IntitationController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
