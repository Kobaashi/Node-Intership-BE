import { Test, TestingModule } from '@nestjs/testing';
import { CompanyUserController } from './company_user.controller';
import { CompanyUserService } from './company_user.service';
import { OwnerGuard } from 'src/shared/service/guard/auth/owner.guard';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';

describe('CompanyUserController', () => {
  let controller: CompanyUserController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CompanyUserController],
      providers: [
        {
          provide: CompanyUserService,
          useValue: {
            findAll: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            // add other methods as needed
          },
        },
        {
          provide: OwnerGuard,
          useValue: {
            canActivate: jest.fn(() => true), // always allow
          },
        },
        {
          provide: getRepositoryToken(CompanyUser),
          useValue: {}, // optional if OwnerGuard needs it
        },
      ],
    }).compile();

    controller = module.get<CompanyUserController>(CompanyUserController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
