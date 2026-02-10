import { Column, Entity, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from './user.entity';
import { Company } from './company.entity';
import { Base } from './base.entity';

@Entity()
export class CompanyUser extends Base {
  @ManyToOne(() => User, (user) => user.companyLinks)
  user: User;

  @ManyToOne(() => Company, (company) => company.userLinks)
  company: Company;

  @Column({ type: 'enum', enum: ['OWNER', 'ADMIN', 'MEMBER'], default: 'MEMBER' })
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
}
