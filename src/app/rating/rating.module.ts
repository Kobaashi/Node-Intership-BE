import { Module } from '@nestjs/common';
import { RatingService } from './rating.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([QuizComplete, CompanyUser])],
  providers: [RatingService],
  exports: [RatingService],
})
export class RatingModule {}
