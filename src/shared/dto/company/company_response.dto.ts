import { IsNumber, IsOptional, IsString } from 'class-validator';
import { Company } from 'src/db/entity/company.entity';

export class CompanyResponse {
  @IsOptional()
  company?: Company | Company[];

  @IsNumber()
  @IsOptional()
  page?: number;

  @IsNumber()
  @IsOptional()
  limit?: number;

  @IsNumber()
  @IsOptional()
  total?: number;

  @IsString()
  message?: string;
}
