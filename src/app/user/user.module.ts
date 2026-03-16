import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/db/entity/user.entity';
import { UserSession } from 'src/db/entity/userSession.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { ResponsesService } from 'src/shared/service/responses/responses.service';
import { PassportModule } from '@nestjs/passport';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import { JwtStrategy } from 'src/shared/service/strategy/jwt.strategy';
import { UserInvitationModule } from './actions/user_invitation/user_invitation.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, UserSession]),
    PassportModule.register({ defaultStrategy: ['auth0', 'jwt'] }),
    UserInvitationModule,
  ],
  providers: [UserService, PaginationService, ResponsesService, Auth0Strategy, JwtStrategy],
  controllers: [UserController],
  exports: [UserService],
})
export class UserModule {}
