import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSession } from 'src/db/entity/userSession.entity';
import { UserService } from '../user/user.service';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from '../user/user.module';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import { JwtStrategy } from 'src/shared/service/strategy/jwt.strategy';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserSession]),
    UserModule,
    PassportModule.register({ defaultStrategy: ['auth0', 'jwt'] }),
  ],
  providers: [AuthService, Auth0Strategy, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
