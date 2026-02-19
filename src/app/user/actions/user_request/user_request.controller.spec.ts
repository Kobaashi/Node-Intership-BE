import { Test, TestingModule } from '@nestjs/testing';
import { UserRequestController } from './user_request.controller';
import { UserRequestService } from './user_request.service';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';

describe('UserRequestController', () => {
  let controller: UserRequestController;
  let service: UserRequestService;

  const mockUserRequestService = {
    getUserRequests: jest.fn(),
    sendRequest: jest.fn(),
    cancelledRequest: jest.fn(),
    leaveCompany: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserRequestController],
      providers: [{ provide: UserRequestService, useValue: mockUserRequestService }],
    }).compile();

    controller = module.get<UserRequestController>(UserRequestController);
    service = module.get<UserRequestService>(UserRequestService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
