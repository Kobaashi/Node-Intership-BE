import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { InvitationService } from './invitation.service';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { OwnerGuard } from 'src/shared/service/guard/auth/owner.guard';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';

@Controller('invitation')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}

  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Get()
  async getCompanyInvitations(
    @CurrentUser() user: UserFromJwt,
    @Query('page') page = 1,
    @Query('limit') limit = 5,
  ) {
    return await this.invitationService.getCompanyInvitation(user.id, page, limit);
  }

  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Post('send')
  async sendInvitation(
    @Body() sendDto: SendDto,
    @CurrentUser() user: UserFromJwt,
  ): Promise<ActionResponseDto> {
    return await this.invitationService.sendInvitation(user.id, sendDto);
  }

  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Post('cancelled')
  async cancellInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.invitationService.cancelledInvitation(user.id, sendDto);
  }
}
