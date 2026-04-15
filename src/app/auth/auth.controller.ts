import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from 'src/shared/dto/auth/login.dto';
import * as express from 'express';
import { LoginResponse } from 'src/shared/dto/auth/login_response.dto';
import type { Auth0Profile } from 'src/shared/interface/auth0.interface';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { UserService } from '../user/user.service';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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
  ): Promise<LoginResponse> {
    return await this.authService.login(loginDto, res);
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
  async logout(
    @CurrentUser() user: UserFromJwt,
    @Req() req: express.Request,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const refreshToken = req.cookies?.refreshToken;
    await this.authService.revokeRefreshToken(user.id, refreshToken);
    this.authService.logout(res);
    return { message: 'Logged out successfully' };
  }
}
