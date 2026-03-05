import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Repository } from 'typeorm';
import { CompanyService } from '../../company.service';
import { UserService } from 'src/app/user/user.service';
import { Role } from 'src/shared/enum/role.enum';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { send } from 'node:process';
import { CompanyUserResponseDto } from 'src/shared/dto/company_user/company_userResponse.dto';

@Injectable()
export class CompanyUserService {
  private readonly logger = new Logger('company-user');

  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    private readonly companyService: CompanyService,
    private readonly userService: UserService,
  ) {}

  async createCompanyUser(userId: string, companyName: string): Promise<CompanyUserResponseDto> {
    const company = await this.companyService.getCompanyByName(userId, companyName);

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

    return {
      user: savedUserToCompany.user,
      company: savedUserToCompany.company,
      role: savedUserToCompany.role,
    };
  }

  async updateMemberToAdmin(sendDto: SendDto, userId: string): Promise<CompanyUserResponseDto> {
    const user = await this.userService.getUserByEmail(sendDto.userEmail);

    if (!user) {
      this.logger.error('Such user dont exist');
      throw new NotFoundException('Such user dont exist');
    }

    const company = await this.companyService.getCompanyByName(userId, sendDto.companyName);

    if (!company) {
      this.logger.error('Such company dont exist');
      throw new NotFoundException('Such company dont exist');
    }

    const companyUser = await this.companyUserRepo.findOne({
      where: {
        user: { email: user.email },
        company: { name: company.name },
        role: Role.MEMBER,
      },
      relations: ['user', 'company'],
    });

    if (!companyUser) {
      this.logger.error('User is not a member of this company');
      throw new NotFoundException('User is not a member of this company');
    }

    companyUser.role = Role.ADMIN;

    const updatedToAdmin = await this.companyUserRepo.save(companyUser);
    this.logger.log(`User ${user.email} promoted to ADMIN in company ${company.name}`);

    return {
      user: updatedToAdmin.user,
      company: updatedToAdmin.company,
      role: updatedToAdmin.role,
    };
  }

  async updateAdminToMember(sendDto: SendDto, userId: string): Promise<CompanyUserResponseDto> {
    const user = await this.userService.getUserByEmail(sendDto.userEmail);

    if (!user) {
      this.logger.error('Such user dont exist');
      throw new NotFoundException('Such user dont exist');
    }

    const company = await this.companyService.getCompanyByName(userId, sendDto.companyName);

    if (!company) {
      this.logger.error('Such company dont exist');
      throw new NotFoundException('Such company dont exist');
    }

    const companyUser = await this.companyUserRepo.findOne({
      where: {
        user: { email: user.email },
        company: { name: company.name },
        role: Role.ADMIN,
      },
      relations: ['user', 'company'],
    });

    if (!companyUser) {
      this.logger.error('User is not a member of this company');
      throw new NotFoundException('User is not a member of this company');
    }

    companyUser.role = Role.MEMBER;

    const updatedToMemeber = await this.companyUserRepo.save(companyUser);
    this.logger.log(`User ${user.email} demoted  to Member in company ${company.name}`);

    return {
      user: updatedToMemeber.user,
      company: updatedToMemeber.company,
      role: updatedToMemeber.role,
    };
  }
}
