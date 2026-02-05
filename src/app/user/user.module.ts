import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/db/entity/user.entity';
import { UserSession } from 'src/db/entity/userSession.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { ResponsesService } from 'src/shared/service/responses/responses.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UserService, PaginationService, ResponsesService],
  controllers: [UserController],
  exports: [UserService],
})
export class UserModule {}
