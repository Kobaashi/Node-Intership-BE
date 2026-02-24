import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { Quiz } from 'src/db/entity/quizzes.entity';
import { User } from 'src/db/entity/user.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Repository, In } from 'typeorm';
import { UserScoreAccumulator } from 'src/shared/interface/analytics.interface';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(QuizComplete)
    private readonly quizCompleteRepo: Repository<QuizComplete>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Quiz)
    private readonly quizRepo: Repository<Quiz>,
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
  ) {}

  private calculateScore(correct: number, total: number): number {
    if (total === 0) return 0;
    return (correct / total) * 100;
  }

  private groupByDate(completions: QuizComplete[]) {
    const map = new Map<string, { sum: number; count: number }>();

    completions.forEach((c) => {
      const date = c.completedAt.toISOString().split('T')[0];
      const score = this.calculateScore(c.correctAnswers, c.totalQuestions);

      const existing = map.get(date) || { sum: 0, count: 0 };
      existing.sum += score;
      existing.count += 1;
      map.set(date, existing);
    });

    return Array.from(map.entries())
      .map(([date, data]) => ({
        date,
        averageScore: Number((data.sum / data.count).toFixed(2)),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private async getUserIdsForCompany(companyId: string): Promise<string[]> {
    const companyUsers = await this.companyUserRepo.find({
      where: { company: { id: companyId } },
      relations: ['user'],
      select: ['user'],
    });
    return companyUsers.map((cu) => cu.user.id);
  }

  async getUserPersonalAnalytics(userId: string) {
    const completions = await this.quizCompleteRepo.find({
      where: { user: { id: userId } },
      relations: ['quiz'],
    });

    if (!completions.length) {
      return {
        overallAverageScore: 0,
        rating: 0,
        quizDynamics: [],
        lastCompletions: [],
      };
    }

    const totalScore = completions.reduce(
      (acc, c) => acc + this.calculateScore(c.correctAnswers, c.totalQuestions),
      0,
    );
    const overallAverageScore = Number((totalScore / completions.length).toFixed(2));

    const allCompletions = await this.quizCompleteRepo.find({
      relations: ['user'],
    });

    const userAverages = new Map<string, UserScoreAccumulator>();

    allCompletions.forEach((c) => {
      const uid = c.user.id;
      const score = this.calculateScore(c.correctAnswers, c.totalQuestions);
      const existing = userAverages.get(uid) || { sum: 0, count: 0 };
      existing.sum += score;
      existing.count += 1;
      userAverages.set(uid, existing);
    });

    const averagesArray = Array.from(userAverages.entries())
      .map(([id, data]) => ({ id, avg: data.sum / data.count }))
      .sort((a, b) => b.avg - a.avg);

    const myIndex = averagesArray.findIndex((item) => item.id === userId);
    const rating = myIndex !== -1 ? myIndex + 1 : averagesArray.length + 1;

    const quizDynamics = this.groupByDate(completions);

    const lastCompletionMap = new Map<string, QuizComplete>();
    completions.forEach((c) => {
      const qId = c.quiz.id;
      const existing = lastCompletionMap.get(qId);
      if (!existing || c.completedAt > existing.completedAt) {
        lastCompletionMap.set(qId, c);
      }
    });

    const lastCompletions = Array.from(lastCompletionMap.values()).map((c) => ({
      quizId: c.quiz.id,
      quizTitle: c.quiz.title,
      lastCompletedAt: c.completedAt,
    }));

    return {
      overallAverageScore,
      rating,
      quizDynamics,
      lastCompletions,
    };
  }

  async getCompanyUsersAnalytics(companyId: string) {
    const userIds = await this.getUserIdsForCompany(companyId);
    if (userIds.length === 0) return [];

    const companyUsers = await this.userRepo.find({
      where: { id: In(userIds) },
      select: ['id', 'firstName', 'secondName'],
    });

    const completions = await this.quizCompleteRepo.find({
      where: { user: { id: In(userIds) } },
    });

    const userStats = new Map<string, { completions: QuizComplete[] }>();
    completions.forEach((c) => {
      const uid = c.user.id;
      if (!userStats.has(uid)) {
        userStats.set(uid, { completions: [] });
      }
      userStats.get(uid)!.completions.push(c);
    });

    // У методі getCompanyUsersAnalytics, всередині map:

    return companyUsers.map((user) => {
      const stats = userStats.get(user.id);
      const userCompletions = stats?.completions || [];

      let avg = 0;
      // ФІКС: змінюємо тип на Date | undefined і значення на undefined
      let lastTime: Date | undefined = undefined;

      if (userCompletions.length > 0) {
        const totalScore = userCompletions.reduce(
          (acc, c) => acc + this.calculateScore(c.correctAnswers, c.totalQuestions),
          0,
        );
        avg = Number((totalScore / userCompletions.length).toFixed(2));

        const sorted = [...userCompletions].sort(
          (a, b) => b.completedAt.getTime() - a.completedAt.getTime(),
        );
        lastTime = sorted[0].completedAt;
      }

      return {
        userId: user.id,
        userName: `${user.firstName} ${user.secondName}`,
        averageScore: avg,
        lastCompletionTime: lastTime,
      };
    });
  }

  async getCompanyOverallDynamics(companyId: string) {
    const userIds = await this.getUserIdsForCompany(companyId);
    if (userIds.length === 0) return [];

    const completions = await this.quizCompleteRepo.find({
      where: { user: { id: In(userIds) } },
      select: ['correctAnswers', 'totalQuestions', 'completedAt', 'user'],
      relations: ['user'],
    });

    return this.groupByDate(completions);
  }

  async getUserDetailsForAdmin(companyId: string, targetUserId: string) {
    const companyUser = await this.companyUserRepo.findOne({
      where: {
        user: { id: targetUserId },
        company: { id: companyId },
      },
    });

    if (!companyUser) {
      throw new NotFoundException('User not found in this company');
    }

    const completions = await this.quizCompleteRepo.find({
      where: { user: { id: targetUserId } },
      relations: ['quiz'],
    });

    const dynamics = this.groupByDate(completions);

    const detailedMap = new Map<string, Map<string, UserScoreAccumulator>>();

    completions.forEach((c) => {
      const date = c.completedAt.toISOString().split('T')[0];
      const qId = c.quiz.id;
      const score = this.calculateScore(c.correctAnswers, c.totalQuestions);

      if (!detailedMap.has(date)) {
        detailedMap.set(date, new Map());
      }
      const dateMap = detailedMap.get(date);

      if (dateMap) {
        const existing = dateMap.get(qId) || { sum: 0, count: 0 };
        existing.sum += score;
        existing.count += 1;
        dateMap.set(qId, existing);
      }
    });

    const result: { date: string; quizId: string; averageScore: number }[] = [];

    detailedMap.forEach((dateMap, date) => {
      dateMap.forEach((data, qId) => {
        result.push({
          date,
          quizId: qId,
          averageScore: Number((data.sum / data.count).toFixed(2)),
        });
      });
    });

    return result.sort((a, b) => a.date.localeCompare(b.date));
  }
}
