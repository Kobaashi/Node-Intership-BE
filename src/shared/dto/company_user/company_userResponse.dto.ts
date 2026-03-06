import { Company } from 'src/db/entity/company.entity';
import { User } from 'src/db/entity/user.entity';
import { Role } from 'src/shared/enum/role.enum';

export class CompanyUserResponseDto {
  user: User;

  company: Company;

  role: Role;
}
