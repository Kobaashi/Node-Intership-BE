import { Module } from '@nestjs/common';
import { ExportDataService } from './export-data.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyUser])],
  providers: [ExportDataService],
  exports: [ExportDataService],
})
export class ExportDataModule {}
