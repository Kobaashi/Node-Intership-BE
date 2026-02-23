import { ArrayMinSize, IsNotEmpty, IsString, ValidateNested } from 'class-validator';
import { NewQuestionQuiz } from './questionQuiz.dto';
import { Type } from 'class-transformer';

export class NewQuizDto {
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
  company: string;

  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => NewQuestionQuiz)
  question: NewQuestionQuiz[];
}
