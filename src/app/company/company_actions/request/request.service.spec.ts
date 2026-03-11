import { Test, TestingModule } from '@nestjs/testing';
import { RequestService } from './request.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserRequest } from 'src/db/entity/request.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUserService } from '../company_user/company_user.service';
import { Status } from 'src/shared/enum/status.enum';
import {
  NotFoundException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('RequestService', () => {
  let service: RequestService;
  let eventEmitter: EventEmitter2;

  let userRequestRepoMock: any;
  let companyUserRepoMock: any;
  let companyRepoMock: any;
  let companyUserServiceMock: any;

  beforeEach(async () => {
    userRequestRepoMock = {
      findAndCount: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };

    companyUserRepoMock = {
      findOne: jest.fn(),
      softDelete: jest.fn(),
    };

    companyRepoMock = {
      find: jest.fn(),
      findOne: jest.fn(),
    };

    companyUserServiceMock = {
      createCompanyUser: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestService,
        { provide: getRepositoryToken(UserRequest), useValue: userRequestRepoMock },
        { provide: getRepositoryToken(CompanyUser), useValue: companyUserRepoMock },
        { provide: getRepositoryToken(Company), useValue: companyRepoMock },
        { provide: CompanyUserService, useValue: companyUserServiceMock },
        {
          provide: EventEmitter2,
          useValue: {
            emit: jest.fn(),
            on: jest.fn(),
            once: jest.fn(),
            off: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<RequestService>(RequestService);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCompanyRequest', () => {
    it('should throw NotFoundException if user has no companies', async () => {
      companyRepoMock.find.mockResolvedValue([]);
      await expect(service.getCompanyRequest('owner1')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if no requests found', async () => {
      companyRepoMock.find.mockResolvedValue([{ id: 'company1' }]);
      userRequestRepoMock.findAndCount.mockResolvedValue([[], 0]);
      await expect(service.getCompanyRequest('owner1')).rejects.toThrow(NotFoundException);
    });

    it('should return requests with pagination', async () => {
      const mockCompany = { id: 'company1' };
      const mockRequests = [{ id: 'req1' }, { id: 'req2' }];
      companyRepoMock.find.mockResolvedValue([mockCompany]);
      userRequestRepoMock.findAndCount.mockResolvedValue([mockRequests, 2]);

      const result = await service.getCompanyRequest('owner1', 1, 2);
      expect(result).toEqual({ data: mockRequests, total: 2, page: 1, limit: 2 });
    });
  });

  describe('acceptedRequest', () => {
    const sendDto = { userEmail: 'user@test.com', companyName: 'ABC' };

    it('should throw NotFoundException if company not found', async () => {
      companyRepoMock.findOne.mockResolvedValue(null);
      await expect(service.acceptedRequest('owner1', sendDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user is not owner', async () => {
      companyRepoMock.findOne.mockResolvedValue({ id: 'company1', owner: { id: 'otherOwner' } });
      await expect(service.acceptedRequest('owner1', sendDto)).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if request not found', async () => {
      companyRepoMock.findOne.mockResolvedValue({ id: 'company1', owner: { id: 'owner1' } });
      userRequestRepoMock.findOne.mockResolvedValue(null);
      await expect(service.acceptedRequest('owner1', sendDto)).rejects.toThrow(NotFoundException);
    });

    it('should accept request and create new member', async () => {
      const company = { id: 'company1', owner: { id: 'owner1' }, name: 'ABC' };
      const user = { id: 'user1', email: 'user@test.com' };
      const request = { id: 'req1', user, company, status: Status.PENDING };
      const newMember = { user, role: 'MEMBER' };

      companyRepoMock.findOne.mockResolvedValue(company);
      userRequestRepoMock.findOne.mockResolvedValue(request);
      userRequestRepoMock.save.mockResolvedValue({ ...request, status: Status.ACCEPTED });
      companyUserServiceMock.createCompanyUser.mockResolvedValue(newMember);

      const result = await service.acceptedRequest('owner1', sendDto);

      expect(result).toEqual(
        expect.objectContaining({
          userEmail: 'user@test.com',
          companyName: 'ABC',
          status: Status.ACCEPTED,
          newMemberEmail: 'user@test.com',
          newMemberRole: 'MEMBER',
        }),
      );

      expect(result.userId).toBe('user1');
      expect(result.request).toEqual(
        expect.objectContaining({
          id: 'req1',
          status: Status.ACCEPTED,
        }),
      );
    });
  });

  describe('declinedRequest', () => {
    const sendDto = { userEmail: 'user@test.com', companyName: 'ABC' };

    it('should throw NotFoundException if company not found', async () => {
      companyRepoMock.findOne.mockResolvedValue(null);
      await expect(service.declinedRequest('owner1', sendDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user is not owner', async () => {
      companyRepoMock.findOne.mockResolvedValue({ id: 'company1', owner: { id: 'otherOwner' } });
      await expect(service.declinedRequest('owner1', sendDto)).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if request not found', async () => {
      companyRepoMock.findOne.mockResolvedValue({ id: 'company1', owner: { id: 'owner1' } });
      userRequestRepoMock.findOne.mockResolvedValue(null);
      await expect(service.declinedRequest('owner1', sendDto)).rejects.toThrow(NotFoundException);
    });

    it('should decline request successfully', async () => {
      const company = { id: 'company1', owner: { id: 'owner1' }, name: 'ABC' };
      const user = { id: 'user1', email: 'user@test.com' };
      const request = { id: 'req1', user, company, status: Status.PENDING };

      companyRepoMock.findOne.mockResolvedValue(company);
      userRequestRepoMock.findOne.mockResolvedValue(request);
      userRequestRepoMock.save.mockResolvedValue({ ...request, status: Status.DECLINED });

      const result = await service.declinedRequest('owner1', sendDto);

      expect(result).toEqual({
        userId: 'user1',
        userEmail: 'user@test.com',
        companyName: 'ABC',
        status: Status.DECLINED,
      });
    });
  });

  describe('deleteUserFromCompany', () => {
    const sendDto = { userEmail: 'user@test.com', companyName: 'ABC' };

    it('should throw NotFoundException if company not found', async () => {
      companyRepoMock.findOne.mockResolvedValue(null);
      await expect(service.deleteUserFromCompany('owner1', sendDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if user not found in company', async () => {
      companyRepoMock.findOne.mockResolvedValue({
        id: 'company1',
        owner: { id: 'owner1' },
        name: 'ABC',
      });
      companyUserRepoMock.findOne.mockResolvedValue(null);
      await expect(service.deleteUserFromCompany('owner1', sendDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw InternalServerErrorException if companyUser entity invalid', async () => {
      companyRepoMock.findOne.mockResolvedValue({
        id: 'company1',
        owner: { id: 'owner1' },
        name: 'ABC',
      });
      companyUserRepoMock.findOne.mockResolvedValue({ id: null });
      await expect(service.deleteUserFromCompany('owner1', sendDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should delete user from company successfully', async () => {
      const companyUser = {
        id: 'cu1',
        user: { id: 'user1', email: 'user@test.com' },
        company: { id: 'company1', name: 'ABC', owner: { id: 'owner1' } },
      };

      companyRepoMock.findOne.mockResolvedValue({
        id: 'company1',
        owner: { id: 'owner1' },
        name: 'ABC',
      });
      companyUserRepoMock.findOne.mockResolvedValue(companyUser);
      companyUserRepoMock.softDelete.mockResolvedValue({});

      const result = await service.deleteUserFromCompany('owner1', sendDto);

      expect(result).toEqual(
        expect.objectContaining({
          message: 'User removed successfully by owner',
          user: expect.objectContaining({ email: 'user@test.com' }),
          company: expect.objectContaining({ name: 'ABC' }),
        }),
      );

      expect(result.user.id).toBe('user1');
      expect(result.company.id).toBe('company1');
    });
  });
});
