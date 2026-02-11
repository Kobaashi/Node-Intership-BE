import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './db/database.module';
import { DatabaseService } from './db/database.service';
import { UserModule } from './app/user/user.module';
import { PaginationService } from './shared/service/pagination/pagination.service';
import { ResponsesService } from './shared/service/responses/responses.service';
import { AuthController } from './app/auth/auth.controller';
import { AuthService } from './app/auth/auth.service';
import { AuthModule } from './app/auth/auth.module';
import { CompanyModule } from './app/company/company.module';
import { IntitationService } from './intitation/intitation.service';
import { RequestService } from './request/request.service';
import { СompanyUserService } from './сompany_user/сompany_user.service';
import { IntitationController } from './intitation/intitation.controller';
import { RequestController } from './request/request.controller';
import { СompanyUserController } from './сompany_user/сompany_user.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    UserModule,
    AuthModule,
    CompanyModule,
  ],
  controllers: [AppController, IntitationController, RequestController, СompanyUserController],
  providers: [AppService, IntitationService, RequestService, СompanyUserService],
})
export class AppModule {}
