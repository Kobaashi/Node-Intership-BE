import { HttpCode, HttpStatus, Injectable } from '@nestjs/common';
import { Result } from './service/interface/result.interface';

@Injectable()
export class AppService {
  async getFirstResult(): Promise<Result> {
    return {
      status_code: HttpStatus.OK,
      detail: 'ok',
      result: 'working',
    };
  }
}
