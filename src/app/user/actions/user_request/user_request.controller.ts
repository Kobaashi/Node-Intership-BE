import { Body, Controller, Delete, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { UserRequestService } from './user_request.service';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';

@Controller('user-request')
export class UserRequestController {
  constructor(private readonly userRequestService: UserRequestService) {}

  @UseGuards(Jwt_Auth0Guard)
  @Get()
  async getUserRequest(
    @CurrentUser() user: UserFromJwt,
    @Query('page') page = 1,
    @Query('limit') limit = 5,
  ) {
    return await this.userRequestService.getUserRequests(user.id, page, limit);
  }

  @UseGuards(Jwt_Auth0Guard)
  @Post('send')
  async sendRequest(@CurrentUser() user: UserFromJwt, @Body() sendDto: SendDto) {
    return await this.userRequestService.sendRequest(user.email, sendDto);
  }

  @UseGuards(Jwt_Auth0Guard)
  @Post('cancelled')
  async cancellInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.userRequestService.cancelledRequest(user.id, sendDto);
  }

  @UseGuards(Jwt_Auth0Guard)
  @Delete('leave')
  async deleteUserFromCompany(@CurrentUser() user: UserFromJwt, @Body() sendDto: SendDto) {
    return await this.userRequestService.leaveCompany(user.id, sendDto);
  }
}
