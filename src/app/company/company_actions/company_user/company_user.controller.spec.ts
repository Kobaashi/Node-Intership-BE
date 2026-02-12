import { Test, TestingModule } from '@nestjs/testing';
import { СompanyUserController } from './company_user.controller';

describe('СompanyUserController', () => {
  let controller: СompanyUserController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [СompanyUserController],
    }).compile();

    controller = module.get<СompanyUserController>(СompanyUserController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
