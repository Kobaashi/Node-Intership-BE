import { Body, Controller, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from 'src/shared/dto/auth/login.dto';
import * as express from 'express';
import { LoginResponse } from 'src/shared/dto/auth/login_response.dto';
import type { Auth0Profile } from 'src/shared/interface/auth0.interface';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { OptionalAuth0Guard } from 'src/shared/service/guard/auth/optional.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(OptionalAuth0Guard)
  @Post('login')
  @ApiOperation({ summary: 'Login user by email and password or via Auth0' })
  @ApiResponse({
    status: 200,
    description: 'Successfully login user.',
    type: [LoginResponse],
  })
  async login(
    @Res({ passthrough: true }) res: express.Response,
    @Body() loginDto?: LoginDto,
    @CurrentUser() user?: Auth0Profile,
  ): Promise<LoginResponse> {
    return await this.authService.login(loginDto, res, user);
  }

  @Post('refresh-token')
  @ApiOperation({ summary: 'refresh tokens' })
  @ApiResponse({
    status: 200,
    description: 'Successfully refresh tokens.',
  })
  async refresh(@Req() req: express.Request, @Res({ passthrough: true }) res: express.Response) {
    return this.authService.refresh(req, res);
  }

  @UseGuards(Jwt_Auth0Guard)
  @Get('me')
  @ApiOperation({ summary: 'get user from jwtToken' })
  @ApiResponse({
    status: 200,
    description: 'Successfully get user from accessToken.',
  })
  async getMe(@CurrentUser() user: UserFromJwt) {
    return {
      user,
      message: 'Successfully fetch user by jwt',
    };
  }

  @UseGuards(Jwt_Auth0Guard)
  @Post('logout')
  @ApiOperation({ summary: 'Logout' })
  @ApiResponse({
    status: 200,
    description: 'Successfully logout.',
  })
  async logout(
    @CurrentUser() user: UserFromJwt,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    await this.authService.revokeRefreshToken(user.id, user.refreshToken);
    this.authService.logout(res);
  }
}
