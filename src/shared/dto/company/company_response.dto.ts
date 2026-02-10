import { IsArray, IsString } from 'class-validator';
import { Company } from 'src/db/entity/company.entity';

export class CompanyResponse {
  @IsArray()
  company?: Array<Company>;

  @IsString()
  message?: string;
}
