import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Result } from './shared/interface/result.interface';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  async getFirstResult(): Promise<string> {
    return await this.appService.getFirstResult();
  }
}
