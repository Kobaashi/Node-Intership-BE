import { Body, Controller, Delete, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { UserRequestService } from './user_request.service';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Pagination } from 'src/shared/service/decorator/parination.decorator';
import type { QueryPagination } from 'src/shared/interface/pagination.interface';

@ApiTags('Request sent to company by user')
@Controller('user-request')
export class UserRequestController {
  constructor(private readonly userRequestService: UserRequestService) {}

  @ApiOperation({ summary: 'Get all request sent by user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @UseGuards(Jwt_Auth0Guard)
  @Get()
  async getUserRequest(
    @CurrentUser() user: UserFromJwt,
    @Pagination() pagination: QueryPagination,
  ) {
    return await this.userRequestService.getUserRequests(
      user.id,
      pagination.page,
      pagination.limit,
    );
  }

  @ApiOperation({ summary: 'Sent a request to the company' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'request sent', type: ActionResponseDto })
  @UseGuards(Jwt_Auth0Guard)
  @Post('send')
  async sendRequest(@CurrentUser() user: UserFromJwt, @Body() sendDto: SendDto) {
    return await this.userRequestService.sendRequest(user, sendDto);
  }

  @ApiOperation({ summary: 'Cancelled sent a request to the company' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'request cancelled', type: ActionResponseDto })
  @UseGuards(Jwt_Auth0Guard)
  @Post('cancelled')
  async cancellInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.userRequestService.cancelledRequest(user.id, sendDto);
  }

  @ApiOperation({ summary: 'Leave company' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'Leave company', type: ActionResponseDto })
  @UseGuards(Jwt_Auth0Guard)
  @Delete('leave')
  async deleteUserFromCompany(@CurrentUser() user: UserFromJwt, @Body() sendDto: SendDto) {
    return await this.userRequestService.leaveCompany(user.id, sendDto);
  }
}
