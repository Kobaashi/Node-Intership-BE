import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { RatingService } from './rating.service';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';

@Controller('rating')
export class RatingController {
  constructor(private readonly ratingService: RatingService) {}

  @UseGuards(Jwt_Auth0Guard)
  @Get('users/:companyName')
  async getUserCompanyRating(@Param('companyName') companyName: string) {
    const rating = await this.ratingService.getAllUserRatingsInCompany(companyName);
    return { rating };
  }

  @UseGuards(Jwt_Auth0Guard)
  @Get('global')
  async getSystemRating() {
    const rating = await this.ratingService.getSystemGlobalRating();
    return { rating };
  }
}
