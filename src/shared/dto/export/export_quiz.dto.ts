import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ExportFormat } from 'src/shared/enum/export.enum';

export class ExportQuizDataDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsString()
  quizId?: string;

  @IsEnum(ExportFormat)
  format: ExportFormat;
}
