import { IsDate, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class BaseDto {
  @IsUUID()
  id: string;

  @IsDate()
  createdAt: Date;

  @IsDate()
  @IsOptional()
  updateAt?: Date | null;

  @IsDate()
  @IsOptional()
  deletedAt?: Date | null;
}
