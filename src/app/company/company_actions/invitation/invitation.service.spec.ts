import { Test, TestingModule } from '@nestjs/testing';
import { InvitationService } from './invitation.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { UserService } from 'src/app/user/user.service';
import { CompanyService } from 'src/app/company/company.service';
import { Status } from 'src/shared/enum/status.enum';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('InvitationService', () => {
  let service: InvitationService;
  let eventEmitter: EventEmitter2;

  let invitationRepoMock: any;
  let companyRepoMock: any;
  let companyUserRepoMock: any;
  let userServiceMock: any;
  let companyServiceMock: any;

  beforeEach(async () => {
    invitationRepoMock = {
      find: jest.fn(),
      findAndCount: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    companyRepoMock = {
      find: jest.fn(),
      findOne: jest.fn(),
    };

    companyUserRepoMock = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
    };

    userServiceMock = {
      getUserByEmail: jest.fn(),
    };

    companyServiceMock = {
      getCompanyByName: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationService,
        { provide: getRepositoryToken(CompanyUser), useValue: companyUserRepoMock },
        { provide: getRepositoryToken(CompanyInvitation), useValue: invitationRepoMock },
        { provide: getRepositoryToken(Company), useValue: companyRepoMock },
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

    service = module.get<InvitationService>(InvitationService);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCompanyInvitation', () => {
    it('should throw NotFoundException if user has no companies', async () => {
      companyRepoMock.find.mockResolvedValue([]);
      await expect(service.getCompanyInvitation('owner1')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if no invitations found', async () => {
      companyRepoMock.find.mockResolvedValue([{ id: 'company1' }]);
      invitationRepoMock.findAndCount.mockResolvedValue([[], 0]);
      await expect(service.getCompanyInvitation('owner1')).rejects.toThrow(NotFoundException);
    });

    it('should return invitations with pagination', async () => {
      const mockCompany = { id: 'company1' };
      const mockInvitations = [{ id: 'inv1' }, { id: 'inv2' }];

      companyRepoMock.find.mockResolvedValue([mockCompany]);
      invitationRepoMock.findAndCount.mockResolvedValue([mockInvitations, 2]);

      const result = await service.getCompanyInvitation('owner1', 1, 2);

      expect(result).toEqual({
        data: mockInvitations,
        total: 2,
        page: 1,
        limit: 2,
      });
    });
  });

  describe('sendInvitation', () => {
    it('should throw NotFoundException if user does not exist', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue(null);
      await expect(
        service.sendInvitation('ownerId', { userEmail: 'test@test.com', companyName: 'ABC' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if company does not exist', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue({ id: 'user1', email: 'test@test.com' });
      companyServiceMock.getCompanyByName.mockResolvedValue(null);
      await expect(
        service.sendInvitation('ownerId', { userEmail: 'test@test.com', companyName: 'ABC' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if invitation already exists', async () => {
      userServiceMock.getUserByEmail.mockResolvedValue({ id: 'user1', email: 'test@test.com' });
      companyServiceMock.getCompanyByName.mockResolvedValue({ id: 'company1', name: 'ABC' });
      invitationRepoMock.findOne.mockResolvedValue({});
      await expect(
        service.sendInvitation('ownerId', { userEmail: 'test@test.com', companyName: 'ABC' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should create and save invitation successfully', async () => {
      const mockUser = { id: 'user1', email: 'test@test.com' };
      const mockCompany = {
        id: 'company1',
        name: 'ABC',
        owner: { id: 'ownerId' },
      };

      userServiceMock.getUserByEmail.mockResolvedValue(mockUser);
      companyServiceMock.getCompanyByName.mockResolvedValue(mockCompany);
      invitationRepoMock.findOne.mockResolvedValue(null);

      invitationRepoMock.create.mockImplementation((dto) => ({
        id: 'inv-123',
        ...dto,
        user: mockUser,
        company: mockCompany,
        status: Status.PENDING,
      }));

      invitationRepoMock.save.mockImplementation((inv) =>
        Promise.resolve({
          ...inv,
          id: inv.id || 'inv-123',
          user: mockUser,
          company: mockCompany,
        }),
      );

      const result = await service.sendInvitation('ownerId', {
        userEmail: 'test@test.com',
        companyName: 'ABC',
      });

      expect(eventEmitter.emit).toHaveBeenCalledWith('company.send.invitation', {
        userId: mockUser.id,
        initiatorId: mockCompany.owner.id,
        referenceId: 'inv-123',
        companyName: mockCompany.name,
        text: `Company "${mockCompany.name}" invite you.`,
      });

      expect(result).toEqual({
        userId: 'user1',
        userEmail: 'test@test.com',
        companyName: 'ABC',
        status: Status.PENDING,
      });
    });
  });

  describe('cancelledInvitation', () => {
    it('should throw NotFoundException if no invitation found', async () => {
      invitationRepoMock.findOne.mockResolvedValue(null);

      await expect(
        service.cancelledInvitation('owner1', { userEmail: 'a@a.com', companyName: 'ABC' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if ownerId does not match', async () => {
      invitationRepoMock.findOne.mockResolvedValue({
        status: Status.PENDING,
        company: { owner: { id: 'otherOwner' }, name: 'ABC' },
        user: { email: 'a@a.com' },
      });

      await expect(
        service.cancelledInvitation('owner1', { userEmail: 'a@a.com', companyName: 'ABC' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should cancel invitation successfully', async () => {
      const invitation = {
        status: Status.PENDING,
        company: { owner: { id: 'owner1' }, name: 'ABC' },
        user: { email: 'a@a.com' },
      };
      invitationRepoMock.findOne.mockResolvedValue(invitation);
      invitationRepoMock.save.mockImplementation((inv) => Promise.resolve(inv));

      const result = await service.cancelledInvitation('owner1', {
        userEmail: 'a@a.com',
        companyName: 'ABC',
      });

      expect(result).toEqual({
        userEmail: 'a@a.com',
        companyName: 'ABC',
        status: Status.CANCELED,
      });
    });
  });
});
