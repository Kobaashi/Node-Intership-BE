import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/db/entity/user.entity';
import { UserSession } from 'src/db/entity/userSession.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserSession])],
  providers: [UserService],
  controllers: [UserController],
})
export class UserModule {}
