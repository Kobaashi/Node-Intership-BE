import { Test, TestingModule } from '@nestjs/testing';
import { UserInvitationController } from './user_invitation.controller';
import { UserInvitationService } from './user_invitation.service';

describe('UserInvitationController', () => {
  let controller: UserInvitationController;
  let serviceMock: Partial<UserInvitationService>;

  beforeEach(async () => {
    serviceMock = {
      getUserInvitation: jest.fn(),
      acceptedInvitation: jest.fn(),
      declinedInvitation: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserInvitationController],
      providers: [
        {
          provide: UserInvitationService,
          useValue: serviceMock,
        },
      ],
    }).compile();

    controller = module.get<UserInvitationController>(UserInvitationController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
