import {
  Body,
  ConflictException,
  Controller,
  Get,
  Logger,
  NotFoundException,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Company } from 'src/db/entity/company.entity';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { Repository } from 'typeorm';
import { UserInvitationService } from './user_invitation.service';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';

@Controller('user-invitation')
export class UserInvitationController {
  constructor(private readonly userInvitationService: UserInvitationService) {}

  @UseGuards(Jwt_Auth0Guard)
  @Get()
  async getUserInvitation(
    @CurrentUser() user: UserFromJwt,
    @Query('page') page = 1,
    @Query('limit') limit = 5,
  ) {
    return await this.userInvitationService.getUserInvitation(user.id, page, limit);
  }

  @UseGuards(Jwt_Auth0Guard)
  @Post('accepted')
  async cancellInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.userInvitationService.acceptedInvitation(user.id, sendDto);
  }

  @UseGuards(Jwt_Auth0Guard)
  @Post('declined')
  async declinedInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.userInvitationService.declinedInvitation(user.id, sendDto);
  }
}
