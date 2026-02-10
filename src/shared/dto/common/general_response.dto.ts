import { IsString } from 'class-validator';
import { UserDto } from '../user/user.dto';

export class GeneralResponse<T> {
  user: UserDto;

  @IsString()
  message?: string;
}
