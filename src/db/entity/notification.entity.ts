import { NotificationCategory, NotificationType } from 'src/shared/enum/notification.enum';
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Base } from './base.entity';

@Entity()
export class Notification extends Base {
  @Column()
  userId: string;

  @Column({ nullable: true })
  companyId: string;

  @Column({ nullable: true })
  initiatorId: string;

  @Column({ nullable: true })
  referenceId: string;

  @Column()
  text: string;

  @Column({ default: false })
  isRead: boolean;

  @Column({
    type: 'enum',
    enum: NotificationType,
    enumName: 'notification_type_enum',
    default: NotificationType.INSTANT,
  })
  type: NotificationType;

  @Column({ type: 'enum', enum: NotificationCategory, enumName: 'notification_category_enum' })
  category: NotificationCategory;
}
