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
        // ✅ Витягуємо completionId з ключа
        const key = keys[index]; // quiz:answers:userId:quizId:completionId
        const parts = key.split(':');
        const completionId = parts[4]; // індекс 4 = completionId

        try {
          return {
            ...record,
            completionId, // ✅ Додаємо completionId до даних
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
    userId: string,
    targetUserId?: string,
    companyId?: string,
  ): Promise<{ canAccess: boolean; isAdmin: boolean }> {
    const companyUser = await this.companyUserRepo.findOne({
      where: {
        user: { id: userId },
        company: { id: companyId },
      },
      select: ['id', 'role'],
    });

    if (!companyUser) {
      this.logger.error('Such user dont find in such company');
      throw new NotFoundException('Such user dont find in such company');
    }

    const role = companyUser.role ?? null;
    const isAdmin = role === Role.OWNER || role === Role.ADMIN;

    if (isAdmin) {
      return { canAccess: true, isAdmin: true };
    }

    if (userId === targetUserId) {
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
        this.logger.error('Company id dont provided');
        throw new BadRequestException('Company id dont provided');
      }

      const { canAccess, isAdmin } = await this.validatePermissions(userId, dto.userId, companyId);

      if (!canAccess) {
        throw new ForbiddenException('You dont have enough permissions');
      }

      const filters = {
        companyId,
        userId: isAdmin ? dto.userId : userId,
        quizId: dto.quizId,
      };

      const keys = await this.getAnswerKeys(filters);

      if (keys.length === 0) {
        return {
          content: '',
          filename: `export.${dto.format}`,
          contentType: this.getContentType(dto.format),
        };
      }

      const data = await this.fetchAnswerData(keys);

      const filteredData = data.filter((item) => {
        const match = item.companyId === companyId;
        return match;
      });

      if (dto.format === ExportFormat.JSON) {
        return {
          content: JSON.stringify(filteredData, null, 2),
          filename: `quiz-export-${Date.now()}.json`,
          contentType: 'application/json',
        };
      } else {
        const csv = this.convertToCSV(filteredData);
        return {
          content: csv,
          filename: `quiz-export-${Date.now()}.csv`,
          contentType: 'text/csv',
        };
      }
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

          // ✅ Конвертуємо об'єкти/масиви в JSON-рядок
          if (typeof value === 'object' && value !== null) {
            value = JSON.stringify(value);
          }

          // ✅ Екранування спецсимволів для CSV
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
