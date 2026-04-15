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
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { CompanyService } from './company.service';
import { CompanyDto } from 'src/shared/dto/company/company.dto';
import {
  PaginatedCompanyResponse,
  SingleCompanyResponse,
} from 'src/shared/dto/company/company_response.dto';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';
import { Pagination } from 'src/shared/service/decorator/parination.decorator';
import type { QueryPagination } from 'src/shared/interface/pagination.interface';
import { User } from 'src/db/entity/user.entity';

@ApiTags('Company')
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @UseGuards(Jwt_Auth0Guard)
  @Get()
  @ApiOperation({ summary: 'Get all companies with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'own', required: false, type: Boolean, description: 'Show only my companies' })
  async getCompany(
    @Pagination() pagination: QueryPagination,
    @CurrentUser() user: UserFromJwt,
    @Query('own') own?: string,
  ): Promise<PaginatedCompanyResponse> {
    if (!user) throw new UnauthorizedException('User not found');
    const isOwn = own === 'true';

    const result = await this.companyService.getCompany(
      user.id,
      pagination.page,
      pagination.limit,
      isOwn,
    );

    return {
      company: result.data,
      page: result.page,
      limit: result.limit,
      total: result.total,
      message: 'Fetched companies successfully',
    };
  }

  @Get('/:id')
  async getCompanyById(
    @Param('id') id: string,
    @CurrentUser() user: UserFromJwt,
  ): Promise<SingleCompanyResponse> {
    const findCompany = await this.companyService.getCompanyById(user.id, id);

    return {
      data: findCompany.data,
      message: 'Successfully find company',
    };
  }

  @Get('/:name')
  async getCompanyByName(
    @Param('name') name: string,
    @CurrentUser() user: UserFromJwt,
  ): Promise<SingleCompanyResponse> {
    const findCompany = await this.companyService.getCompanyByName(user.id, name);

    return {
      data: findCompany,
      message: 'Successfully find company',
    };
  }

  @UseGuards(Jwt_Auth0Guard)
  @Post('create')
  @ApiOperation({ summary: 'Creating company' })
  @ApiBody({ type: CompanyDto })
  @ApiResponse({ status: 201, description: 'company created', type: SingleCompanyResponse })
  async createCompany(
    @CurrentUser() user: UserFromJwt,
    @Body() companyDto: CompanyDto,
  ): Promise<SingleCompanyResponse> {
    const savedCompany = await this.companyService.createCompany(companyDto, user);

    return {
      data: savedCompany.data,
      message: 'Company was created successfulle=y',
    };
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Post('update/:name')
  @ApiOperation({ summary: 'Updating company' })
  @ApiBody({ type: CompanyDto })
  @ApiResponse({ status: 201, description: 'company updating', type: SingleCompanyResponse })
  async updateCompany(
    @Body() updateData: CompanyDto,
    @Param('name') name: string,
  ): Promise<SingleCompanyResponse> {
    const updatedCompany = await this.companyService.updateCompany(name, updateData);

    return {
      data: updatedCompany.data,
      message: 'Successfully updated',
    };
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Post('update/visibility/:name')
  async updateVisibility(
    @Body() updateData: CompanyDto,
    @Param('name') name: string,
  ): Promise<SingleCompanyResponse> {
    const updatedCompany = await this.companyService.updateCompanyVisibility(name, updateData);

    return {
      data: updatedCompany.data,
      message: `Successfully update visibility to ${updateData.visible}`,
    };
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Delete('delete/:name')
  @ApiOperation({ summary: 'Deleting company' })
  @ApiBody({ type: CompanyDto })
  @ApiResponse({ status: 201, description: 'company deleting', type: SingleCompanyResponse })
  async deleteCompany(@Param('name') name: string): Promise<SingleCompanyResponse> {
    const deleteCompany = await this.companyService.deleteCompany(name);

    return {
      data: deleteCompany.data,
      message: 'Company deleted',
    };
  }
}
