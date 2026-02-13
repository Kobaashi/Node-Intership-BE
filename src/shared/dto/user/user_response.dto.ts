import { Type } from 'class-transformer';
import { IsDate, IsEmail, IsOptional, IsString, IsUUID } from 'class-validator';

export class UserResponse {
  @IsUUID()
  id: string;

  @IsString()
  firstName: string;

  @IsString()
  secondName: string;

  @IsEmail()
  email: string;

  @Type(() => Date)
  @IsDate()
  createdAt: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  updatedAt: Date | null;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  deletedAt: Date | null;
}
