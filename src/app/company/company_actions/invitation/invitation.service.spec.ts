import { Test, TestingModule } from '@nestjs/testing';
import { IntitationService } from './invitation.service';

describe('IntitationService', () => {
  let service: IntitationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [IntitationService],
    }).compile();

    service = module.get<IntitationService>(IntitationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
