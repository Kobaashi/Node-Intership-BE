import { Body, Controller, Delete, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { RequestService } from './request.service';
import { OwnerGuard } from 'src/shared/service/guard/owner.guard';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';

@Controller('request')
export class RequestController {
  constructor(private readonly requestService: RequestService) {}

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Get()
  async getCompanyRequest(
    @CurrentUser() user: UserFromJwt,
    @Query('page') page = 1,
    @Query('limit') limit = 5,
  ) {
    return await this.requestService.getCompanyRequest(user.id, page, limit);
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Post('accepted')
  async acceptedRequest(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.requestService.acceptedRequest(user.id, sendDto);
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Post('declined')
  async declinedRequest(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.requestService.declinedRequest(user.id, sendDto);
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Delete('delete')
  async deleteUserFromCompany(@CurrentUser() user: UserFromJwt, @Body() sendDto: SendDto) {
    return await this.requestService.deleteUserFromCompany(user.id, sendDto);
  }
}
