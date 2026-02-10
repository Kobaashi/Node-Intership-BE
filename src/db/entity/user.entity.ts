import { Column, DeleteDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserSession } from './userSession.entity';
import { Base } from './base.entity';

@Entity('user')
export abstract class User extends Base {
  @Column()
  firstName: string;

  @Column()
  secondName: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  passwordHash: string;

  @OneToMany(() => UserSession, (session) => session.user)
  sessions: UserSession[];
}
