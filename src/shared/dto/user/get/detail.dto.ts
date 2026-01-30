import { IsArray, IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { UserDto } from '../create/user.dto';

export class DetailGetDto {
  @IsArray()
  @ValidateNested()
  @Type(() => UserDto)
  user: UserDto[];
}
