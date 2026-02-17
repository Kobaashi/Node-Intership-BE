import { ArrayMinSize, IsNotEmpty, IsString } from 'class-validator';

export class NewQuestionQuiz {
  @IsString()
  @IsNotEmpty()
  question: string;

  @IsString()
  @IsNotEmpty()
  correctOptionId: string;

  @ArrayMinSize(2)
  options: string[];
}
