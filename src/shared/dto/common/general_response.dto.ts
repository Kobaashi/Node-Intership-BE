import { IsArray, IsString } from 'class-validator';
import { CreateUserDto } from '../user/create_user.dto';
import { Company } from 'src/db/entity/company.entity';

export class GeneralResponse<T> {
  user: CreateUserDto;

  @IsArray()
  company?: Array<Company>;

  @IsString()
  message?: string;
}
