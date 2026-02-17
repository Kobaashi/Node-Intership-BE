import { Module } from '@nestjs/common';
import { QuizzesController } from './quizzes.controller';

@Module({
  imports: [],
  controllers: [QuizzesController],
  providers: [],
  exports: [],
})
export class QuizzesModule {}
