import { Type } from 'class-transformer';
import { IsDate, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class BaseDto {
  @IsUUID()
  id: string;

  @IsDate()
  createdAt: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  updateAt?: Date | null;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  deletedAt?: Date | null;
}
