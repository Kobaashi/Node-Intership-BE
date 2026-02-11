import { IsOptional, IsString } from 'class-validator';
import { Company } from 'src/db/entity/company.entity';

export class CompanyResponse {
  @IsOptional()
  company?: Company | Company[];

  @IsString()
  message?: string;
}
