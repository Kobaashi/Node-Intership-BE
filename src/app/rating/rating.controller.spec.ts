import { Test, TestingModule } from '@nestjs/testing';
import { RatingController } from './rating.controller';
import { RatingService } from './rating.service';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';

describe('RatingController', () => {
  let controller: RatingController;

  const mockRatingService = {
    getCompanyRating: jest.fn().mockResolvedValue(0),
    getSystemGlobalRating: jest.fn().mockResolvedValue(0),
  };

  const mockGuard = {
    canActivate: jest.fn(() => true),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RatingController],
      providers: [
        {
          provide: RatingService,
          useValue: mockRatingService,
        },
      ],
    })
      .overrideGuard(CompanyRoleGuard)
      .useValue(mockGuard)
      .compile();

    controller = module.get<RatingController>(RatingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
