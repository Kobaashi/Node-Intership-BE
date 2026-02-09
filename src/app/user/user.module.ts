import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/db/entity/user.entity';
import { UserSession } from 'src/db/entity/userSession.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { ResponsesService } from 'src/shared/service/responses/responses.service';
import { JwtGuard } from 'src/shared/service/guard/auth/jwt.guard';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from 'src/shared/service/strategy/jwt.strategy';

@Module({
  imports: [TypeOrmModule.forFeature([User]), PassportModule.register({ defaultStrategy: 'jwt' })],
  providers: [UserService, PaginationService, ResponsesService, JwtGuard, JwtStrategy],
  controllers: [UserController],
  exports: [UserService, JwtGuard],
})
export class UserModule {}
