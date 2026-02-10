import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { CompanyService } from './company.service';
import { CompanyDto } from 'src/shared/dto/company/company.dto';
import { CompanyResponse } from 'src/shared/dto/company/company_response.dto';
import { Company } from 'src/db/entity/company.entity';

@ApiTags('Company')
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  async getCompany() {
    return this.companyService.getCompany();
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

  @UseGuards(Jwt_Auth0Guard)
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

  @UseGuards(Jwt_Auth0Guard)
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
