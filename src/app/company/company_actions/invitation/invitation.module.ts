import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { InvitationService } from './invitation.service';
import { InvitationController } from './invitation.controller';
import { OwnerGuard } from 'src/shared/service/guard/auth/owner.guard';
import { UserModule } from 'src/app/user/user.module';
import { CompanyModule } from '../../company.module';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyUserService } from '../company_user/company_user.service';
import { CompanyUserModule } from '../company_user/company_user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CompanyInvitation, Company, CompanyUser]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    UserModule,
    CompanyModule,
    CompanyUserModule,
  ],
  controllers: [InvitationController],
  providers: [InvitationService, OwnerGuard, CompanyUserService],
  exports: [InvitationService],
})
export class InvitationModule {}
