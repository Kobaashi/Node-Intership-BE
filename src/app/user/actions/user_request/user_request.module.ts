import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserRequest } from 'src/db/entity/request.entity';
import { UserRequestController } from './user_request.controller';
import { UserRequestService } from './user_request.service';
import { UserModule } from 'src/app/user/user.module';
import { CompanyModule } from 'src/app/company/company.module';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyUserModule } from 'src/app/company/company_actions/company_user/company_user.module';
import { User } from 'src/db/entity/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserRequest, CompanyUser, User]),
    UserModule,
    CompanyModule,
    CompanyUserModule,
  ],
  controllers: [UserRequestController],
  providers: [UserRequestService],
  exports: [UserRequestService],
})
export class UserRequestModule {}
