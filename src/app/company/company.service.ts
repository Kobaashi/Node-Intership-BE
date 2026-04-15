import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Company } from 'src/db/entity/company.entity';
import { CompanyDto } from 'src/shared/dto/company/company.dto';
import { SingleCompanyResponse } from 'src/shared/dto/company/company_response.dto';
import { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { Repository } from 'typeorm';
import { UserService } from '../user/user.service';
import { PaginationResult } from 'src/shared/interface/pagination.interface';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Role } from 'src/shared/enum/role.enum';

@Injectable()
export class CompanyService {
  private readonly logger = new Logger('company');

  constructor(
    @InjectRepository(Company)
    private readonly companyRepository: Repository<Company>,
    @InjectRepository(CompanyUser)
    private readonly companyUserRepository: Repository<CompanyUser>,
    private readonly userService: UserService,
    private readonly paginationService: PaginationService,
  ) {}

  async getCompanyById(userId: string, id: string): Promise<SingleCompanyResponse> {
    const company = await this.companyRepository.findOne({
      where: [
        { id, visible: 'visible' },
        { id, visible: 'hidden', owner: { id: userId } },
      ],
      relations: ['owner', 'companyUsers', 'companyUsers.user'],
    });

    if (!company) {
      this.logger.error('Cannot find company');
      throw new NotFoundException('Cannot find company');
    }

    return {
      data: company,
      message: 'Successfully fetch company by id',
    };
  }

  async getCompany(
    userId: string,
    page: number,
    limit: number,
    own: boolean = false,
  ): Promise<PaginationResult<Company>> {
    this.logger.log(
      `Fetching companies for user ${userId}: page ${page}, limit ${limit}, own=${own}`,
    );

    try {
      let whereCondition: any;

      if (own) {
        whereCondition = { owner: { id: userId } };
      } else {
        whereCondition = [{ visible: 'visible' }, { visible: 'hidden', owner: { id: userId } }];
      }

      return await this.paginationService.paginate(this.companyRepository, page, limit, {
        where: whereCondition,
        relations: ['owner'],
        order: { createdAt: 'DESC' },
      });
    } catch (error: any) {
      this.logger.error(`Error fetching companies: ${error.message}`);
      throw new BadRequestException('Cannot fetch companies');
    }
  }

  async getCompanyByName(userId: string, name: string): Promise<Company> {
    const company = await this.companyRepository.findOne({
      where: [
        { name, visible: 'visible' },
        { name, visible: 'hidden', owner: { id: userId } },
      ],
      relations: ['owner'],
    });

    if (!company) {
      this.logger.error('Cannot find company');
      throw new NotFoundException('Cannot find company');
    }

    return company;
  }

  async createCompany(companyDto: CompanyDto, user: UserFromJwt): Promise<SingleCompanyResponse> {
    const dbUser = await this.userService.getUserByEmail(user.email);

    if (!dbUser) {
      this.logger.error('User not found');
      throw new NotFoundException('User not found');
    }

    const newCompany: Company = this.companyRepository.create({
      name: companyDto.name,
      description: companyDto.description,
      owner: dbUser,
      createdAt: new Date(),
      updatedAt: null,
      deletedAt: null,
    });

    const savedCompany = await this.companyRepository.save(newCompany);

    const savedComapnyOwner = this.companyUserRepository.create({
      user: dbUser,
      company: savedCompany,
      role: Role.OWNER,
    });

    await this.companyUserRepository.save(savedComapnyOwner);

    return {
      data: savedCompany,
      message: 'Successfully create company',
    };
  }

  async updateCompany(name: string, companyDto: CompanyDto): Promise<SingleCompanyResponse> {
    try {
      const company = await this.companyRepository.findOne({ where: { name } });

      if (!company) {
        this.logger.error('such company dont exist');
        throw new NotFoundException('such company dont exist');
      }

      company.name = companyDto.name ?? company.name;
      company.description = companyDto.description ?? company.description;

      const updateCompany = await this.companyRepository.save(company);
      this.logger.log(`Company with name ${company.name} successfully updated`);
      return {
        data: updateCompany,
        message: 'Successfully update company',
      };
    } catch (error: any) {
      this.logger.error(`Error updating company with name ${name}: ${error.message}`);
      throw new BadRequestException('Cannot update Company');
    }
  }

  async updateCompanyVisibility(
    name: string,
    companyDto: CompanyDto,
  ): Promise<SingleCompanyResponse> {
    try {
      const company = await this.companyRepository.findOne({ where: { name } });

      if (!company) {
        this.logger.error('such company dont exist');
        throw new NotFoundException('such company dont exist');
      }

      company.visible = companyDto.visible ?? company.visible;

      const updateCompany = await this.companyRepository.save(company);
      this.logger.log(`Company with name ${company.name} successfully updated`);
      return {
        data: updateCompany,
        message: 'Successfully update visibility company',
      };
    } catch (error: any) {
      this.logger.error(`Error updating company with name ${name}: ${error.message}`);
      throw new BadRequestException('Cannot update Company');
    }
  }

  async deleteCompany(name: string): Promise<SingleCompanyResponse> {
    try {
      const dbCompany = await this.companyRepository.findOne({ where: { name } });

      if (!dbCompany) {
        this.logger.error('Such company does not exist');
        return { message: 'Company not found for deletion' };
      }

      dbCompany.visible = 'hidden';
      const result = await this.companyRepository.softDelete({ id: dbCompany.id });

      if (result.affected === 0) {
        this.logger.warn(`Company with id ${dbCompany.id} not found for deletion`);
        return { message: 'Company not found for deletion' };
      }

      this.logger.log(`Company with id ${dbCompany.id} soft deleted`);
      return { data: dbCompany, message: 'Successfully deleted company' };
    } catch (error: any) {
      this.logger.error(`Error deleting company: ${error.message}`);
      throw new BadRequestException('Cannot delete company');
    }
  }
}
