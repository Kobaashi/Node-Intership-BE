import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsString, ValidateNested } from 'class-validator';
import { User } from 'src/db/entity/user.entity';

export class RatingDto {
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => User)
  user: User;

  @IsNumber()
  @IsNotEmpty()
  score: number;

  @IsString()
  @IsNotEmpty()
  message: string;
}
