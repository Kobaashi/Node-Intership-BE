import { Column, Entity, ManyToOne } from 'typeorm';
import { Company } from './company.entity';
import { User } from './user.entity';
import { Base } from './base.entity';

@Entity()
export class CompanyInvitation extends Base {
  @ManyToOne(() => Company)
  company: Company;

  @ManyToOne(() => User)
  user: User;

  @Column({
    type: 'enum',
    enum: ['pending', 'rejected', 'accepted', 'declined'],
    default: 'pending',
  })
  status: 'pending' | 'accepted' | 'rejected' | 'declined';
}
