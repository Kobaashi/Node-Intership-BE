import { Test, TestingModule } from '@nestjs/testing';
import { UserInvitationService } from './user_invitation.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { CompanyUserService } from 'src/app/company/company_actions/company_user/company_user.service';
import { Status } from 'src/shared/enum/status.enum';
import { Role } from 'src/shared/enum/role.enum';
import { NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('UserInvitationService', () => {
  let service: UserInvitationService;
  let eventEmitter: EventEmitter2;

  let companyUserRepoMock: any;
  let companyInvitationRepoMock: any;
  let companyUserServiceMock: any;

  beforeEach(async () => {
    companyUserRepoMock = {
      findOne: jest.fn(),
    };

    companyInvitationRepoMock = {
      findAndCount: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };

    companyUserServiceMock = {
      createCompanyUser: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserInvitationService,
        { provide: getRepositoryToken(CompanyUser), useValue: companyUserRepoMock },
        { provide: getRepositoryToken(CompanyInvitation), useValue: companyInvitationRepoMock },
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

    service = module.get<UserInvitationService>(UserInvitationService);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getUserInvitation', () => {
    it('should throw NotFoundException if no invitations', async () => {
      companyInvitationRepoMock.findAndCount.mockResolvedValue([[], 0]);
      await expect(service.getUserInvitation('user1')).rejects.toThrow(NotFoundException);
    });

    it('should return invitations excluding invitations where user is owner', async () => {
      const invitations = [
        { id: 'inv1', company: { owner: { id: 'otherUser' } }, user: { id: 'user1' } },
        { id: 'inv2', company: { owner: { id: 'user1' } }, user: { id: 'user1' } },
      ];
      companyInvitationRepoMock.findAndCount.mockResolvedValue([invitations, 2]);

      const result = await service.getUserInvitation('user1');

      expect(result.data.length).toBe(1);
      expect(result.data[0].id).toBe('inv1');
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
    });
  });

  describe('acceptedInvitation', () => {
    it('should throw NotFoundException if no pending invitation', async () => {
      companyInvitationRepoMock.findOne.mockResolvedValue(null);
      await expect(
        service.acceptedInvitation('user1', { userEmail: 'a@a.com', companyName: 'ABC' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if invitation not for user', async () => {
      companyInvitationRepoMock.findOne.mockResolvedValue({
        user: { id: 'otherUser' },
        company: { id: 'company1' },
        status: Status.PENDING,
      });
      await expect(
        service.acceptedInvitation('user1', { userEmail: 'a@a.com', companyName: 'ABC' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException if user is owner in another company', async () => {
      const invitation = {
        user: { id: 'user1' },
        company: { id: 'company1' },
        status: Status.PENDING,
      };
      companyInvitationRepoMock.findOne.mockResolvedValue(invitation);
      companyUserRepoMock.findOne.mockResolvedValue({
        company: { id: 'otherCompany' },
        role: Role.OWNER,
      });

      await expect(
        service.acceptedInvitation('user1', { userEmail: 'a@a.com', companyName: 'ABC' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should accept invitation and create new member', async () => {
      const invitation = {
        user: { id: 'user1', email: 'a@a.com', firstName: 'John', secondName: 'Doe' },
        company: { id: 'company1', name: 'ABC', owner: { id: 'owner1' } },
        status: Status.PENDING,
      };

      companyInvitationRepoMock.findOne.mockResolvedValue(invitation);
      companyUserRepoMock.findOne.mockResolvedValue(null);
      companyInvitationRepoMock.save.mockImplementation(async (inv) => inv);

      companyUserServiceMock.createCompanyUser.mockResolvedValue({
        user: { id: 'user1', email: 'a@a.com', firstName: 'John', secondName: 'Doe' },
        role: Role.MEMBER,
      });

      const result = await service.acceptedInvitation('user1', {
        userEmail: 'a@a.com',
        companyName: 'ABC',
      });

      if (!result.newMember) {
        throw new Error('newMember is undefined');
      }

      expect(result.status).toBe(Status.ACCEPTED);
      expect(result.newMember.email).toBe('a@a.com');
      expect(result.newMember.firstName).toBe('John');
      expect(result.newMember.secondName).toBe('Doe');
      expect(result.userEmail).toBe('a@a.com');
    });
  });

  describe('declinedInvitation', () => {
    it('should throw NotFoundException if no pending invitation', async () => {
      companyInvitationRepoMock.findOne.mockResolvedValue(null);
      await expect(
        service.declinedInvitation('user1', { userEmail: 'a@a.com', companyName: 'ABC' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should decline invitation successfully', async () => {
      const invitation = {
        user: { id: 'user1', email: 'a@a.com' },
        company: { id: 'company1', name: 'ABC', owner: { id: 'owner1' } },
        status: Status.PENDING,
      };
      companyInvitationRepoMock.findOne.mockResolvedValue(invitation);
      companyInvitationRepoMock.save.mockImplementation(async (inv) => inv);

      const result = await service.declinedInvitation('user1', {
        userEmail: 'a@a.com',
        companyName: 'ABC',
      });

      expect(result.status).toBe(Status.DECLINED);
      expect(result.userEmail).toBe('a@a.com');
    });
  });
});
