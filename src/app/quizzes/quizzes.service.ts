import { Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Quiz, QuizAnswerOption, QuizQuestion } from 'src/db/entity/quizzes.entity';
import { NewQuizDto } from 'src/shared/dto/quiz/quiz.dto';
import { QuizOverviewDto, QuizResponseDto } from 'src/shared/dto/quiz/quizRespone.dto';
import {
  UpdateAnswerOptionDto,
  UpdateQuestionDto,
  UpdateQuizDto,
} from 'src/shared/dto/quiz/updateQuiz.dto';
import { Role } from 'src/shared/enum/role.enum';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { In, Repository } from 'typeorm';
import { UserService } from '../user/user.service';

@Injectable()
export class QuizzesService {
  private readonly logger = new Logger('quizzes');

  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    @InjectRepository(Quiz)
    private readonly quizRepo: Repository<Quiz>,
    @InjectRepository(QuizQuestion)
    private readonly quizQuestionRepo: Repository<QuizQuestion>,
    @InjectRepository(QuizAnswerOption)
    private readonly quizAnswerOptionRepo: Repository<QuizAnswerOption>,
    private readonly paginationService: PaginationService,
    private readonly userService: UserService,
  ) {}

  async getQuizzes(
    companyName: string,
    page = 1,
    limit = 10,
  ): Promise<{ data: QuizOverviewDto[]; total: number; page: number; limit: number }> {
    const { data: allQuizzes, total } = await this.paginationService.paginate(
      this.quizRepo,
      page,
      limit,
      {
        where: { company: { name: companyName } },
        relations: ['company'],
      },
    );

    const data: QuizOverviewDto[] = allQuizzes.map((q) => ({
      id: q.id,
      title: q.title,
      description: q.description,
      frequencyInDays: q.frequencyInDays,
      companyName: q.company.name,
    }));

    return { data, total, page, limit };
  }

  async createQuiz(
    userId: string,
    companyName: string,
    quizDto: NewQuizDto,
  ): Promise<QuizResponseDto> {
    if (!userId) {
      this.logger.error('You are not login');
      throw new UnauthorizedException('You are not login');
    }

    const user = await this.userService.getUserByIdOrAuth0Id(userId);

    if (!user) {
      this.logger.error('Such user dont exist');
      throw new NotFoundException('Such user dont exist');
    }

    const companyUser = await this.companyUserRepo.findOne({
      where: {
        user: { id: userId },
        role: In([Role.OWNER, Role.ADMIN]),
        company: { name: companyName },
      },
      relations: ['company', 'user'],
    });

    if (!companyUser) {
      this.logger.error('You are not owner');
      throw new NotFoundException('You are not owner');
    }

    const newQuiz = this.quizRepo.create({
      title: quizDto.title,
      description: quizDto.description,
      frequencyInDays: quizDto.frequencyInDays,
      company: companyUser.company,
      createdBy: user,
      questions: quizDto.question.map((q) => ({
        question: q.question,
        correctOptionId: q.correctOptionId,
        options: q.options.map((o) => ({ text: o })),
      })),
    });

    const createdQuiz = await this.quizRepo.save(newQuiz);

    const quizWithRelations = await this.quizRepo.findOne({
      where: { id: createdQuiz.id },
      relations: ['questions', 'questions.options', 'company'],
    });

    if (!quizWithRelations) {
      throw new NotFoundException('Quiz not found after creation');
    }

    return {
      id: quizWithRelations.id,
      title: quizWithRelations.title,
      description: quizWithRelations.description,
      frequencyInDays: quizWithRelations.frequencyInDays,
      companyId: quizWithRelations.company.id,
      questions: quizWithRelations.questions.map((q) => ({
        id: q.id,
        question: q.question,
        correctOptionId: q.correctOptionId,
        options: q.options.map((o) => ({
          id: o.id,
          text: o.text,
        })),
      })),
      message: 'Quiz successsfully created',
    };
  }

  async updateQuiz(
    userId: string,
    quizId: string,
    companyName: string,
    updateDto: UpdateQuizDto,
    updateQuestionDto?: UpdateQuestionDto,
    updateAnswerDto?: UpdateAnswerOptionDto,
  ): Promise<QuizResponseDto> {
    if (!userId) {
      this.logger.error('You are not login');
      throw new UnauthorizedException('You are not login');
    }

    const user = await this.userService.getUserByIdOrAuth0Id(userId);

    if (!user) {
      this.logger.error('Such user dont exist');
      throw new NotFoundException('Such user dont exist');
    }

    const quiz = await this.quizRepo.findOne({
      where: { id: quizId, company: { name: companyName } },
      relations: ['questions', 'questions.options', 'company'],
    });

    if (!quiz) {
      this.logger.error('Quiz not found');
      throw new NotFoundException('Quiz not found');
    }

    const quizQuestions = await this.quizQuestionRepo.find({
      where: { quiz: { id: quiz.id } },
      relations: ['options'],
    });

    if (quizQuestions.length === 0) {
      this.logger.error('Questions not found');
      throw new NotFoundException('Questions not found');
    }

    quiz.title = updateDto.title ?? quiz.title;
    quiz.description = updateDto.description ?? quiz.description;
    quiz.frequencyInDays = updateDto.frequencyInDays ?? quiz.frequencyInDays;
    quiz.updatedBy = user ?? null;

    quizQuestions.map((q) => {
      q.question = updateQuestionDto?.question ?? q.question;

      if (q.options && q.options.length > 0) {
        q.options[0].text = updateAnswerDto?.text ?? q.options[0].text;
      }

      q.correctOptionId = updateQuestionDto?.correctOptionId ?? q.correctOptionId;

      return q;
    });

    await this.quizQuestionRepo.save(quizQuestions);
    const updatedQuiz = await this.quizRepo.save(quiz);

    const quizWithRelations = await this.quizRepo.findOne({
      where: { id: updatedQuiz.id },
      relations: ['questions', 'questions.options', 'company'],
    });

    if (!quizWithRelations) {
      throw new NotFoundException('Quiz not found after update');
    }

    return {
      id: quizWithRelations.id,
      title: quizWithRelations.title,
      description: quizWithRelations.description,
      frequencyInDays: quizWithRelations.frequencyInDays,
      companyId: quizWithRelations.company.id,
      questions: quizWithRelations.questions.map((q) => ({
        id: q.id,
        question: q.question,
        correctOptionId: q.correctOptionId,
        options: q.options.map((o) => ({
          id: o.id,
          text: o.text,
        })),
      })),
      message: 'Quiz successfully updated',
    };
  }

  async deleteQuiz(userId: string, quizId: string, companyName: string): Promise<QuizOverviewDto> {
    if (!userId) {
      this.logger.error('You are not login');
      throw new UnauthorizedException('You are not login');
    }

    const user = await this.userService.getUserByIdOrAuth0Id(userId);

    if (!user) {
      this.logger.error('Such user dont exist');
      throw new NotFoundException('Such user dont exist');
    }

    const quiz = await this.quizRepo.findOne({
      where: { id: quizId, company: { name: companyName } },
      relations: ['questions', 'questions.options', 'company'],
    });

    if (!quiz) {
      this.logger.error('Quiz not found');
      throw new NotFoundException('Quiz not found');
    }

    await this.quizRepo.softRemove(quiz);

    return {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      frequencyInDays: quiz.frequencyInDays,
      companyName: quiz.company.name,
    };
  }
}
