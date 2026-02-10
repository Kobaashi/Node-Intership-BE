import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/db/entity/user.entity';
import { UserSession } from 'src/db/entity/userSession.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { ResponsesService } from 'src/shared/service/responses/responses.service';
import { PassportModule } from '@nestjs/passport';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import { JwtStrategy } from 'src/shared/service/strategy/jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    PassportModule.register({ defaultStrategy: ['auth0', 'jwt'] }),
  ],
  providers: [UserService, PaginationService, ResponsesService, Auth0Strategy, JwtStrategy],
  controllers: [UserController],
  exports: [UserService],
})
export class UserModule {}
