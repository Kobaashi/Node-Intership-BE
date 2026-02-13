import { Column, Entity, ManyToOne } from 'typeorm';
import { Company } from './company.entity';
import { User } from './user.entity';
import { Base } from './base.entity';
import { Status } from 'src/shared/enum/status.enum';

@Entity()
export class UserRequest extends Base {
  @ManyToOne(() => User)
  user: User;

  @ManyToOne(() => Company)
  company: Company;

  @Column({ type: 'text' })
  message: string;

  @Column({
    type: 'enum',
    enum: Status,
    default: Status.PENDING,
  })
  status: Status;
}
