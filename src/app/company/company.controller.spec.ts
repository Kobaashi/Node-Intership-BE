import { Test, TestingModule } from '@nestjs/testing';
import { CompanyController } from './company.controller';
import { CompanyService } from './company.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { OwnerGuard } from 'src/shared/service/guard/auth/owner.guard';

describe('CompanyController', () => {
  let controller: CompanyController;

  const mockCompanyService = {
    getCompany: jest.fn(),
    getCompanyById: jest.fn(),
    createCompany: jest.fn(),
    updateCompany: jest.fn(),
    deleteCompany: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CompanyController],
      providers: [
        { provide: CompanyService, useValue: mockCompanyService },
        { provide: getRepositoryToken(Company), useValue: {} },
        { provide: getRepositoryToken(CompanyUser), useValue: {} },
        OwnerGuard,
      ],
    }).compile();

    controller = module.get<CompanyController>(CompanyController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
