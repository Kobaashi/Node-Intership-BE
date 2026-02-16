import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  firstName?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  secondName?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  @IsNotEmpty()
  password?: string;
}
