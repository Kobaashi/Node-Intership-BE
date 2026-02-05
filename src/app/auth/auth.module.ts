import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSession } from 'src/db/entity/userSession.entity';
import { UserService } from '../user/user.service';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from '../user/user.module';
import { Auth0Strategy } from 'src/shared/service/strategy/auth0.strategy';

@Module({
  imports: [TypeOrmModule.forFeature([UserSession]), UserModule],
  providers: [AuthService, Auth0Strategy],
  controllers: [AuthController],
})
export class AuthModule {}
