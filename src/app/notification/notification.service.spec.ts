import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';

import { NotificationService } from './notification.service';
import { Notification } from 'src/db/entity/notification.entity';
import { NotificationGateWay } from 'src/shared/gateway/notification.gateway';
import { CompanyService } from '../company/company.service';
import { NewNotificationDto } from 'src/shared/dto/notifications/notification.dto';
import { NotificationCategory, NotificationType } from 'src/shared/enum/notification.enum';

const mockUser = { id: 'user-123', email: 'test@example.com' };
const mockCompany = {
  id: 'comp-123',
  name: 'TestCompany',
  companyUsers: [{ user: { id: 'user-123' } }, { user: { id: 'user-456' } }],
};

const mockNotification = {
  id: 'notif-123',
  userId: 'user-123',
  text: 'Test notification',
  category: 'general',
  type: NotificationType.INSTANT,
  companyId: 'comp-123',
  isRead: false,
  createdAt: new Date(),
};

describe('NotificationService', () => {
  let service: NotificationService;
  let notificationRepo: Repository<Notification>;
  let notificationsGateway: NotificationGateWay;
  let companyService: CompanyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        {
          provide: getRepositoryToken(Notification),
          useValue: {
            create: jest.fn((dto) => ({ id: 'notif-123', ...dto })),
            save: jest.fn((entity) => Promise.resolve({ id: 'notif-123', ...entity })),
            find: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
          },
        },
        {
          provide: NotificationGateWay,
          useValue: {
            sendNotificationToUser: jest.fn(),
          },
        },
        {
          provide: CompanyService,
          useValue: {
            getCompanyById: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
    notificationRepo = module.get<Repository<Notification>>(getRepositoryToken(Notification));
    notificationsGateway = module.get<NotificationGateWay>(NotificationGateWay);
    companyService = module.get<CompanyService>(CompanyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createNotification', () => {
    const newNotificationDto: NewNotificationDto = {
      userId: 'user-123',
      text: 'Test notification',
      category: NotificationCategory.QUIZ_CREATED,
      companyId: 'comp-123',
    };

    it('should create notification successfully with default type', async () => {
      const result = await service.createNotification(newNotificationDto);

      expect(notificationRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-123',
          text: 'Test notification',
          category: newNotificationDto.category,
          type: NotificationType.INSTANT,
          companyId: 'comp-123',
        }),
      );
      expect(notificationRepo.save).toHaveBeenCalled();
      expect(notificationsGateway.sendNotificationToUser).toHaveBeenCalledWith(
        'user-123',
        expect.objectContaining({ id: 'notif-123' }),
      );
      expect(result).toEqual(expect.objectContaining({ id: 'notif-123', userId: 'user-123' }));
    });

    it('should create notification with custom type', async () => {
      const dtoWithType: NewNotificationDto = {
        ...newNotificationDto,
        type: NotificationType.SCHEDULED,
      };

      await service.createNotification(dtoWithType);

      expect(notificationRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ type: NotificationType.SCHEDULED }),
      );
    });

    it('should handle gateway send failure gracefully', async () => {
      (notificationsGateway.sendNotificationToUser as jest.Mock).mockImplementation(() => {
        throw new Error('WS connection failed');
      });

      const result = await service.createNotification(newNotificationDto);

      expect(result).toEqual(expect.objectContaining({ id: 'notif-123' }));
      expect(notificationsGateway.sendNotificationToUser).toHaveBeenCalled();
    });

    it('should throw BadRequestException when userId is missing', async () => {
      const invalidDto: NewNotificationDto = {
        text: 'Test',
        category: newNotificationDto.category,
      } as NewNotificationDto;

      await expect(service.createNotification(invalidDto)).rejects.toThrow(BadRequestException);
      await expect(service.createNotification(invalidDto)).rejects.toThrow(
        'userId is required to send notification',
      );
    });

    it('should include optional fields when provided', async () => {
      const dtoWithOptional: NewNotificationDto = {
        ...newNotificationDto,
        initiatorId: 'init-123',
        referenceId: 'ref-456',
      };

      await service.createNotification(dtoWithOptional);

      expect(notificationRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          initiatorId: 'init-123',
          referenceId: 'ref-456',
        }),
      );
    });
  });

  describe('getUserNotifications', () => {
    it('should return notifications for user ordered by createdAt DESC', async () => {
      const mockNotifications = [
        { ...mockNotification, id: 'n1', createdAt: new Date('2024-01-02') },
        { ...mockNotification, id: 'n2', createdAt: new Date('2024-01-01') },
      ];
      (notificationRepo.find as jest.Mock).mockResolvedValue(mockNotifications);

      const result = await service.getUserNotifications('user-123');

      expect(notificationRepo.find).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockNotifications);
    });

    it('should return empty array when user has no notifications', async () => {
      (notificationRepo.find as jest.Mock).mockResolvedValue([]);

      const result = await service.getUserNotifications('user-999');

      expect(result).toEqual([]);
      expect(notificationRepo.find).toHaveBeenCalledWith({
        where: { userId: 'user-999' },
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read successfully', async () => {
      const mockUpdatedNotification = { ...mockNotification, isRead: true };

      (notificationRepo.update as jest.Mock).mockResolvedValue({ affected: 1 });
      (notificationRepo.findOne as jest.Mock).mockResolvedValue(mockUpdatedNotification);

      const result = await service.markAsRead('notif-123', 'user-123');

      expect(notificationRepo.update).toHaveBeenCalledWith(
        { id: 'notif-123', userId: 'user-123' },
        { isRead: true },
      );
      expect(notificationRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'notif-123', userId: 'user-123' },
      });
      expect(result.isRead).toBe(true);
    });

    it('should throw NotFoundException when notification not found', async () => {
      (notificationRepo.update as jest.Mock).mockResolvedValue({ affected: 0 });

      await expect(service.markAsRead('invalid-id', 'user-123')).rejects.toThrow(NotFoundException);
      await expect(service.markAsRead('invalid-id', 'user-123')).rejects.toThrow(
        'Notification not found or already read',
      );
    });

    it('should throw NotFoundException when findOne returns null after update', async () => {
      (notificationRepo.update as jest.Mock).mockResolvedValue({ affected: 1 });
      (notificationRepo.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.markAsRead('notif-123', 'user-123')).rejects.toThrow(NotFoundException);
      await expect(service.markAsRead('notif-123', 'user-123')).rejects.toThrow(
        'Notification not found after update',
      );
    });

    it('should only update notifications belonging to the user', async () => {
      (notificationRepo.update as jest.Mock).mockResolvedValue({ affected: 0 });

      await expect(service.markAsRead('notif-123', 'different-user')).rejects.toThrow(
        NotFoundException,
      );

      expect(notificationRepo.update).toHaveBeenCalledWith(
        { id: 'notif-123', userId: 'different-user' },
        { isRead: true },
      );
    });
  });

  describe('notificationCompanyUser', () => {
    const payload: Omit<NewNotificationDto, 'userId'> = {
      text: 'Company announcement',
      category: NotificationCategory.USER_INVITED,
      companyId: 'comp-123',
    };

    it('should send notification to all company users', async () => {
      const userIds = ['user-123', 'user-456', 'user-789'];

      (notificationRepo.save as jest.Mock).mockResolvedValue({ id: 'notif-123', ...payload });

      await service.notificationCompanyUser(userIds, payload);

      expect(notificationRepo.save).toHaveBeenCalledTimes(userIds.length);
      userIds.forEach((userId, index) => {
        expect(notificationRepo.create).toHaveBeenCalledWith(
          expect.objectContaining({
            userId,
            text: payload.text,
            category: payload.category,
            companyId: payload.companyId,
          }),
        );
      });
    });

    it('should continue sending notifications even if one fails', async () => {
      const userIds = ['user-123', 'user-456', 'user-789'];

      (notificationRepo.save as jest.Mock)
        .mockRejectedValueOnce(new Error('Failed'))
        .mockResolvedValue({ id: 'notif-123' })
        .mockResolvedValue({ id: 'notif-123' });

      await expect(service.notificationCompanyUser(userIds, payload)).resolves.not.toThrow();

      expect(notificationRepo.save).toHaveBeenCalledTimes(3);
    });

    it('should handle empty userIds array', async () => {
      await service.notificationCompanyUser([], payload);

      expect(notificationRepo.create).not.toHaveBeenCalled();
      expect(notificationRepo.save).not.toHaveBeenCalled();
    });

    it('should include all payload fields in each notification', async () => {
      const fullPayload: Omit<NewNotificationDto, 'userId'> = {
        text: 'Test',
        category: NotificationCategory.QUIZ_REMINDER,
        companyId: 'comp-123',
        type: NotificationType.SCHEDULED,
        initiatorId: 'init-123',
        referenceId: 'ref-456',
      };

      await service.notificationCompanyUser(['user-123'], fullPayload);

      expect(notificationRepo.create).toHaveBeenCalledWith(expect.objectContaining(fullPayload));
    });
  });

  describe('getCompanyUserIds', () => {
    it('should return array of user IDs for company', async () => {
      (companyService.getCompanyById as jest.Mock).mockResolvedValue(mockCompany);

      const result = await service.getCompanyUserIds('user-123', 'comp-123');

      expect(companyService.getCompanyById).toHaveBeenCalledWith('user-123', 'comp-123');
      expect(result).toEqual(['user-123', 'user-456']);
    });

    it('should return empty array when company has no users', async () => {
      const emptyCompany = { ...mockCompany, companyUsers: [] };
      (companyService.getCompanyById as jest.Mock).mockResolvedValue(emptyCompany);

      const result = await service.getCompanyUserIds('user-123', 'comp-123');

      expect(result).toEqual([]);
    });

    it('should throw NotFoundException when company not found', async () => {
      (companyService.getCompanyById as jest.Mock).mockResolvedValue(null);

      await expect(service.getCompanyUserIds('user-123', 'invalid-comp')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.getCompanyUserIds('user-123', 'invalid-comp')).rejects.toThrow(
        'Company not found',
      );
    });

    it('should extract only user IDs from companyUsers relation', async () => {
      const companyWithExtraData = {
        ...mockCompany,
        companyUsers: [
          { user: { id: 'user-1' }, role: 'ADMIN' },
          { user: { id: 'user-2' }, role: 'MEMBER' },
          { user: { id: 'user-3' }, role: 'OWNER' },
        ],
      };
      (companyService.getCompanyById as jest.Mock).mockResolvedValue(companyWithExtraData);

      const result = await service.getCompanyUserIds('user-123', 'comp-123');

      expect(result).toEqual(['user-1', 'user-2', 'user-3']);
      expect(result[0]).toBe('user-1');
    });
  });
});
