import { IsNumber, IsOptional, IsString } from 'class-validator';
import { Company } from 'src/db/entity/company.entity';

export class PaginatedCompanyResponse {
  company: Company[];
  page: number;
  limit: number;
  total: number;
  message: string;
}

export class SingleCompanyResponse {
  data?: Company;
  message: string;
}

export class SingleCompanyFailureResponse {
  message: string;
}
