import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { OwnerGuard } from 'src/shared/service/guard/owner.guard';
import { CompanyUserService } from './company_user.service';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';

@Controller('company-user')
export class CompanyUserController {
  constructor(private readonly companyUserService: CompanyUserService) {}

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER, Role.ADMIN)
  @Post('toAdmin')
  async updateMemberToAdmin(@Body() sendDto: SendDto, @CurrentUser() user: UserFromJwt) {
    return this.companyUserService.updateMemberToAdmin(sendDto, user.id);
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER, Role.ADMIN)
  @Post('toMember')
  async updateAdminToMember(@Body() sendDto: SendDto, @CurrentUser() user: UserFromJwt) {
    return this.companyUserService.updateAdminToMember(sendDto, user.id);
  }
}
