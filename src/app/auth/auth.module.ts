import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSession } from 'src/db/entity/userSession.entity';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from '../user/user.module';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';
import { JwtStrategy } from 'src/shared/service/strategy/jwt.strategy';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserSession]),
    UserModule,
    PassportModule.register({ defaultStrategy: ['auth0', 'jwt'] }),
    JwtModule.register({
      secret: process.env.TOKEN_SECRET,
      signOptions: { expiresIn: '1h' },
    }),
  ],
  providers: [AuthService, Jwt_Auth0Guard],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
