import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationService } from 'src/app/notification/notification.service';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { Repository } from 'typeorm';
import { NotificationCategory, NotificationType } from '../enum/notification.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { Notification } from 'src/db/entity/notification.entity';

@Injectable()
export class QuizAvailableJob {
  private readonly logger = new Logger(QuizAvailableJob.name);

  private readonly REPEAT_INTERVALS = [7, 30];

  constructor(
    @InjectRepository(QuizComplete)
    private readonly quizCompleteRepo: Repository<QuizComplete>,
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly notificationService: NotificationService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_11PM)
  async checkQuizAvailability() {
    this.logger.log('🔄 Starting quiz availability check...');

    const batchSize = 1000;
    let offset = 0;
    let completions: QuizComplete[];

    do {
      completions = await this.quizCompleteRepo.find({
        take: batchSize,
        skip: offset,
        relations: ['quiz', 'quiz.company', 'user'],
        withDeleted: true,
      });

      this.logger.log(`📦 Found ${completions.length} completions at offset ${offset}`);
      if (completions.length === 0) break;

      const now = new Date();
      let notificationsCreated = 0;

      for (const c of completions) {
        this.logger.log(`📝 Checking completion ID: ${c.id}`);
        this.logger.log(
          `   - quiz: ${c.quiz?.title ?? 'NULL'}, frequency: ${c.quiz?.frequencyInDays}`,
        );

        if (!c.quiz || !c.user) {
          this.logger.warn(`⏭️ Skipping - missing required relations`);
          continue;
        }

        if (c.quiz.frequencyInDays === 0) {
          await this.handleFrequencyZero(c, now);
          notificationsCreated++;
          continue;
        }

        if (c.quiz.frequencyInDays > 0) {
          const nextAvailableDate = new Date(c.completedAt);
          nextAvailableDate.setDate(nextAvailableDate.getDate() + c.quiz.frequencyInDays);

          if (now >= nextAvailableDate) {
            await this.sendNotification(c, `Quiz "${c.quiz.title}" is now available for retake.`);
            notificationsCreated++;
          }
        }
      }

      this.logger.log(`🎉 Batch complete: ${notificationsCreated} notifications created`);
      offset += batchSize;
    } while (completions.length === batchSize);
  }

  private async handleFrequencyZero(completion: QuizComplete, now: Date) {
    const { user, quiz } = completion;

    const firstNotification = await this.notificationRepo.findOne({
      where: {
        userId: user.id,
        referenceId: quiz.id,
        category: NotificationCategory.QUIZ_AVAILABLE,
      },
      order: { createdAt: 'ASC' },
    });

    if (!firstNotification) {
      this.logger.log(`⚡ First notification - sending to: ${user.email}`);
      await this.sendNotification(
        completion,
        `Quiz "${quiz.title}" is now available for retake. You completed it on ${new Date(completion.completedAt).toLocaleDateString()}`,
      );
      this.logger.log(`📩 First notification sent to: ${user.email}`);
    } else {
      const daysSinceFirst = Math.floor(
        (now.getTime() - firstNotification.createdAt.getTime()) / (1000 * 60 * 60 * 24),
      );

      const sentIntervals = await this.getSentIntervals(user.id, quiz.id);

      for (const interval of this.REPEAT_INTERVALS) {
        if (!sentIntervals.has(interval) && daysSinceFirst >= interval) {
          this.logger.log(
            `🔄 Sending repeat notification after ${interval} days to: ${user.email}`,
          );

          await this.sendNotification(
            completion,
            `🔁 Reminder: Quiz "${quiz.title}" is still available for retake! Practice makes perfect.`,
          );

          this.logger.log(`📩 Repeat notification (${interval}d) sent to: ${user.email}`);
          break;
        }
      }
    }
  }

  private async getSentIntervals(userId: string, quizId: string): Promise<Set<number>> {
    const notifications = await this.notificationRepo.find({
      where: {
        userId,
        referenceId: quizId,
        category: NotificationCategory.QUIZ_AVAILABLE,
      },
      order: { createdAt: 'ASC' },
    });

    const sentIntervals = new Set<number>();
    if (notifications.length <= 1) return sentIntervals;

    const firstDate = notifications[0].createdAt;

    for (let i = 1; i < notifications.length; i++) {
      const daysDiff = Math.floor(
        (notifications[i].createdAt.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24),
      );

      for (const interval of this.REPEAT_INTERVALS) {
        if (Math.abs(daysDiff - interval) <= 1) {
          sentIntervals.add(interval);
          break;
        }
      }
    }

    return sentIntervals;
  }

  private async sendNotification(completion: QuizComplete, text: string) {
    try {
      await this.notificationService.createNotification({
        userId: completion.user.id,
        text,
        category: NotificationCategory.QUIZ_AVAILABLE,
        type: NotificationType.INSTANT,
        referenceId: completion.quiz.id,
        companyId: completion.quiz.company?.id,
        initiatorId: completion.user.id,
      });
    } catch (error) {
      this.logger.error(`❌ Failed to create notification: ${error.message}`);
      throw error;
    }
  }
}
