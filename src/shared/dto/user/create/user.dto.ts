import { IsEmail, IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { BaseDto } from '../common/base.dto';

export class UserDto extends BaseDto {
  @IsString()
  firstName: string;

  @IsString()
  secondName: string;

  @IsEmail()
  email: string;
}
