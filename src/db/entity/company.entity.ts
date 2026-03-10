import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { Base } from './base.entity';
import { CompanyUser } from './company_user.entity';
import { User } from './user.entity';
import { Quiz } from './quizzes.entity';

@Entity('company')
export class Company extends Base {
  @Column({ unique: true })
  name: string;

  @Column()
  description: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @Column({ type: 'enum', enum: ['hidden', 'visible'], default: 'visible' })
  visible: 'hidden' | 'visible';

  @OneToMany(() => CompanyUser, (cu) => cu.company)
  companyUsers: CompanyUser[];

  @OneToMany(() => Quiz, (quiz) => quiz.company)
  quizzes: Quiz[];
  data: Company | undefined;
}
