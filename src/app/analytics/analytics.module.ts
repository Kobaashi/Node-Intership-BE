import { Module } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { User } from 'src/db/entity/user.entity';
import { Quiz } from 'src/db/entity/quizzes.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { RoleGuard } from 'src/shared/service/guard/role.guard';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';

@Module({
  imports: [TypeOrmModule.forFeature([QuizComplete, User, Quiz, CompanyUser])],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, RoleGuard, Jwt_Auth0Guard],
  exports: [AnalyticsService, TypeOrmModule],
})
export class AnalyticsModule {}
