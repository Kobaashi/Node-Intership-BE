import { Column, Entity, OneToMany } from 'typeorm';
import { UserSession } from './userSession.entity';
import { Base } from './base.entity';
import { CompanyUser } from './company_user.entity';
import { Quiz } from './quizzes.entity';

@Entity('user')
export class User extends Base {
  @Column()
  firstName: string;

  @Column()
  secondName: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  passwordHash: string;

  @OneToMany(() => CompanyUser, (cu) => cu.user)
  companyUsers: CompanyUser[];

  @OneToMany(() => UserSession, (session) => session.user)
  sessions: UserSession[];

  @OneToMany(() => Quiz, (quiz) => quiz.createdBy)
  quizzes: Quiz[];

  @Column('decimal', { precision: 5, scale: 4, nullable: true })
  overAllRating: number;

  @Column('int', { default: 0 })
  totalQuestionsAnswered: number;

  @Column('int', { default: 0 })
  totalCorrectAnswers: number;
}
