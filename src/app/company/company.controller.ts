import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { CompanyService } from './company.service';
import { CompanyDto } from 'src/shared/dto/company/company.dto';
import { CompanyResponse } from 'src/shared/dto/company/company_response.dto';
import { Company } from 'src/db/entity/company.entity';
import { OwnerGuard } from 'src/shared/service/guard/owner.guard';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';

@ApiTags('Company')
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  @ApiOperation({ summary: 'Get all company with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getCompany(
    @Query('page') page = 1,
    @Query('limit') limit = 5,
    @CurrentUser() user: UserFromJwt,
  ): Promise<CompanyResponse> {
    const result = await this.companyService.getCompany(user.id, page, limit);

    return {
      company: result.data,
      page: result.page,
      limit: result.limit,
      total: result.total,
      message: 'Fetched all company successfully with pagination',
    };
  }

  @Get('/:id')
  async getCompanyById(
    @Param('id') id: string,
    @CurrentUser() user: UserFromJwt,
  ): Promise<CompanyResponse> {
    const findCompany = await this.companyService.getCompanyById(user.id, id);

    return {
      company: findCompany,
      message: 'Successfully find company',
    };
  }

  @Get('/:name')
  async getCompanyByName(
    @Param('name') name: string,
    @CurrentUser() user: UserFromJwt,
  ): Promise<CompanyResponse> {
    const findCompany = await this.companyService.getCompanyByName(user.id, name);

    return {
      company: findCompany,
      message: 'Successfully find company',
    };
  }

  @UseGuards(Jwt_Auth0Guard)
  @Post('create')
  @ApiOperation({ summary: 'Creating company' })
  @ApiBody({ type: CompanyDto })
  @ApiResponse({ status: 201, description: 'company created', type: CompanyResponse })
  async createCompany(
    @CurrentUser() user: UserFromJwt,
    @Body() companyDto: CompanyDto,
  ): Promise<CompanyResponse> {
    const savedCompany = await this.companyService.createCompany(companyDto, user);

    return {
      company: savedCompany.company,
      message: 'Company was created successfulle=y',
    };
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Post('update/:name')
  @ApiOperation({ summary: 'Updating company' })
  @ApiBody({ type: CompanyDto })
  @ApiResponse({ status: 201, description: 'company updating', type: CompanyResponse })
  async updateCompany(
    @Body() updateData: CompanyDto,
    @Param('name') name: string,
  ): Promise<{ companies: Company; message: string }> {
    const updatedCompany = await this.companyService.updateCompany(name, updateData);

    return {
      companies: updatedCompany,
      message: 'Successfully updated',
    };
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Post('update/visibility/:name')
  async updateVisibility(
    @Body() updateData: CompanyDto,
    @Param('name') name: string,
  ): Promise<CompanyResponse> {
    const updatedCompany = await this.companyService.updateCompanyVisibility(name, updateData);

    return {
      company: updatedCompany,
      message: `Successfully update visibility to ${updateData.visible}`,
    };
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Delete('delete/:name')
  @ApiOperation({ summary: 'Deleting company' })
  @ApiBody({ type: CompanyDto })
  @ApiResponse({ status: 201, description: 'company deleting', type: CompanyResponse })
  async deleteCompany(@Param('name') name: string): Promise<CompanyResponse> {
    const deleteCompany = await this.companyService.deleteCompany(name);

    return {
      company: [deleteCompany],
      message: 'Company deleted',
    };
  }
}
