import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from 'src/shared/dto/auth/login.dto';
import * as express from 'express';
import { LoginResponse } from 'src/shared/dto/auth/login_response.dto';
import { Auth0Guard } from 'src/shared/service/guard/auth/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Put('login')
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: express.Response,
  ): Promise<LoginResponse> {
    return this.authService.login(loginDto, res);
  }

  @Post('refresh-token')
  async refresh(@Req() req: express.Request, @Res({ passthrough: true }) res: express.Response) {
    return this.authService.refresh(req, res);
  }

  @UseGuards(Auth0Guard)
  @Get('auth0')
  async auth0Login(@Req() req, @Res({ passthrough: true }) res: express.Response) {
    const token = req.headers?.authorization?.split(' ')[1] || 'mock-token';
    const result = await this.authService.auth0Login(token, res);

    return {
      message: result.message,
      user: result.user,
      created: result.created,
    };
  }

  @Get('auth0/test')
  async testLogin(@Res({ passthrough: true }) res: express.Response) {
    return { message: 'ok' };
  }
}
