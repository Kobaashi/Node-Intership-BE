import { Test, TestingModule } from '@nestjs/testing';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { CompanyService } from '../company/company.service';

describe('NotificationController', () => {
  let controller: NotificationController;
  let notificationService: NotificationService;
  let companyService: CompanyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationController],
      providers: [
        {
          provide: NotificationService,
          useValue: {
            createNotification: jest.fn(),
            getUserNotifications: jest.fn(),
            markAsRead: jest.fn(),
            notificationCompanyUser: jest.fn(),
            getCompanyUserIds: jest.fn(),
          },
        },
        {
          provide: CompanyService,
          useValue: {
            getCompanyById: jest.fn(),
            getCompanyByName: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<NotificationController>(NotificationController);
    notificationService = module.get<NotificationService>(NotificationService);
    companyService = module.get<CompanyService>(CompanyService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
