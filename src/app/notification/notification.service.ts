import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Notification } from 'src/db/entity/notification.entity';
import { NewNotificationDto } from 'src/shared/dto/notifications/notification.dto';
import { NotificationType } from 'src/shared/enum/notification.enum';
import { NotificationGateWay } from 'src/shared/gateway/notification.gateway';
import { Repository } from 'typeorm';
import { CompanyService } from '../company/company.service';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly notificationsGateway: NotificationGateWay,
    private readonly companyService: CompanyService,
  ) {}

  async createNotification(data: NewNotificationDto) {
    if (!data.userId) {
      this.logger.error('Notification cannot be sent without a userId');
      throw new BadRequestException('userId is required to send notification');
    }

    const notification = this.notificationRepo.create({
      userId: data.userId,
      text: data.text,
      category: data.category,
      type: data.type ?? NotificationType.INSTANT,
      companyId: data.companyId,
      initiatorId: data.initiatorId,
      referenceId: data.referenceId,
    });

    const saved = await this.notificationRepo.save(notification);

    try {
      this.notificationsGateway.sendNotificationToUser(data.userId, saved);
    } catch (error) {
      this.logger.warn(`Failed to send WS notification to ${data.userId}: ${error.message}`);
    }

    return saved;
  }

  async getUserNotifications(userId: string) {
    return this.notificationRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async markAsRead(notificationId: string, userId: string): Promise<Notification> {
    const updateResult = await this.notificationRepo.update(
      { id: notificationId, userId },
      { isRead: true },
    );

    if (updateResult.affected === 0) {
      throw new NotFoundException('Notification not found or already read');
    }

    const updated = await this.notificationRepo.findOne({
      where: { id: notificationId, userId },
    });

    if (!updated) {
      throw new NotFoundException('Notification not found after update');
    }

    return updated;
  }

  async notificationCompanyUser(
    userIds: string[],
    payload: Omit<Parameters<this['createNotification']>[0], 'userId'>,
  ) {
    const promises = userIds.map((userId) =>
      this.createNotification({ ...payload, userId }).catch((err) => {
        this.logger.error(`Failed to notify user ${userId}: ${err.message}`);
      }),
    );

    await Promise.all(promises);
  }

  async getCompanyUserIds(userId: string, companyId: string): Promise<string[]> {
    const company = await this.companyService.getCompanyById(userId, companyId);

    if (!company.data) {
      throw new NotFoundException('Company not found');
    }

    return company.data.companyUsers.map((cu) => cu.user.id);
  }
}
