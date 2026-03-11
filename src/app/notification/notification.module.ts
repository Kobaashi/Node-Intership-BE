import { Module } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from 'src/db/entity/notification.entity';
import { NotificationController } from './notification.controller';
import { NotificationGateWay } from 'src/shared/gateway/notification.gateway';
import { CompanyModule } from '../company/company.module';
import { EventEmitter } from 'node:stream';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { NotificationListener } from 'src/shared/listener/notification.listener';
import { InvitationModule } from '../company/company_actions/invitation/invitation.module';
import { UserInvitationModule } from '../user/actions/user_invitation/user_invitation.module';
import { UserRequestModule } from '../user/actions/user_request/user_request.module';
import { RequestModule } from '../company/company_actions/request/request.module';
import { AuthModule } from '../auth/auth.module';
import { JwtModule } from '@nestjs/jwt';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { UserModule } from '../user/user.module';
import { QuizAvailableJob } from 'src/shared/job/quiz-available.job';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, CompanyUser, QuizComplete]),
    CompanyModule,
    EventEmitterModule.forRoot(),
    InvitationModule,
    AuthModule,
    UserInvitationModule,
    UserRequestModule,
    UserModule,
    RequestModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [NotificationController],
  providers: [NotificationService, NotificationGateWay, NotificationListener, QuizAvailableJob],
  exports: [NotificationService],
})
export class NotificationModule {}
