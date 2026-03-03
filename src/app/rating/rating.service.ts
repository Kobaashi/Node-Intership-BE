import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { Repository } from 'typeorm';

@Injectable()
export class RatingService {
  constructor(
    @InjectRepository(QuizComplete)
    private readonly quizCompleteRepo: Repository<QuizComplete>,
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
  ) {}

  async getAllUserRatingsInCompany(companyName: string) {
    const companyUsers = await this.companyUserRepo.find({
      where: { company: { name: companyName } },
      relations: ['user'],
    });

    return companyUsers.map((cu) => ({
      userName: `${cu.user.firstName} ${cu.user.secondName}`,
      rating: cu.overAllRating || 0,
      totalQuestions: cu.totalQuestionsAnswered || 0,
      correctAnswers: cu.totalCorrectAnswers || 0,
    }));
  }

  async getSystemGlobalRating() {
    const completions = await this.quizCompleteRepo.find({
      relations: ['user'],
    });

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
