import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyUserService } from './company_user.service';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { CompanyService } from '../../company.service';
import { Company } from 'src/db/entity/company.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { UserService } from 'src/app/user/user.service';
import { User } from 'src/db/entity/user.entity';
import { CompanyUserController } from './company_user.controller';
import { UserSession } from 'src/db/entity/userSession.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Company, CompanyUser, CompanyInvitation, User, UserSession])],
  controllers: [CompanyUserController],
  providers: [CompanyUserService, CompanyService, PaginationService, UserService],
  exports: [CompanyUserService],
})
export class CompanyUserModule {}
