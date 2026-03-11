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
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { QueryPagination } from 'src/shared/interface/pagination.interface';
import { Pagination } from 'src/shared/service/decorator/parination.decorator';

@ApiTags('Invitation to user')
@Controller('invitation')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @ApiOperation({ summary: 'Get all invitations sent by the company' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @Get()
  async getCompanyInvitations(
    @CurrentUser() user: UserFromJwt,
    @Pagination() pagination: QueryPagination,
  ) {
    return await this.invitationService.getCompanyInvitation(
      user.id,
      pagination.page,
      pagination.limit,
    );
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @ApiOperation({ summary: 'Send an invitation to a user' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'invatation sent', type: ActionResponseDto })
  @Post('send')
  async sendInvitation(
    @Body() sendDto: SendDto,
    @CurrentUser() user: UserFromJwt,
  ): Promise<ActionResponseDto> {
    return await this.invitationService.sendInvitation(user.id, sendDto);
  }

  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER)
  @ApiOperation({ summary: 'Cancel a sent invitation' })
  @ApiBody({ type: ActionResponseDto })
  @ApiResponse({ status: 201, description: 'invatation cancelled', type: ActionResponseDto })
  @Post('cancelled')
  async cancellInvitation(
    @CurrentUser() user: UserFromJwt,
    @Body() sendDto: SendDto,
  ): Promise<ActionResponseDto> {
    return await this.invitationService.cancelledInvitation(user.id, sendDto);
  }
}
