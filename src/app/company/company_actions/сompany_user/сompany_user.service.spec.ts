import { Test, TestingModule } from '@nestjs/testing';
import { СompanyUserService } from './сompany_user.service';

describe('СompanyUserService', () => {
  let service: СompanyUserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [СompanyUserService],
    }).compile();

    service = module.get<СompanyUserService>(СompanyUserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
