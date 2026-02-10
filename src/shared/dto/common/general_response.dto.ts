import { IsArray, IsString } from 'class-validator';
import { UserDto } from '../user/user.dto';
import { Company } from 'src/db/entity/company.entity';

export class GeneralResponse {
  user: UserDto;

  @IsArray()
  company?: Array<Company>;

  @IsString()
  message?: string;
}
