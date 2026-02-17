import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { Role } from 'src/shared/enum/role.enum';
import { Repository } from 'typeorm';

@Injectable()
export class QuizzesService {
  private readonly logger = new Logger('quizzes');

  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
  ) {}

  async createQuiz(userId: string, name: string) {
    const user = await this.companyUserRepo.findOne({
      where: { id: userId, role: Role.OWNER },
    });

    if (!user) {
      this.logger.error('You are not owner');
      throw new NotFoundException('You are not owner');
    }
  }
}
