import { Inject, Injectable, Logger } from '@nestjs/common';
import type { RedisClientType } from 'redis';
import { StoreQuizAnswersDto } from 'src/shared/interface/redis.interface';

export interface QuizAnswerData {
  questionId: string;
  selectedOptionId: string;
  isCorrect: boolean;
}

@Injectable()
export class RedisService {
  private readonly logger = new Logger(RedisService.name);
  private readonly QUIZ_ANSWERS_TTL = 48 * 60 * 60;

  constructor(@Inject('REDIS_CLIENT') private readonly redis: RedisClientType) {}

  private getQuizAnswersKey(userId: string, quizId: string, completionId: string): string {
    return `quiz:answers:${userId}:${quizId}:${completionId}`;
  }

  async storeQuizAnswers(data: StoreQuizAnswersDto): Promise<void> {
    try {
      this.logger.log(`Redis status: isOpen=${this.redis.isOpen}, isReady=${this.redis.isReady}`);

      if (!this.redis.isReady) {
        this.logger.warn('Redis not ready, skipping cache');
        return;
      }

      const key = this.getQuizAnswersKey(data.userId, data.quizId, data.completionId);

      const storedData = {
        userId: data.userId,
        companyId: data.companyId,
        companyName: data.companyName,
        quizId: data.quizId,
        answers: JSON.stringify(data.answers),
        completedAt: new Date().toISOString(),
      };

      await this.redis.multi().hSet(key, storedData).expire(key, this.QUIZ_ANSWERS_TTL).exec();

      this.logger.log(`✅ Quiz answers cached: ${key}`);
    } catch (error) {
      this.logger.error(`Failed to store quiz answers: ${error.message}`);
    }
  }
}
