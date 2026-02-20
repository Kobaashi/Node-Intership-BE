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
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { UserInvitationService } from './user_invitation.service';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Pagination } from 'src/shared/service/decorator/parination.decorator';
import type { QueryPagination } from 'src/shared/interface/pagination.interface';

@ApiTags('invatation sent to user')
@Controller('user-invitation')
export class UserInvitationController {
  constructor(private readonly userInvitationService: UserInvitationService) {}

  @ApiOperation({ summary: 'Get all invitations sent by user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @UseGuards(Jwt_Auth0Guard)
  @Get()
  async getUserInvitation(
    @CurrentUser() user: UserFromJwt,
    @Pagination() pagination: QueryPagination,
  ) {
    return await this.userInvitationService.getUserInvitation(
      user.id,
      pagination.page,
      pagination.limit,
    );
  }

  @ApiOperation({ summary: 'Accept a request sent by a company to user ' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'invatation accepted', type: ActionResponseDto })
  @UseGuards(Jwt_Auth0Guard)
  @Post('accepted')
  async cancellInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.userInvitationService.acceptedInvitation(user.id, sendDto);
  }

  @ApiOperation({ summary: 'Decline a request sent by a company to user ' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'invatation Decline', type: ActionResponseDto })
  @UseGuards(Jwt_Auth0Guard)
  @Post('declined')
  async declinedInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.userInvitationService.declinedInvitation(user.id, sendDto);
  }
}
