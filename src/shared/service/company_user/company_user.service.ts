import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Repository } from 'typeorm';
import { UserService } from 'src/app/user/user.service';
import { Role } from 'src/shared/enum/role.enum';
import { CompanyService } from 'src/app/company/company.service';

@Injectable()
export class CompanyUserService {
  private readonly logger = new Logger('company-user');

  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    private readonly companyService: CompanyService,
    private readonly userService: UserService,
  ) {}

  async createCompanyUser(userId: string, companyName: string) {
    const company = await this.companyService.getCompanyByName(companyName);

    if (!company) {
      this.logger.error('Such company dont exist');
      throw new NotFoundException('Such company dont exist');
    }

    const user = await this.userService.getUserByIdOrAuth0Id(userId);

    if (!user) {
      this.logger.error('You dont create account');
      throw new NotFoundException('You dont create account');
    }

    const existing = await this.companyUserRepo.findOne({
      where: {
        user: { id: userId },
        company: { id: company.id },
      },
    });

    if (existing) return existing;

    const addUserToCompany = await this.companyUserRepo.create({
      user: { id: user.id },
      company: { id: company.id },
      role: Role.MEMBER,
    });

    const savedUserToCompany = await this.companyUserRepo.save(addUserToCompany);

    return savedUserToCompany;
  }
}
