import { Module } from '@nestjs/common';
import { CompanyService } from './company.service';
import { CompanyController } from './company.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from 'src/db/entity/company.entity';
import { UserModule } from '../user/user.module';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { InvitationService } from './company_actions/invitation/invitation.service';
import { EventEmitterModule } from '@nestjs/event-emitter';

@Module({
  imports: [TypeOrmModule.forFeature([Company, CompanyUser]), UserModule],
  providers: [CompanyService, PaginationService],
  controllers: [CompanyController],
  exports: [CompanyService],
})
export class CompanyModule {}
