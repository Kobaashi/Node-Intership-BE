import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginResponse {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  message: string;
}
