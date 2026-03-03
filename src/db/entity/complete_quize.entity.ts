import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';
import { Quiz } from './quizzes.entity';
import { Company } from './company.entity';
import { QuizAnswerRecord } from 'src/shared/interceptor/quiz.interface';
import { Base } from './base.entity';

@Entity()
export class QuizComplete extends Base {
  @ManyToOne(() => User, { eager: true })
  user: User;

  @ManyToOne(() => Quiz, { eager: true })
  quiz: Quiz;

  @ManyToOne(() => Company, { eager: true })
  company: Company;

  @Column('int')
  totalQuestions: number;

  @Column('int')
  correctAnswers: number;

  @Column('decimal', { precision: 5, scale: 4 })
  score: number;

  @Column('jsonb')
  answers: QuizAnswerRecord[];

  @CreateDateColumn()
  completedAt: Date;
}
