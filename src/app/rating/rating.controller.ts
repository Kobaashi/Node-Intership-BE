import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { RatingService } from './rating.service';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CompanyRoleGuard } from 'src/shared/service/guard/company_role.guard';
import { CompanyRoles } from 'src/shared/service/decorator/role.decorator';
import { Role } from 'src/shared/enum/role.enum';

@ApiTags('Rating')
@Controller('rating')
export class RatingController {
  constructor(private readonly ratingService: RatingService) {}

  @ApiOperation({ summary: 'Diplsay rating in company' })
  @ApiParam({
    name: 'companyName',
    type: String,
    description: 'Назва компанії',
    example: 'google',
  })
  @ApiResponse({ status: 201, description: 'Rating in company' })
  @UseGuards(Jwt_Auth0Guard, CompanyRoleGuard)
  @CompanyRoles(Role.OWNER, Role.ADMIN, Role.MEMBER)
  @Get('users/:companyName')
  async getUserCompanyRating(@Param('companyName') companyName: string) {
    const rating = await this.ratingService.getAllUserRatingsInCompany(companyName);
    return { rating };
  }

  @ApiOperation({ summary: 'Diplsay global rating' })
  @ApiResponse({ status: 201, description: 'Global rating' })
  @UseGuards(Jwt_Auth0Guard)
  @Get('global')
  async getSystemRating() {
    const rating = await this.ratingService.getSystemGlobalRating();
    return { rating };
  }
}
