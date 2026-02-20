import { Module } from '@nestjs/common';
import { RatingService } from './rating.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';

@Module({
  imports: [TypeOrmModule.forFeature([QuizComplete])],
  providers: [RatingService],
  exports: [RatingService],
})
export class RatingModule {}
