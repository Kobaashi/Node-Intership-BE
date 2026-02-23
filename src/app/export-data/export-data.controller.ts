import { Controller, Get, Headers, Logger, Query, Res, UseGuards } from '@nestjs/common';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { RoleGuard } from 'src/shared/service/guard/role.guard';
import { ExportDataService } from './export-data.service';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { ExportQuizDataDto } from 'src/shared/dto/export/export_quiz.dto';
import type { Response } from 'express';

@Controller('export-data')
export class ExportDataController {
  private readonly logger = new Logger(ExportDataController.name);
  constructor(private readonly exportService: ExportDataService) {}

  @Get('quiz-results')
  @UseGuards(Jwt_Auth0Guard)
  async exportQuizResults(
    @CurrentUser() user: UserFromJwt,
    @Query() dto: ExportQuizDataDto,
    @Res() res: Response,
    @Headers('company-id') companyId: string,
  ) {
    const result = await this.exportService.exportQuizData(user.id, dto, companyId);

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    return res.send(result.content);
  }
}
