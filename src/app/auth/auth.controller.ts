import { Body, Controller, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from 'src/shared/dto/auth/login.dto';
import * as express from 'express';
import { LoginResponse } from 'src/shared/dto/auth/login_response.dto';
import { Cookies } from 'src/shared/service/decorator/cookies.decorator';
import { JwtAuthGuard } from 'src/shared/service/guard/auth/jwt-auth.guard';
import { Auth0User } from 'src/shared/service/decorator/auth0.decorator';
import type { Auth0Profile } from 'src/shared/interface/auth0.interface';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(JwtAuthGuard)
  @Post('login')
  @ApiOperation({ summary: 'Login user by email and password or via Auth0' })
  @ApiResponse({
    status: 200,
    description: 'Successfully login user.',
    type: [LoginResponse],
  })
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: express.Response,
    @Auth0User() user?: Auth0Profile,
  ): Promise<LoginResponse> {
    console.log('Controller login called:', { loginDto, user });
    return this.authService.login(loginDto, res, user);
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

  @Get('me')
  @Post('refresh-token')
  @ApiOperation({ summary: 'get user from jwtToken' })
  @ApiResponse({
    status: 200,
    description: 'Successfully get user from accessToken.',
  })
  async getUserByJwt(@Cookies('accessToken') token: string) {
    const user = await this.authService.getUserByJwt(token);

    return {
      user,
      message: 'Successfully fetch user by jwt',
    };
  }
}
