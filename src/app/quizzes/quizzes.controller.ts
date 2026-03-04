import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { RoleGuard } from 'src/shared/service/guard/role.guard';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { OwnerGuard } from 'src/shared/service/guard/owner.guard';
import { QuizzesService } from './quizzes.service';
import { NewQuizDto } from 'src/shared/dto/quiz/quiz.dto';
import { QuizResponseDto } from 'src/shared/dto/quiz/quizRespone.dto';
import { UpdateQuestionDto, UpdateQuizDto } from 'src/shared/dto/quiz/updateQuiz.dto';
import { CompleteQuizDto, QuizCompletionResultDto } from 'src/shared/dto/quiz/complete_quiz.dto';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';

@ApiTags('Quizzes')
@Controller('quizzes')
export class QuizzesController {
  constructor(private readonly quizService: QuizzesService) {}

  @ApiOperation({ summary: 'Get all quizzes with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @Get('/:companyName')
  async getAllQuizzes(
    @Param('companyName') companyName: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 5,
  ) {
    const Quizzes = await this.quizService.getQuizzes(companyName, page, limit);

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

  @UseGuards(Jwt_Auth0Guard)
  @Post(':companyName/:quizId/complete')
  @HttpCode(200)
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
