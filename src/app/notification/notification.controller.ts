import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  UseGuards,
  Req,
  NotFoundException,
} from '@nestjs/common';
import { NotificationService } from './notification.service';
import { NewNotificationDto } from 'src/shared/dto/notifications/notification.dto';
import { Notification } from 'src/db/entity/notification.entity';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CompanyService } from '../company/company.service';

@UseGuards(Jwt_Auth0Guard)
@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly companyService: CompanyService,
  ) {}

  @Get()
  async getMyNotifications(@CurrentUser() user: UserFromJwt): Promise<Notification[]> {
    const userId = user.id;
    return this.notificationService.getUserNotifications(userId);
  }

  @Patch('create')
  async createNotification(@Body() dto: NewNotificationDto): Promise<Notification> {
    return this.notificationService.createNotification(dto);
  }

  @Patch('mark-read/:notificationId')
  async markAsRead(
    @Param('notificationId') notificationId: string,
    @CurrentUser() user: UserFromJwt,
  ): Promise<Notification> {
    const userId = user.id;
    return this.notificationService.markAsRead(notificationId, userId);
  }
}
