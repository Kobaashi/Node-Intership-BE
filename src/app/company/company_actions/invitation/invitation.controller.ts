import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { InvitationService } from './invitation.service';
import { SendInvitationDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { InvitationResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { OwnerGuard } from 'src/shared/service/guard/auth/owner.guard';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';

@Controller('invitation')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}

  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Get()
  async getCompanyInvitations(@CurrentUser() user: UserFromJwt) {
    return await this.invitationService.getCompanyInvitation(user.id);
  }

  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Post('send')
  async sendInvitation(@Body() sendDto: SendInvitationDto): Promise<InvitationResponseDto> {
    return await this.invitationService.sendInvitation(sendDto);
  }

  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Post('cancelled')
  async cancellInvitation(@CurrentUser() user: UserFromJwt, @Body() sendDto: SendInvitationDto) {
    return await this.invitationService.cancelledInvitation(user.id, sendDto);
  }
}
