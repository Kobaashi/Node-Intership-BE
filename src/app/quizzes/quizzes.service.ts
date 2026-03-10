import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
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
import { In, MoreThan, Repository } from 'typeorm';
import { UserService } from '../user/user.service';
import {
  CompleteQuizDto,
  QuizCompletionResultDto,
  QuizDeleteDto,
} from 'src/shared/dto/quiz/complete_quiz.dto';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { CompanyService } from '../company/company.service';
import { User } from 'src/db/entity/user.entity';
import { RatingDto } from 'src/shared/dto/rating/rating.dto';
import { RedisService } from 'src/shared/service/redis/redis.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { QuizAnswerRecord } from 'src/shared/interceptor/quiz.interface';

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
    @InjectRepository(QuizComplete)
    private readonly quizCompleteRepo: Repository<QuizComplete>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly paginationService: PaginationService,
    private readonly userService: UserService,
    private readonly companyservice: CompanyService,
    private readonly redisService: RedisService,
    private readonly eventEmitter: EventEmitter2,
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
    });

    const createdQuiz = await this.quizRepo.save(newQuiz);

    for (const q of quizDto.question) {
      const question = this.quizQuestionRepo.create({
        question: q.question,
        correctOptionId: '',
        quiz: createdQuiz,
      });

      const savedQuestion = await this.quizQuestionRepo.save(question);

      const createdOptions = await this.quizAnswerOptionRepo.save(
        q.options.map((opt) =>
          this.quizAnswerOptionRepo.create({
            text: opt.text,
            question: savedQuestion,
          }),
        ),
      );

      const correctIndex = parseInt(q.correctOptionId, 10) - 1;
      const correctOption = createdOptions[correctIndex];

      if (!correctOption) {
        throw new BadRequestException(
          `correctOptionId "${q.correctOptionId}" is out of range for question "${q.question}"`,
        );
      }

      savedQuestion.correctOptionId = correctOption.id;
      await this.quizQuestionRepo.save(savedQuestion);
    }

    const quizWithRelations = await this.quizRepo.findOne({
      where: { id: createdQuiz.id },
      relations: ['questions', 'questions.options', 'company'],
    });

    this.eventEmitter.emit('quiz.created', {
      quiz: quizWithRelations,
      companyId: quizWithRelations?.company.id,
      createdById: userId,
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
      message: 'Quiz successfully created',
    };
  }

  async updateQuiz(
    userId: string,
    quizId: string,
    companyName: string,
    updateDto: UpdateQuizDto,
  ): Promise<QuizResponseDto> {
    if (!userId) throw new UnauthorizedException('You are not logged in');

    const user = await this.userService.getUserByIdOrAuth0Id(userId);
    if (!user) throw new NotFoundException('User not found');

    const quiz = await this.quizRepo.findOne({
      where: { id: quizId, company: { name: companyName } },
      relations: ['questions', 'questions.options', 'company'],
    });
    if (!quiz) throw new NotFoundException('Quiz not found');

    quiz.title = updateDto.title ?? quiz.title;
    quiz.description = updateDto.description ?? quiz.description;
    quiz.frequencyInDays = updateDto.frequencyInDays ?? quiz.frequencyInDays;
    quiz.updatedBy = user;

    if (updateDto.questions?.length) {
      quiz.questions = quiz.questions.map((existingQuestion) => {
        const updatedQuestion = updateDto.questions.find((q) => q.id === existingQuestion.id);
        if (!updatedQuestion) return existingQuestion;

        const newQuestionText = updatedQuestion.question ?? existingQuestion.question;

        const newOptions = (updatedQuestion.options ?? []).reduce(
          (acc, updOption) => {
            const existingOption = existingQuestion.options.find((o) => o.id === updOption.id);
            if (existingOption) {
              acc.push({ ...existingOption, text: updOption.text ?? existingOption.text });
            } else {
              acc.push(
                this.quizAnswerOptionRepo.create({
                  id: updOption.id,
                  text: updOption.text,
                  question: existingQuestion,
                }),
              );
            }
            return acc;
          },
          [...existingQuestion.options],
        );

        let newCorrectOptionId = existingQuestion.correctOptionId;
        if (updatedQuestion.correctOptionId) {
          const matchingOption = newOptions.find((o) => o.id === updatedQuestion.correctOptionId);
          if (!matchingOption) {
            throw new BadRequestException('correctOptionId does not match any option');
          }
          newCorrectOptionId = matchingOption.id;
        }

        return {
          ...existingQuestion,
          question: newQuestionText,
          options: newOptions,
          correctOptionId: newCorrectOptionId,
        };
      });
    }

    await this.quizQuestionRepo.save(quiz.questions);

    const updatedQuiz = await this.quizRepo.save(quiz);

    const quizWithRelations = await this.quizRepo.findOne({
      where: { id: updatedQuiz.id },
      relations: ['questions', 'questions.options', 'company'],
    });

    if (!quizWithRelations) throw new NotFoundException('Quiz not found after update');

    const resposnse = {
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

    this.eventEmitter.emit('quiz.updated', {
      quiz: quizWithRelations,
      companyId: quizWithRelations.company.id,
      updatedById: userId,
    });

    return resposnse;
  }

  async deleteQuiz(userId: string, quizId: string, companyName: string): Promise<QuizDeleteDto> {
    if (!userId) {
      this.logger.error('You are not login');
      throw new UnauthorizedException('You are not login');
    }

    const user = await this.userService.getUserByIdOrAuth0Id(userId);
    if (!user) throw new NotFoundException('User not found');

    const quiz = await this.quizRepo.findOne({
      where: { id: quizId, company: { name: companyName } },
      relations: ['questions', 'questions.options', 'company'],
    });
    if (!quiz) throw new NotFoundException('Quiz not found');

    try {
      this.eventEmitter.emit('quiz.deleted', {
        quiz,
        companyId: quiz.company.id,
        deletedById: userId,
      });
      await this.quizRepo.softRemove(quiz);
    } catch (err) {
      this.logger.error('Error deleting quiz:', err);
      throw new InternalServerErrorException('Failed to delete quiz');
    }

    return { quiz, message: 'Quiz deleted' };
  }

  async completeQuiz(
    userId: string,
    quizId: string,
    companyName: string,
    dto: CompleteQuizDto,
  ): Promise<QuizCompletionResultDto> {
    if (!userId) throw new UnauthorizedException('You are not logged in');

    const user = await this.userService.getUserByIdOrAuth0Id(userId);
    if (!user) throw new NotFoundException('User not found');

    const companyUser = await this.companyUserRepo.findOne({
      where: {
        user: { id: user.id },
        company: { name: companyName },
      },
    });
    if (!companyUser) throw new NotFoundException('Such user is not in company');

    const company = await this.companyservice.getCompanyByName(userId, companyName);
    if (!company) throw new NotFoundException('Company not found');

    const quiz = await this.quizRepo.findOne({
      where: { id: quizId, company: { name: companyName } },
      relations: ['questions', 'questions.options'],
    });
    if (!quiz) throw new NotFoundException('Quiz not found');

    if (quiz.frequencyInDays > 0) {
      const lastCompletion = await this.quizCompleteRepo.findOne({
        where: {
          user: { id: userId },
          quiz: { id: quizId },
          completedAt: MoreThan(new Date(Date.now() - quiz.frequencyInDays * 24 * 60 * 60 * 1000)),
        },
        order: { completedAt: 'DESC' },
      });

      if (lastCompletion) {
        const nextAvailable = new Date(
          lastCompletion.completedAt.getTime() + quiz.frequencyInDays * 24 * 60 * 60 * 1000,
        );
        if (nextAvailable > new Date()) {
          throw new ConflictException(
            `You can retake this quiz after ${nextAvailable.toISOString()}`,
          );
        }
      }
    }

    const optionMap = new Map(
      quiz.questions.flatMap((q) =>
        q.options.map((o) => [
          o.id,
          {
            questionId: q.id,
            questionText: q.question,
            selectedOptionText: o.text,
            isCorrect: o.id === q.correctOptionId,
          },
        ]),
      ),
    );

    const answeredQuestions = new Set<string>();
    const answerRecords: QuizAnswerRecord[] = dto.answers.map((ans) => {
      const data = optionMap.get(ans.selectedOptionId);
      if (!data) throw new BadRequestException('Invalid optionId');
      if (answeredQuestions.has(data.questionId)) {
        throw new BadRequestException('Duplicate answer for same question');
      }
      answeredQuestions.add(data.questionId);

      const question = quiz.questions.find((q) => q.id === data.questionId);
      const option = question?.options.find((o) => o.id === ans.selectedOptionId);

      return {
        questionId: data.questionId,
        questionText: question?.question || '',
        selectedOptionId: ans.selectedOptionId,
        selectedOptionText: option?.text || '',
        isCorrect: data.isCorrect,
      };
    });

    if (answeredQuestions.size !== quiz.questions.length) {
      throw new BadRequestException('Not all questions answered');
    }

    const correctCount = answerRecords.reduce((acc, a) => acc + Number(a.isCorrect), 0);
    const totalQuestions = quiz.questions.length;
    const score = Math.round((correctCount / totalQuestions) * 10000) / 10000;

    const completion = this.quizCompleteRepo.create({
      user: { id: userId },
      quiz: { id: quizId },
      company: { id: company.id },
      totalQuestions,
      correctAnswers: correctCount,
      score,
      answers: answerRecords,
    });
    await this.quizCompleteRepo.save(completion);

    await this.quizCompleteRepo.save(completion);
    const completionId = completion.id;

    companyUser.totalQuestionsAnswered = (companyUser.totalQuestionsAnswered || 0) + totalQuestions;
    companyUser.totalCorrectAnswers = (companyUser.totalCorrectAnswers || 0) + correctCount;
    companyUser.overAllRating = companyUser.totalCorrectAnswers
      ? companyUser.totalCorrectAnswers / companyUser.totalQuestionsAnswered
      : 0;

    await this.companyUserRepo.save(companyUser);

    await this.redisService.storeQuizAnswers({
      userId,
      quizId,
      completionId,
      companyId: company.id,
      companyName: company.name,
      answers: answerRecords,
    });

    const [companyRatingDto, globalRatingDto] = await Promise.all([
      this.getCompanyRating(userId, companyName),
      this.getGlobalRating(userId),
    ]);

    this.logger.debug(
      '💾 Saving answers to DB:',
      JSON.stringify(answerRecords.slice(0, 1), null, 2),
    );
    return {
      quizId,
      totalQuestions,
      correctAnswers: correctCount,
      score,
      companyRating: Number(companyRatingDto.score.toFixed(4)),
      globalRating: Number(globalRatingDto.score.toFixed(4)),
      message: 'Quiz completed successfully',
    };
  }

  private async getCompanyRating(userId: string, companyName: string): Promise<RatingDto> {
    const completions = await this.quizCompleteRepo.find({
      where: { user: { id: userId }, company: { name: companyName } },
      select: ['correctAnswers', 'totalQuestions'],
      relations: ['user'],
    });

    if (!completions.length) {
      this.logger.warn(`No quiz completions found for user ${userId}`);
      throw new NotFoundException('No quiz completions found for this user in the company');
    }

    const user = completions[0].user;
    const totalCorrect = completions.reduce((acc, c) => acc + c.correctAnswers, 0);
    const totalQuestions = completions.reduce((acc, c) => acc + c.totalQuestions, 0);
    const score = totalQuestions ? totalCorrect / totalQuestions : 0;

    return {
      user,
      score,
      message: 'Company rating calculated successfully',
    };
  }

  private async getGlobalRating(userId: string): Promise<RatingDto> {
    const completions = await this.quizCompleteRepo.find({
      where: { user: { id: userId } },
      select: ['correctAnswers', 'totalQuestions'],
      relations: ['user'],
    });

    if (!completions.length) {
      this.logger.warn(`No quiz completions found for user ${userId}`);
      throw new NotFoundException('No quiz completions found for this user in the company');
    }

    const user = completions[0].user;
    const totalCorrect = completions.reduce((acc, c) => acc + c.correctAnswers, 0);
    const totalQuestions = completions.reduce((acc, c) => acc + c.totalQuestions, 0);
    const score = totalQuestions ? totalCorrect / totalQuestions : 0;

    return {
      user,
      score,
      message: 'Global rating calculated successfully',
    };
  }
}
