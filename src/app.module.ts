import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './db/database.module';
import { UserModule } from './app/user/user.module';
import { ResponsesService } from './shared/service/responses/responses.service';
import { AuthModule } from './app/auth/auth.module';
import { CompanyModule } from './app/company/company.module';
import { InvitationModule } from './app/company/company_actions/invitation/invitation.module';
import { RequestModule } from './app/company/company_actions/request/request.module';
import { CompanyUserModule } from './app/company/company_actions/company_user/company_user.module';
import { UserInvitationModule } from './app/user/actions/user_invitation/user_invitation.module';
import { UserRequestModule } from './app/user/actions/user_request/user_request.module';
import { QuizzesService } from './app/quizzes/quizzes.service';
import { QuizzesController } from './app/quizzes/quizzes.controller';
import { QuizzesModule } from './app/quizzes/quizzes.module';
import { RatingController } from './app/rating/rating.controller';
import { RatingModule } from './app/rating/rating.module';
import { ExportDataController } from './app/export-data/export-data.controller';
import { ExportDataModule } from './app/export-data/export-data.module';
import { AnalyticsController } from './app/analytics/analytics.controller';
import { AnalyticsModule } from './app/analytics/analytics.module';
import { NotificationModule } from './app/notification/notification.module';
import { NotificationController } from './app/notification/notification.controller';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env', // або ['.env', '.env.test'] для каскадного завантаження
      // ignoreEnvFile: false,
      // validationOptions: {
      //   allowUnknown: true,
      // },
    }),
    DatabaseModule,
    UserModule,
    AuthModule,
    CompanyModule,
    InvitationModule,
    RequestModule,
    CompanyUserModule,
    UserInvitationModule,
    UserRequestModule,
    QuizzesModule,
    RatingModule,
    ExportDataModule,
    AnalyticsModule,
    NotificationModule,
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
  ],
  controllers: [
    AppController,
    RatingController,
    ExportDataController,
    AnalyticsController,
    NotificationController,
  ],
  providers: [AppService, ResponsesService],
})
export class AppModule {}
