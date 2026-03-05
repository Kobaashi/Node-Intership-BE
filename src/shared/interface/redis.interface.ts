import { QuizAnswerData } from '../service/redis/redis.service';

export interface StoreQuizAnswersDto {
  userId: string;
  quizId: string;
  completionId: string;
  companyId: string;
  companyName: string;
  answers: QuizAnswerData[];
}
