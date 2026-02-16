import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { OwnerGuard } from 'src/shared/service/guard/auth/owner.guard';
import { CompanyUserService } from './company_user.service';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';

@Controller('company-user')
export class CompanyUserController {
  constructor(private readonly companyUserService: CompanyUserService) {}

  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Post('toAdmin')
  async updateMemberToAdmin(@Body() sendDto: SendDto, @CurrentUser() user: UserFromJwt) {
    return this.companyUserService.updateMemberToAdmin(sendDto, user.id);
  }

  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Post('toMember')
  async updateAdminToMember(@Body() sendDto: SendDto, @CurrentUser() user: UserFromJwt) {
    return this.companyUserService.updateAdminToMember(sendDto, user.id);
  }
}
