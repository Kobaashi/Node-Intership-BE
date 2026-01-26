import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getFirstResult() {
    const result = {
      status_code: 200,
      detail: 'ok',
      result: 'working',
    };

    return result;
  }
}
