import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Result } from './service/interface/result';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getFirstResult(): Promise<Result> {
    return this.appService.getFirstResult();
  }
}
