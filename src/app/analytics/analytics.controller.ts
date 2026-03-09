// src/analytics/analytics.controller.ts
import { Controller, Get, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import {
  UserAnalyticsDto,
  CompanyUserDto,
  QuizDynamicsDto,
  UserIdParamDto,
} from 'src/shared/dto/analytics/analytics.dto';
import { RoleGuard } from 'src/shared/service/guard/role.guard';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';

@ApiTags('Analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('me')
  @UseGuards(Jwt_Auth0Guard)
  @ApiOperation({ summary: 'Analytics for current user' })
  async getMyAnalytics(@CurrentUser() user: UserFromJwt): Promise<UserAnalyticsDto> {
    return this.analyticsService.getUserPersonalAnalytics(user.id);
  }

  @Get(':companyId/stats')
  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.ADMIN, Role.OWNER)
  @ApiOperation({ summary: 'Dynamic company (average score in days)' })
  async getCompanyStats(
    @Param('companyId') companyId: string,
  ): Promise<{ dynamics: QuizDynamicsDto[] }> {
    const dynamics = await this.analyticsService.getCompanyOverallDynamics(companyId);
    return { dynamics };
  }

  @Get(':companyId/users')
  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.ADMIN, Role.OWNER)
  @ApiOperation({ summary: 'List member in company wіth results' })
  async getCompanyUsers(
    @Param('companyId') companyId: string,
  ): Promise<{ users: CompanyUserDto[] }> {
    const users = await this.analyticsService.getCompanyUsersAnalytics(companyId);
    return { users };
  }

  @Get(':companyId/users/:userId')
  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.ADMIN, Role.OWNER)
  @ApiOperation({ summary: 'Detail denamics specific member in company' })
  async getUserDetails(
    @Param('companyId') companyId: string,
    @CurrentUser() user: UserFromJwt,
  ): Promise<{ userId: string; dynamics: QuizDynamicsDto[] }> {
    const dynamics = await this.analyticsService.getUserDetailsForAdmin(companyId, user.id);
    return { userId: user.id, dynamics };
  }
}
