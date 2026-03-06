import { Column, Entity, ManyToOne } from 'typeorm';
import { Company } from './company.entity';
import { User } from './user.entity';
import { Base } from './base.entity';
import { Status } from 'src/shared/enum/status.enum';

@Entity()
export class CompanyInvitation extends Base {
  @ManyToOne(() => Company)
  company: Company;

  @ManyToOne(() => User)
  user: User;

  @Column({ type: 'text' })
  message: string;

  @Column({
    type: 'text',
    default: Status.PENDING,
  })
  status: Status;
}
