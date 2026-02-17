import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class QuizAnswerOptionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  text: string;
}

export class QuizQuestionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  question: string;

  @ApiProperty()
  correctOptionId: string;

  @ApiProperty({ type: [QuizAnswerOptionResponseDto] })
  options: QuizAnswerOptionResponseDto[];
}

export class QuizResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  frequencyInDays: number;

  @ApiProperty()
  companyId: string;

  @ApiProperty({ type: [QuizQuestionResponseDto] })
  questions: QuizQuestionResponseDto[];

  @IsString()
  message?: string;
}

export class QuizOverviewDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsNotEmpty()
  frequencyInDays: number;

  @IsString()
  @IsNotEmpty()
  companyName: string;
}
