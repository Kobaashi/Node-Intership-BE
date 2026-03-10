import { Module } from '@nestjs/common';
import { UserInvitationController } from './user_invitation.controller';
import { UserInvitationService } from './user_invitation.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Company } from 'src/db/entity/company.entity';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';

import { CompanyService } from 'src/app/company/company.service';
import { CompanyUserModule } from 'src/app/company/company_actions/company_user/company_user.module';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyUser, CompanyInvitation]), CompanyUserModule],
  controllers: [UserInvitationController],
  providers: [UserInvitationService],
  exports: [UserInvitationService],
})
export class UserInvitationModule {}
