import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { UserRequest } from 'src/db/entity/request.entity';
import { RequestController } from './request.controller';
import { RequestService } from './request.service';
import { User } from 'src/db/entity/user.entity';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUserService } from 'src/shared/service/company_user/company_user.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserRequest, CompanyUser, User, Company])],
  controllers: [RequestController],
  providers: [RequestService, CompanyUserService],
  exports: [RequestService],
})
export class RequestModule {}
