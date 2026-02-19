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
  let repoMock: any;
  let companyServiceMock: any;
  let userServiceMock: any;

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
      getUserByEmail: jest.fn(),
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

  // ================= CREATE =================

  describe('createCompanyUser', () => {
    it('should throw if company does not exist', async () => {
      companyServiceMock.getCompanyByName.mockResolvedValue(null);

      await expect(service.createCompanyUser('user1', 'ABC')).rejects.toThrow(
        'Such company dont exist',
      );
    });

    it('should throw if user does not exist', async () => {
      companyServiceMock.getCompanyByName.mockResolvedValue({ id: 'company1' });
      userServiceMock.getUserByIdOrAuth0Id.mockResolvedValue(null);

      await expect(service.createCompanyUser('user1', 'ABC')).rejects.toThrow(
        'You dont create account',
      );
    });

    it('should return existing CompanyUser if already exists', async () => {
      const existingUser = { id: 'cu1', role: Role.MEMBER };

      companyServiceMock.getCompanyByName.mockResolvedValue({ id: 'company1' });
      userServiceMock.getUserByIdOrAuth0Id.mockResolvedValue({ id: 'user1' });
      repoMock.findOne.mockResolvedValue(existingUser);

      const result = await service.createCompanyUser('user1', 'ABC');
      expect(result).toBe(existingUser);
    });

    it('should create and save new CompanyUser', async () => {
      const mockUser = { id: 'user1' };
      const mockCompany = { id: 'company1' };

      companyServiceMock.getCompanyByName.mockResolvedValue(mockCompany);
      userServiceMock.getUserByIdOrAuth0Id.mockResolvedValue(mockUser);
      repoMock.findOne.mockResolvedValue(null);
      repoMock.create.mockImplementation((dto) => dto);
      repoMock.save.mockImplementation((e) => Promise.resolve({ ...e, id: 'cu1' }));

      const result = await service.createCompanyUser('user1', 'ABC');

      expect(result.role).toBe(Role.MEMBER);
      expect(repoMock.create).toHaveBeenCalled();
      expect(repoMock.save).toHaveBeenCalled();
    });
  });

  // ================= UPDATE MEMBER → ADMIN =================

  describe('updateMemberToAdmin', () => {
    it('should throw if user does not exist', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue(null);

      await expect(
        service.updateMemberToAdmin({ userEmail: 'bob@test.com', companyName: 'ABC' }, 'owner1'),
      ).rejects.toThrow('Such user dont exist');
    });

    it('should throw if company does not exist', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue({ email: 'bob@test.com' });
      companyServiceMock.getCompanyByName.mockResolvedValue(null);

      await expect(
        service.updateMemberToAdmin({ userEmail: 'bob@test.com', companyName: 'ABC' }, 'owner1'),
      ).rejects.toThrow('Such company dont exist');
    });

    it('should throw if user is not member', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue({ email: 'bob@test.com' });
      companyServiceMock.getCompanyByName.mockResolvedValue({ name: 'ABC' });
      repoMock.findOne.mockResolvedValue(null);

      await expect(
        service.updateMemberToAdmin({ userEmail: 'bob@test.com', companyName: 'ABC' }, 'owner1'),
      ).rejects.toThrow('User is not a member of this company');
    });

    it('should update role to ADMIN', async () => {
      const mockCompanyUser = {
        user: { email: 'bob@test.com' },
        company: { name: 'ABC' },
        role: Role.MEMBER,
      };

      userServiceMock.getUserByEmail.mockResolvedValue({ email: 'bob@test.com' });
      companyServiceMock.getCompanyByName.mockResolvedValue({ name: 'ABC' });
      repoMock.findOne.mockResolvedValue(mockCompanyUser);
      repoMock.save.mockImplementation((e) => Promise.resolve(e));

      const result = await service.updateMemberToAdmin(
        { userEmail: 'bob@test.com', companyName: 'ABC' },
        'owner1',
      );

      expect(result.role).toBe(Role.ADMIN);
      expect(repoMock.save).toHaveBeenCalled();
    });
  });

  // ================= UPDATE ADMIN → MEMBER =================

  describe('updateAdminToMember', () => {
    it('should demote ADMIN to MEMBER', async () => {
      const mockCompanyUser = {
        user: { email: 'bob@test.com' },
        company: { name: 'ABC' },
        role: Role.ADMIN,
      };

      userServiceMock.getUserByEmail.mockResolvedValue({ email: 'bob@test.com' });
      companyServiceMock.getCompanyByName.mockResolvedValue({ name: 'ABC' });
      repoMock.findOne.mockResolvedValue(mockCompanyUser);
      repoMock.save.mockImplementation((e) => Promise.resolve(e));

      const result = await service.updateAdminToMember(
        { userEmail: 'bob@test.com', companyName: 'ABC' },
        'owner1',
      );

      expect(result.role).toBe(Role.MEMBER);
      expect(repoMock.save).toHaveBeenCalled();
    });
  });
});
