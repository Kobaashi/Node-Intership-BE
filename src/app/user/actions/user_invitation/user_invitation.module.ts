import { Module } from '@nestjs/common';
import { UserInvitationController } from './user_invitation.controller';
import { UserInvitationService } from './user_invitation.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { CompanyUserModule } from 'src/app/company/company_actions/company_user/company_user.module';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyUser, CompanyInvitation]), CompanyUserModule],
  controllers: [UserInvitationController],
  providers: [UserInvitationService],
  exports: [UserInvitationService],
})
export class UserInvitationModule {}
