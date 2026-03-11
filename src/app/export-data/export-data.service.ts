import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { RedisClientType } from 'redis';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { ExportQuizDataDto } from 'src/shared/dto/export/export_quiz.dto';
import { ExportFormat } from 'src/shared/enum/export.enum';
import { Role } from 'src/shared/enum/role.enum';
import { Repository } from 'typeorm';

@Injectable()
export class ExportDataService {
  private readonly logger = new Logger(ExportDataService.name);

  constructor(
    @Inject('REDIS_CLIENT') private readonly redis: RedisClientType,
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    @InjectRepository(QuizComplete)
    private readonly quizCompleteRepository: Repository<QuizComplete>,
  ) {}

  private async getAnswerKeys(filters: {
    companyId: string;
    userId?: string;
    quizId?: string;
  }): Promise<string[]> {
    const pattern = `quiz:answers:${filters.userId || '*'}:${filters.quizId || '*'}:*`;
    const keys = await this.redis.keys(pattern);

    return keys;
  }

  private async fetchAnswerData(keys: string[]): Promise<any[]> {
    if (keys.length === 0) return [];

    const pipeline = this.redis.multi();
    keys.forEach((key) => pipeline.hGetAll(key));

    const results = (await pipeline.exec()) as unknown as Array<Record<string, string> | null>;

    return results
      .filter((item): item is Record<string, string> => {
        return (
          item !== null &&
          typeof item === 'object' &&
          'answers' in item &&
          typeof item.answers === 'string'
        );
      })
      .map((record, index) => {
        const key = keys[index];
        const parts = key.split(':');
        const completionId = parts[4];

        try {
          return {
            ...record,
            completionId,
            answers: JSON.parse(record.answers),
          };
        } catch (error) {
          this.logger.warn(`⚠️ Failed to parse answers: ${error.message}`);
          return {
            ...record,
            completionId,
            answers: [],
          };
        }
      });
  }

  private async validatePermissions(
    requesterId: string,
    targetUserId: string | undefined,
    companyId: string,
  ) {
    const membership = await this.companyUserRepo.findOne({
      where: { user: { id: requesterId }, company: { id: companyId } },
      relations: ['user', 'company'],
    });

    if (!membership) {
      return { canAccess: false, isAdmin: false };
    }

    const isAdmin = membership.role === Role.ADMIN || membership.role === Role.OWNER;

    if (isAdmin) {
      return { canAccess: true, isAdmin: true };
    }

    if (!targetUserId || targetUserId === requesterId) {
      return { canAccess: true, isAdmin: false };
    }

    return { canAccess: false, isAdmin: false };
  }

  async exportQuizData(
    userId: string,
    dto: ExportQuizDataDto,
    companyId: string,
  ): Promise<{ content: string; filename: string; contentType: string }> {
    try {
      if (!companyId) {
        throw new BadRequestException('Company id not provided');
      }

      const { canAccess, isAdmin } = await this.validatePermissions(userId, dto.userId, companyId);

      if (!canAccess) {
        throw new ForbiddenException('You dont have enough permissions');
      }

      const targetUserId = isAdmin && dto.userId ? dto.userId : userId;

      const completions = await this.quizCompleteRepository.find({
        where: {
          company: { id: companyId },
          user: { id: targetUserId },
          ...(dto.quizId && { quiz: { id: dto.quizId } }),
        },
        relations: ['quiz', 'quiz.questions', 'quiz.questions.options', 'company'],
        order: { completedAt: 'DESC' },
      });

      if (!completions.length) {
        return {
          content: '',
          filename: `quiz-export-${Date.now()}.${dto.format}`,
          contentType: this.getContentType(dto.format),
        };
      }

      const formattedData = completions.map((record) => ({
        quizId: record.quiz?.id || '',
        quizName: record.quiz?.title || '',
        completionId: record.id,
        completedAt: record.completedAt,
        score:
          typeof record.score === 'number' ? record.score.toFixed(4) : String(record.score || '0'),
        totalQuestions: record.totalQuestions,
        correctAnswers: record.correctAnswers,
        answers: record.answers.map((answer) => ({
          questionId: answer.questionId,
          questionText: answer.questionText || '',
          selectedOptionId: answer.selectedOptionId,
          selectedOptionText: answer.selectedOptionText || '',
          isCorrect: answer.isCorrect,
        })),
      }));

      if (dto.format === ExportFormat.JSON) {
        return {
          content: JSON.stringify(formattedData, null, 2),
          filename: `quiz-export-${Date.now()}.json`,
          contentType: 'application/json',
        };
      }

      const csv = this.convertToCSV(formattedData);

      const rawAnswer = completions[0]?.answers?.[0];
      this.logger.debug('🔍 Raw answer type:', typeof rawAnswer);
      this.logger.debug('🔍 Raw answer keys:', Object.keys(rawAnswer || {}));
      this.logger.debug('🔍 questionText value:', rawAnswer?.questionText);
      this.logger.debug('🔍 selectedOptionText value:', rawAnswer?.selectedOptionText);

      return {
        content: csv,
        filename: `quiz-export-${Date.now()}.csv`,
        contentType: 'text/csv',
      };
    } catch (error) {
      this.logger.error(`❌ exportQuizData FAILED: ${error.message}`, error.stack);
      throw error;
    }
  }

  private convertToCSV(data: any[]): string {
    if (data.length === 0) return '';

    const headers = [
      'userId',
      'quizId',
      'completionId',
      'companyId',
      'companyName',
      'completedAt',
      'answers',
    ];

    const rows = data.map((item) =>
      headers
        .map((header) => {
          let value = item[header] ?? '';

          if (typeof value === 'object' && value !== null) {
            value = JSON.stringify(value);
          }

          if (
            typeof value === 'string' &&
            (value.includes(',') || value.includes('"') || value.includes('\n'))
          ) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        })
        .join(','),
    );

    return [headers.join(','), ...rows].join('\n');
  }

  private getContentType(format: ExportFormat): string {
    return format === ExportFormat.JSON ? 'application/json' : 'text/csv';
  }
}
