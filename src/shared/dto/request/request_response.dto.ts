import { IsString } from 'class-validator';
import { Company } from 'src/db/entity/company.entity';
import { User } from 'src/db/entity/user.entity';

export class RequestDeleteMemberDto {
  user: User;

  company: Company;

  @IsString()
  message?: string;
}
