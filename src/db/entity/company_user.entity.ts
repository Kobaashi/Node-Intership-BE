import { Column, Entity, ManyToOne } from 'typeorm';
import { User } from './user.entity';
import { Company } from './company.entity';
import { Base } from './base.entity';
import { Role } from 'src/shared/enum/role.enum';

@Entity()
export class CompanyUser extends Base {
  @ManyToOne(() => User, (user) => user.companyUsers)
  user: User;

  @ManyToOne(() => Company, (company) => company.companyUsers)
  company: Company;

  @Column({ type: 'enum', enum: Role, default: Role.MEMBER })
  role: Role;

  @Column('decimal', { precision: 5, scale: 4, nullable: true })
  overAllRating: number;

  @Column('int', { default: 0 })
  totalQuestionsAnswered: number;

  @Column('int', { default: 0 })
  totalCorrectAnswers: number;
}
