import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { NotificationCategory, NotificationType } from 'src/shared/enum/notification.enum';

export class NewNotificationDto {
  @IsString()
  @IsOptional()
  userId?: string;

  @IsString()
  @IsOptional()
  userEmail?: string;

  @IsString()
  @IsNotEmpty()
  text: string;

  @IsEnum(NotificationCategory)
  category: NotificationCategory;

  @IsEnum(NotificationType)
  @IsOptional()
  type?: NotificationType;

  @IsString()
  @IsOptional()
  companyId?: string;

  @IsString()
  @IsOptional()
  companyName?: string;

  @IsString()
  @IsOptional()
  initiatorId?: string;

  @IsString()
  @IsOptional()
  referenceId?: string;
}
