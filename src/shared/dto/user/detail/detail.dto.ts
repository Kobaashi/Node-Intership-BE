import { IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { UserDto } from '../create/user.dto';

export class DetailDto {
  @IsObject()
  @ValidateNested()
  @Type(() => UserDto)
  user: UserDto;
}
