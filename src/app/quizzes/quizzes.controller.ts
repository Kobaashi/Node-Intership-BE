import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { OwnerGuard } from 'src/shared/service/guard/owner.guard';
import { QuizzesService } from './quizzes.service';
import { NewQuizDto } from 'src/shared/dto/quiz/quiz.dto';
import { QuizResponseDto } from 'src/shared/dto/quiz/quizRespone.dto';
import { UpdateQuestionDto, UpdateQuizDto } from 'src/shared/dto/quiz/updateQuiz.dto';
import { CompleteQuizDto, QuizCompletionResultDto } from 'src/shared/dto/quiz/complete_quiz.dto';
import { Pagination } from 'src/shared/service/decorator/parination.decorator';
import type { QueryPagination } from 'src/shared/interface/pagination.interface';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { RoleGuard } from 'src/shared/service/guard/role.guard';

@ApiTags('Quizzes')
@Controller('quizzes')
export class QuizzesController {
  constructor(private readonly quizService: QuizzesService) {}

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER, Role.ADMIN, Role.MEMBER)
  @ApiOperation({ summary: 'Get all quizzes with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @Get('/:companyName')
  async getAllQuizzes(
    @Param('companyName') companyName: string,
    @Pagination() pagination: QueryPagination,
  ) {
    const Quizzes = await this.quizService.getQuizzes(
      companyName,
      pagination.page,
      pagination.limit,
    );

    return Quizzes;
  }

  @ApiOperation({ summary: 'Creating quiz' })
  @ApiBody({ type: NewQuizDto })
  @ApiResponse({ status: 201, description: 'Quiz successsfully created', type: QuizResponseDto })
  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER, Role.ADMIN)
  @Post('create/:companyName')
  async createQuiz(
    @CurrentUser() user: UserFromJwt,
    @Param('companyName') companyName: string,
    @Body() quizDto: NewQuizDto,
  ): Promise<QuizResponseDto> {
    const createdQuiz = await this.quizService.createQuiz(user.id, companyName, quizDto);

    return createdQuiz;
  }

  @ApiOperation({ summary: 'Update quiz' })
  @ApiBody({ type: UpdateQuestionDto })
  @ApiResponse({ status: 201, description: 'Quiz successsfully updated', type: QuizResponseDto })
  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER, Role.ADMIN)
  @Patch('update/:quizId/:companyName')
  async updateQuiz(
    @CurrentUser() user: UserFromJwt,
    @Param('quizId') quizId: string,
    @Param('companyName') companyName: string,
    @Body() updateDto: UpdateQuizDto,
  ): Promise<QuizResponseDto> {
    const updateQuiz = await this.quizService.updateQuiz(user.id, quizId, companyName, updateDto);

    return updateQuiz;
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER, Role.ADMIN, Role.MEMBER)
  @Post(':companyName/:quizId/complete')
  async completeQuiz(
    @CurrentUser() user: UserFromJwt,
    @Param('quizId') quizId: string,
    @Param('companyName') companyName: string,
    @Body() completeDto: CompleteQuizDto,
  ): Promise<QuizCompletionResultDto> {
    return await this.quizService.completeQuiz(user.id, quizId, companyName, completeDto);
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER, Role.ADMIN)
  @Delete('delete/:quizId/:companyName')
  async deleteQuiz(
    @CurrentUser() user: UserFromJwt,
    @Param('quizId') quizId: string,
    @Param('companyName') companyName: string,
  ) {
    return await this.quizService.deleteQuiz(user.id, quizId, companyName);
  }
}
