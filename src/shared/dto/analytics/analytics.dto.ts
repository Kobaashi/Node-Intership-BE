// src/analytics/dto/analytics.dto.ts
import { IsString, IsUUID, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class QuizDynamicsDto {
  @ApiProperty({ example: '2023-10-25' })
  date: string;

  @ApiProperty({ example: 85.5 })
  averageScore: number;

  @ApiProperty({ required: false })
  quizId?: string;
}

export class QuizLastCompletionDto {
  @ApiProperty()
  quizId: string;

  @ApiProperty()
  quizTitle: string;

  @ApiProperty()
  lastCompletedAt: Date;
}

export class UserAnalyticsDto {
  @ApiProperty({ description: 'Середній бал по всіх квізах' })
  overallAverageScore: number;

  @ApiProperty({ description: 'Місце в глобальному рейтингу' })
  rating: number;

  @ApiProperty({ type: [QuizDynamicsDto] })
  quizDynamics: QuizDynamicsDto[];

  @ApiProperty({ type: [QuizLastCompletionDto] })
  lastCompletions: QuizLastCompletionDto[];
}

export class CompanyUserDto {
  @ApiProperty()
  userId: string;

  @ApiProperty()
  userName: string;

  @ApiProperty()
  averageScore: number;

  @ApiProperty({ required: false })
  lastCompletionTime?: Date;
}

export class UserIdParamDto {
  @IsUUID()
  @IsString()
  @ApiProperty()
  userId: string;
}
