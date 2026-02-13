import { Injectable } from '@nestjs/common';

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
