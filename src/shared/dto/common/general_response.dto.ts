import { IsString } from 'class-validator';
import { CreateUserDto } from '../user/create_user.dto';

export class GeneralResponse<T> {
  user: CreateUserDto;

  @IsString()
  message?: string;
}
