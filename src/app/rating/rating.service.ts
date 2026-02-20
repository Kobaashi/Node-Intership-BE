import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { Repository } from 'typeorm';

@Injectable()
export class RatingService {
  constructor(
    @InjectRepository(QuizComplete)
    private readonly quizCompleteRepo: Repository<QuizComplete>,
  ) {}

  async getAllUserRatingsInCompany(companyName: string) {
    const completions = await this.quizCompleteRepo.find({
      where: { company: { name: companyName } },
      relations: ['user'],
      select: ['user', 'correctAnswers', 'totalQuestions'],
    });

    if (!completions.length) return [];

    const userMap = completions.reduce((map, c) => {
      const userId = c.user.id;
      const userName = c.user.firstName + ' ' + c.user.secondName;

      const existing = map.get(userId) || { name: userName, correct: 0, total: 0 };
      existing.correct += c.correctAnswers;
      existing.total += c.totalQuestions;

      map.set(userId, existing);
      return map;
    }, new Map<string, { name: string; correct: number; total: number }>());

    return Array.from(userMap.values()).map((u) => ({
      userName: u.name,
      rating: u.total ? u.correct / u.total : 0,
    }));
  }

  async getSystemGlobalRating() {
    const completions = await this.quizCompleteRepo.find({
      relations: ['user'],
      select: ['user', 'correctAnswers', 'totalQuestions'],
    });

    if (!completions.length) return [];

    const userMap = completions.reduce((map, c) => {
      const userId = c.user.id;
      const userName = `${c.user.firstName} ${c.user.secondName}`;

      const existing = map.get(userId) || { name: userName, correct: 0, total: 0 };
      existing.correct += c.correctAnswers;
      existing.total += c.totalQuestions;

      map.set(userId, existing);
      return map;
    }, new Map<string, { name: string; correct: number; total: number }>());

    return Array.from(userMap.values()).map((u) => ({
      userName: u.name,
      rating: u.total ? u.correct / u.total : 0,
    }));
  }
}
