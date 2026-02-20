import { Body, Controller, Delete, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { RequestService } from './request.service';
import { OwnerGuard } from 'src/shared/service/guard/owner.guard';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Pagination } from 'src/shared/service/decorator/parination.decorator';
import type { QueryPagination } from 'src/shared/interface/pagination.interface';

@ApiTags('Request to Company')
@Controller('request')
export class RequestController {
  constructor(private readonly requestService: RequestService) {}

  @ApiOperation({ summary: 'Get all invitations sent by user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Get()
  async getCompanyRequest(
    @CurrentUser() user: UserFromJwt,
    @Pagination() pagination: QueryPagination,
  ) {
    return await this.requestService.getCompanyRequest(user.id, pagination.page, pagination.limit);
  }

  @ApiOperation({ summary: 'Accept a request sent by a user to the company' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'request accepted', type: ActionResponseDto })
  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Post('accepted')
  async acceptedRequest(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.requestService.acceptedRequest(user.id, sendDto);
  }

  @ApiOperation({ summary: 'Decline a request sent by a user to the company' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'request accepted', type: ActionResponseDto })
  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Post('declined')
  async declinedRequest(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.requestService.declinedRequest(user.id, sendDto);
  }

  @ApiOperation({ summary: 'Fire user' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'Fire user', type: ActionResponseDto })
  @UseGuards(Jwt_Auth0Guard, OwnerGuard)
  @Delete('delete')
  async deleteUserFromCompany(@CurrentUser() user: UserFromJwt, @Body() sendDto: SendDto) {
    return await this.requestService.deleteUserFromCompany(user.id, sendDto);
  }
}
