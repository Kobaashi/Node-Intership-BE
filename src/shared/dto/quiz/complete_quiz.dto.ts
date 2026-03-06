import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Quiz } from 'src/db/entity/quizzes.entity';

export class QuizAnswerDto {
  @IsUUID()
  @IsNotEmpty()
  selectedOptionId: string;
}

export class CompleteQuizDto {
  @IsUUID()
  @IsNotEmpty()
  quizId: string;

  @IsString()
  @IsNotEmpty()
  companyName: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizAnswerDto)
  answers: QuizAnswerDto[];
}

export class QuizCompletionResultDto {
  @IsUUID()
  @IsString()
  quizId: string;

  @IsNumber()
  @Min(0)
  totalQuestions: number;

  @IsNumber()
  @Min(0)
  correctAnswers: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  score: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  companyRating: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  globalRating: number;

  @IsString()
  message: string;
}

export class QuizDeleteDto {
  @IsNotEmpty()
  quiz: Quiz;

  @IsString()
  message: string;
}
