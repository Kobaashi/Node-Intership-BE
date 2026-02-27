import { Test, TestingModule } from '@nestjs/testing';
import { UserRequestService } from './user_request.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserRequest } from 'src/db/entity/request.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { UserService } from '../../user.service';
import { CompanyService } from 'src/app/company/company.service';
import { Status } from 'src/shared/enum/status.enum';
import { NotFoundException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('UserRequestService', () => {
  let service: UserRequestService;
  let eventEmitter: EventEmitter2;

  let userRequestRepoMock: any;
  let companyUserRepoMock: any;
  let userServiceMock: any;
  let companyServiceMock: any;

  const mockUser = { id: 'user1', email: 'a@a.com' };
  const mockCompany = {
    id: 'company1',
    name: 'ABC',
    owner: { id: 'owner1' },
  };

  beforeEach(async () => {
    userRequestRepoMock = {
      findAndCount: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    companyUserRepoMock = {
      findOne: jest.fn(),
      softDelete: jest.fn(),
    };

    userServiceMock = {
      getUserByEmail: jest.fn(),
      getUserByIdOrAuth0Id: jest.fn(),
    };

    companyServiceMock = {
      getCompanyByName: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserRequestService,
        { provide: getRepositoryToken(UserRequest), useValue: userRequestRepoMock },
        { provide: getRepositoryToken(CompanyUser), useValue: companyUserRepoMock },
        { provide: UserService, useValue: userServiceMock },
        { provide: CompanyService, useValue: companyServiceMock },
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

    service = module.get<UserRequestService>(UserRequestService);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getUserRequests', () => {
    it('should throw NotFoundException if no requests found', async () => {
      userRequestRepoMock.findAndCount.mockResolvedValue([[], 0]);
      await expect(service.getUserRequests('user1')).rejects.toThrow(NotFoundException);
    });

    it('should return requests with pagination', async () => {
      const mockRequests = [{ id: 'req1' }, { id: 'req2' }];
      userRequestRepoMock.findAndCount.mockResolvedValue([mockRequests, 2]);

      const result = await service.getUserRequests('user1', 1, 2);

      expect(result).toEqual({
        data: mockRequests,
        total: 2,
        page: 1,
        limit: 2,
      });
    });
  });

  describe('sendRequest', () => {
    const sendDto: SendDto = { userEmail: 'a@a.com', companyName: 'ABC' };
    const currentUser = { id: 'user1', email: 'a@a.com' };

    it('should throw UnauthorizedException if user email missing', async () => {
      await expect(service.sendRequest({ id: 'u1' } as any, sendDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if user not found', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue(null);
      await expect(service.sendRequest(currentUser as any, sendDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw NotFoundException if company not found', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue(mockUser);
      companyServiceMock.getCompanyByName.mockResolvedValue(null);
      await expect(service.sendRequest(currentUser as any, sendDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if request already exists', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue(mockUser);
      companyServiceMock.getCompanyByName.mockResolvedValue(mockCompany);
      userRequestRepoMock.findOne.mockResolvedValue({});

      await expect(service.sendRequest(currentUser as any, sendDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should create and save request successfully', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue(mockUser);
      companyServiceMock.getCompanyByName.mockResolvedValue(mockCompany);
      userRequestRepoMock.findOne.mockResolvedValue(null);
      userRequestRepoMock.create.mockImplementation((dto) => dto);
      userRequestRepoMock.save.mockImplementation((inv) =>
        Promise.resolve({
          ...inv,
          id: inv.id || 'req-123',
          user: { ...mockUser, firstName: 'Test' },
          company: {
            id: 'company1',
            name: 'ABC',
            owner: { id: 'owner1' },
          },
        }),
      );

      const result = await service.sendRequest(currentUser as any, sendDto);

      expect(result).toEqual(
        expect.objectContaining({
          userEmail: 'a@a.com',
          companyName: 'ABC',
          status: Status.PENDING,
        }),
      );
    });
  });

  describe('cancelledRequest', () => {
    const sendDto: SendDto = { userEmail: 'a@a.com', companyName: 'ABC' };

    it('should throw NotFoundException if no pending request', async () => {
      userServiceMock.getUserByIdOrAuth0Id.mockResolvedValue(mockUser);
      userRequestRepoMock.findOne.mockResolvedValue(null);

      await expect(service.cancelledRequest('user1', sendDto)).rejects.toThrow(NotFoundException);
    });

    it('should cancel request successfully', async () => {
      userServiceMock.getUserByIdOrAuth0Id.mockResolvedValue(mockUser);

      const mockRequest = {
        id: 'req1',
        status: Status.PENDING,
        user: mockUser,
        company: mockCompany,
      };
      userRequestRepoMock.findOne.mockResolvedValue(mockRequest);
      userRequestRepoMock.save.mockImplementation((inv) => Promise.resolve(inv));

      const result = await service.cancelledRequest('user1', sendDto);

      expect(result).toEqual(
        expect.objectContaining({
          userEmail: 'a@a.com',
          companyName: 'ABC',
          status: Status.CANCELED,
        }),
      );
    });
  });

  describe('leaveCompany', () => {
    const sendDto: SendDto = { userEmail: 'a@a.com', companyName: 'ABC' };

    it('should throw NotFoundException if user is not a member', async () => {
      companyUserRepoMock.findOne.mockResolvedValue(null);
      await expect(service.leaveCompany('user1', sendDto)).rejects.toThrow(NotFoundException);
    });

    it('should remove user from company successfully', async () => {
      const companyUser = {
        id: 'cu1',
        user: { ...mockUser, firstName: 'Test' },
        company: {
          id: 'company1',
          name: 'ABC',
          owner: { id: 'owner1' },
        },
      };
      companyUserRepoMock.findOne.mockResolvedValue(companyUser);
      companyUserRepoMock.softDelete.mockResolvedValue(undefined);

      const result = await service.leaveCompany('user1', sendDto);

      expect(result).toEqual(
        expect.objectContaining({
          message: 'You have successfully left the company',
        }),
      );
    });
  });
});
