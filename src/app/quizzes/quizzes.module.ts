import { Module } from '@nestjs/common';
import { QuizzesController } from './quizzes.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Quiz, QuizAnswerOption, QuizQuestion } from 'src/db/entity/quizzes.entity';
import { QuizzesService } from './quizzes.service';
import { UserModule } from '../user/user.module';
import { OwnerGuard } from 'src/shared/service/guard/owner.guard';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { RoleGuard } from 'src/shared/service/guard/role.guard';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { RequestModule } from '../company/company_actions/request/request.module';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { CompanyModule } from '../company/company.module';
import { User } from 'src/db/entity/user.entity';
import { RedisModule } from 'src/shared/service/redis/redis.module';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CompanyUser,
      Quiz,
      QuizQuestion,
      QuizComplete,
      QuizAnswerOption,
      User,
    ]),
    UserModule,
    CompanyModule,
    RequestModule,
    RedisModule,
  ],
  controllers: [QuizzesController],
  providers: [QuizzesService, OwnerGuard, Jwt_Auth0Guard, PaginationService],
  exports: [QuizzesService, TypeOrmModule],
})
export class QuizzesModule {}
