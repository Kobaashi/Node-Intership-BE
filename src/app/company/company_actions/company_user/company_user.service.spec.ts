import { Test, TestingModule } from '@nestjs/testing';
import { CompanyUserService } from './company_user.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyService } from '../../company.service';
import { UserService } from 'src/app/user/user.service';
import { Repository } from 'typeorm';
import { Role } from 'src/shared/enum/role.enum';

describe('CompanyUserService', () => {
  let service: CompanyUserService;
  let repoMock: Partial<Repository<CompanyUser>>;
  let companyServiceMock: Partial<CompanyService>;
  let userServiceMock: Partial<UserService>;

  beforeEach(async () => {
    repoMock = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    companyServiceMock = {
      getCompanyByName: jest.fn(),
    };

    userServiceMock = {
      getUserByIdOrAuth0Id: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompanyUserService,
        { provide: getRepositoryToken(CompanyUser), useValue: repoMock },
        { provide: CompanyService, useValue: companyServiceMock },
        { provide: UserService, useValue: userServiceMock },
      ],
    }).compile();

    service = module.get<CompanyUserService>(CompanyUserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createCompanyUser', () => {
    it('should throw if company does not exist', async () => {
      (companyServiceMock.getCompanyByName as jest.Mock).mockResolvedValue(null);

      await expect(service.createCompanyUser('user1', 'ABC')).rejects.toThrow(
        'Such company dont exist',
      );
    });

    it('should throw if user does not exist', async () => {
      (companyServiceMock.getCompanyByName as jest.Mock).mockResolvedValue({ id: 'company1' });
      (userServiceMock.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(null);

      await expect(service.createCompanyUser('user1', 'ABC')).rejects.toThrow(
        'You dont create account',
      );
    });

    it('should return existing CompanyUser if already exists', async () => {
      const existingUser = { id: 'cu1', role: Role.MEMBER };
      (companyServiceMock.getCompanyByName as jest.Mock).mockResolvedValue({ id: 'company1' });
      (userServiceMock.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue({ id: 'user1' });
      (repoMock.findOne as jest.Mock).mockResolvedValue(existingUser);

      const result = await service.createCompanyUser('user1', 'ABC');
      expect(result).toBe(existingUser);
    });

    it('should create and save new CompanyUser if not exists', async () => {
      const mockUser = { id: 'user1' };
      const mockCompany = { id: 'company1' };
      const createdEntity = { user: mockUser, company: mockCompany, role: Role.MEMBER };
      const savedEntity = { ...createdEntity, id: 'cu1' };

      (companyServiceMock.getCompanyByName as jest.Mock).mockResolvedValue(mockCompany);
      (userServiceMock.getUserByIdOrAuth0Id as jest.Mock).mockResolvedValue(mockUser);
      (repoMock.findOne as jest.Mock).mockResolvedValue(null);
      (repoMock.create as jest.Mock).mockImplementation((dto) => dto);
      (repoMock.save as jest.Mock).mockImplementation((entity) =>
        Promise.resolve({ ...entity, id: 'cu1' }),
      );

      const result = await service.createCompanyUser('user1', 'ABC');

      expect(result).toEqual(savedEntity);
      expect(repoMock.create).toHaveBeenCalledWith({
        user: { id: mockUser.id },
        company: { id: mockCompany.id },
        role: Role.MEMBER,
      });
    });
  });
});
