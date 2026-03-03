import { Column, Entity, ManyToOne, OneToMany } from 'typeorm';
import { Base } from './base.entity';
import { Company } from './company.entity';
import { User } from './user.entity';

@Entity()
export class Quiz extends Base {
  @Column()
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column()
  frequencyInDays: number;

  @ManyToOne(() => Company, (company) => company.quizzes)
  company: Company;

  @OneToMany(() => QuizQuestion, (question) => question.quiz, { cascade: true })
  questions: QuizQuestion[];

  @ManyToOne(() => User, (user) => user.quizzes, { nullable: true, onDelete: 'SET NULL' })
  createdBy: User;

  @ManyToOne(() => User, { nullable: true })
  updatedBy: User | null;
}

@Entity()
export class QuizQuestion extends Base {
  @Column()
  question: string;

  @ManyToOne(() => Quiz, (quiz) => quiz.questions)
  quiz: Quiz;

  @OneToMany(() => QuizAnswerOption, (option) => option.question, { cascade: true })
  options: QuizAnswerOption[];

  @Column({ nullable: true })
  correctOptionId: string;
}

@Entity()
export class QuizAnswerOption extends Base {
  @Column()
  text: string;

  @ManyToOne(() => QuizQuestion, (question) => question.options)
  question: QuizQuestion;
}
