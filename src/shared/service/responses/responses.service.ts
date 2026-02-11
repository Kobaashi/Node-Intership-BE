import { HttpStatus, Injectable } from '@nestjs/common';
import { UserService } from 'src/app/user/user.service';
import { User } from 'src/db/entity/user.entity';
import { UserDto } from 'src/shared/dto/user/create_user.dto';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';

@Injectable()
export class ResponsesService {
  responseForDelete<T>(
    status_code: number,
    result: string,
    message: string,
    isDeleted: boolean,
    id?: string,
  ): T {
    return {
      status_code,
      result,
      message,
      isDeleted,
      id,
    } as T;
  }
}
