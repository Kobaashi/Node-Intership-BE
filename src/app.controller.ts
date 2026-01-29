import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Result } from './service/interface/result.interface';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  async getFirstResult(): Promise<Result> {
    return await this.appService.getFirstResult();
  }
}
