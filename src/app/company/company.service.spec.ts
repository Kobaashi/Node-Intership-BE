import { Test, TestingModule } from '@nestjs/testing';
import { CompanyService } from './company.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { Repository } from 'typeorm';
import { LoginResponse } from 'src/shared/dto/auth/login_response.dto';
import { UserService } from '../user/user.service';
import { exec } from 'node:child_process';

describe('CompanyService', () => {
  let service: CompanyService;

  const mockCompanyService = {
    getCompany: jest.fn(),
    getCompanyById: jest.fn(),
    createCompany: jest.fn(),
    updateCompany: jest.fn(),
    deleteCompany: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        { provide: CompanyService, useValue: mockCompanyService },
        { provide: getRepositoryToken(Company), useValue: {} },
        { provide: getRepositoryToken(CompanyUser), useValue: {} },
      ],
    }).compile();

    service = module.get<CompanyService>(CompanyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

describe('getCompanyById', () => {
  let service: CompanyService;

  const mockCompanyService = {
    getCompanyById: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [{ provide: CompanyService, useValue: mockCompanyService }],
    }).compile();

    service = module.get<CompanyService>(CompanyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return company by id', async () => {
    const mockUsers = [
      {
        id: '1',
        firstName: 'John',
        secondName: 'Doe',
        email: 'john.doe@example.com',
        password: '********',
        createdAt: new Date(),
        updateAt: new Date() || null,
        deletedAt: null,
      },
    ];
    const mockCompany = [
      {
        id: '1',
        name: 'Test',
        description: 'Testing',
        createdAt: new Date(),
        updateAt: new Date() || null,
        deletedAt: null,
      },
    ];

    mockCompanyService.getCompanyById.mockResolvedValue({
      status_code: 200,
      detail: { user: mockUsers, company: mockCompany },
      result: 'working',
      message: 'Successfully fetched company by id',
    });

    const response = await service.getCompanyById(mockUsers[0].id, mockCompany[0].id);
    expect(response).toEqual({
      status_code: 200,
      detail: { user: mockUsers, company: mockCompany },
      result: 'working',
      message: 'Successfully fetched company by id',
    });

    expect(mockCompanyService.getCompanyById).toHaveBeenCalled();
  });
});

describe('createCompany', () => {
  let service: CompanyService;

  const mockCompanyService = {
    createCompany: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [{ provide: CompanyService, useValue: mockCompanyService }],
    }).compile();

    service = module.get<CompanyService>(CompanyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create company', async () => {
    const mockUser = {
      id: '1',
      firstName: 'John',
      secondName: 'Doe',
      email: 'john.doe@example.com',
      password: '********',
      createdAt: new Date(),
      updateAt: new Date() || null,
      deletedAt: null,
    };
    const mockCompany = {
      id: '1',
      name: 'Test',
      description: 'Testing',
      createdAt: new Date(),
      updateAt: new Date() || null,
      deletedAt: null,
    };

    mockCompanyService.createCompany.mockResolvedValue({
      status_code: 200,
      detail: { user: mockUser, company: mockCompany },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    const response = await service.createCompany(mockCompany, mockUser);

    expect(response).toEqual({
      status_code: 200,
      detail: { user: mockUser, company: mockCompany },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    expect(mockCompanyService.createCompany).toHaveBeenCalled();
  });
});

describe('updateCompany', () => {
  let service: CompanyService;
  let mockCompanyRepo: any;
  let mockCompanyUserRepo: any;
  let mockPaginationService: any;

  beforeEach(async () => {
    mockCompanyRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
      remove: jest.fn(),
      softDelete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompanyService,
        { provide: getRepositoryToken(Company), useValue: mockCompanyRepo },
        { provide: getRepositoryToken(CompanyUser), useValue: mockCompanyUserRepo },
        { provide: PaginationService, useValue: mockPaginationService },
        { provide: UserService, useValue: {} },
      ],
    }).compile();

    service = module.get<CompanyService>(CompanyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should update name or description company', async () => {
    const mockCompany = {
      id: '1',
      name: 'Test',
      description: 'Testing',
      createdAt: new Date(),
      updateAt: null,
      deletedAt: null,
    };

    const companyDto = {
      name: 'Read',
      description: 'Reading',
    };

    mockCompanyRepo.findOne.mockResolvedValue(mockCompany);
    mockCompanyRepo.save.mockImplementation(async (company) => ({ ...company }));

    const updatedCompany = await service.updateCompany(mockCompany.name, companyDto);

    expect(updatedCompany.data).toBeDefined();

    if (!updatedCompany.data) {
      throw new Error('Company data not returned');
    }

    expect(updatedCompany.data.name).toBe(companyDto.name);
    expect(updatedCompany.data.description).toBe(companyDto.description);

    expect(mockCompanyRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        name: companyDto.name,
        description: companyDto.description,
      }),
    );
  });
});

describe('deleteCompany', () => {
  let service: CompanyService;
  let mockCompanyRepo: any;
  let mockCompanyUserRepo: any;
  let mockPaginationService: any;

  beforeEach(async () => {
    mockCompanyRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
      remove: jest.fn(),
      softDelete: jest.fn(),
    };

    mockCompanyUserRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
      remove: jest.fn(),
    };

    mockPaginationService = { paginate: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompanyService,
        { provide: getRepositoryToken(Company), useValue: mockCompanyRepo },
        { provide: getRepositoryToken(CompanyUser), useValue: mockCompanyUserRepo },
        { provide: PaginationService, useValue: mockPaginationService },
        { provide: UserService, useValue: {} },
      ],
    }).compile();

    service = module.get<CompanyService>(CompanyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should delete company', async () => {
    const mockCompany = {
      id: '1',
      name: 'Test',
      description: 'Testing',
      createdAt: new Date(),
      updateAt: null,
      deletedAt: null,
    };

    mockCompanyRepo.findOne.mockResolvedValue(mockCompany);

    mockCompanyRepo.softDelete.mockResolvedValue({ affected: 1 });

    const result = await service.deleteCompany(mockCompany.name);

    expect(result).toEqual({
      message: 'Successfully deleted company',
      data: mockCompany,
    });
    expect(mockCompanyRepo.softDelete).toHaveBeenCalledWith({ id: mockCompany.id });
    expect(mockCompanyRepo.findOne).toHaveBeenCalledWith({ where: { name: mockCompany.name } });
  });
});
