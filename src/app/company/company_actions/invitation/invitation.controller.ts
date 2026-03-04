import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { InvitationService } from './invitation.service';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { OwnerGuard } from 'src/shared/service/guard/owner.guard';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';

@Controller('invitation')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Get()
  async getCompanyInvitations(
    @CurrentUser() user: UserFromJwt,
    @Query('page') page = 1,
    @Query('limit') limit = 5,
  ) {
    return await this.invitationService.getCompanyInvitation(user.id, page, limit);
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Post('send')
  async sendInvitation(
    @Body() sendDto: SendDto,
    @CurrentUser() user: UserFromJwt,
  ): Promise<ActionResponseDto> {
    return await this.invitationService.sendInvitation(user.id, sendDto);
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @Post('cancelled')
  async cancellInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.invitationService.cancelledInvitation(user.id, sendDto);
  }
}
