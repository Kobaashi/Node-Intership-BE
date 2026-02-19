import { Test, TestingModule } from '@nestjs/testing';
import { RequestController } from './request.controller';
import { RequestService } from './request.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { UserRequest } from 'src/db/entity/request.entity';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUserService } from '../company_user/company_user.service';
import { Status } from 'src/shared/enum/status.enum';
import { ExecutionContext } from '@nestjs/common';
import { OwnerGuard } from 'src/shared/service/guard/auth/owner.guard';

describe('RequestController', () => {
  let controller: RequestController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RequestController],
      providers: [
        {
          provide: RequestService,
          useValue: {
            getCompanyRequest: jest.fn(),
            acceptedRequest: jest.fn(),
            declinedRequest: jest.fn(),
            deleteUserFromCompany: jest.fn(),
          },
        },
        {
          provide: OwnerGuard,
          useValue: {
            canActivate: jest.fn((context: ExecutionContext) => true),
          },
        },
        { provide: getRepositoryToken(CompanyUser), useValue: {} },
        { provide: getRepositoryToken(UserRequest), useValue: {} },
        { provide: getRepositoryToken(Company), useValue: {} },
        { provide: CompanyUserService, useValue: {} },
      ],
    }).compile();

    controller = module.get<RequestController>(RequestController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
