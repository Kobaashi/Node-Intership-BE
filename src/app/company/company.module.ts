import { Module } from '@nestjs/common';
import { CompanyService } from './company.service';
import { CompanyController } from './company.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from 'src/db/entity/company.entity';
import { UserModule } from '../user/user.module';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';

@Module({
  imports: [TypeOrmModule.forFeature([Company, CompanyUser]), UserModule],
  providers: [CompanyService, PaginationService],
  controllers: [CompanyController],
  exports: [CompanyService],
})
export class CompanyModule {}
