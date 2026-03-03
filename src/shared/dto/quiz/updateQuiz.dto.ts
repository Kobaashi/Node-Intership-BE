import { ArrayMinSize, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateAnswerOptionDto {
  @IsString()
  @IsNotEmpty()
  text: string;

  @IsOptional()
  id?: string;
}

export class UpdateQuestionDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  question: string;

  @IsString()
  @IsNotEmpty()
  correctOptionId: string;

  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => UpdateAnswerOptionDto)
  options: UpdateAnswerOptionDto[];
}

export class UpdateQuizDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsNotEmpty()
  frequencyInDays: number;

  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UpdateQuestionDto)
  questions: UpdateQuestionDto[];
}
