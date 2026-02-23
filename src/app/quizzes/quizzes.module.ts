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

@Module({
  imports: [TypeOrmModule.forFeature([CompanyUser, Quiz, QuizQuestion, QuizAnswerOption])],
  controllers: [QuizzesController],
  providers: [QuizzesService, OwnerGuard, Jwt_Auth0Guard, RoleGuard, PaginationService],
  exports: [QuizzesService],
})
export class QuizzesModule {}
