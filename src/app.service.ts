import { HttpCode, HttpStatus, Injectable } from '@nestjs/common';
import { Result } from './shared/interface/result.interface';

@Injectable()
export class AppService {
  async getFirstResult(): Promise<string> {
    return 'Backend is healthy';
  }
}
