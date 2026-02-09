import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { LoginDto } from 'src/shared/dto/auth/login.dto';
import { LoginResponse } from 'src/shared/dto/auth/login_response.dto';
import { UserService } from '../user/user.service';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { UserSession } from 'src/db/entity/userSession.entity';
import { Repository } from 'typeorm';
import * as express from 'express';
import type { Auth0Profile } from 'src/shared/interface/auth0.interface';
import { UserDecorator } from 'src/shared/service/decorator/user.decorator';
import { Cookies } from 'src/shared/service/decorator/cookies.decorator';
import { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { first } from 'rxjs';
import { User } from 'src/db/entity/user.entity';

@Injectable()
export class AuthService {
  private static readonly BCRYPT_SALT_ROUNDS = 10;
  private readonly logger = new Logger('Auth');

  constructor(
    @InjectRepository(UserSession)
    private readonly userSessionRepository: Repository<UserSession>,
    private readonly userService: UserService,
  ) {}

  async login(
    loginDto?: LoginDto,
    res?: express.Response,
    auth0User?: Auth0Profile,
  ): Promise<LoginResponse> {
    let user: User | null = null;

    if (loginDto?.email) {
      user = await this.userService.getUserByEmail(loginDto.email);
      if (!user || !(await bcrypt.compare(loginDto.password, user.passwordHash))) {
        throw new UnauthorizedException('Invalid credentials');
      }
    }

    if (!user && auth0User?.email) {
      user = await this.userService.getUserByEmail(auth0User.email);
      if (!user) user = await this.userService.createUserFromAuth0(auth0User);
    }

    if (!user) throw new UnauthorizedException('Invalid credentials');

    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user);

    if (res) this.setTokensCookies(res, accessToken, refreshToken);

    return {
      email: user.email,
      message: 'Login successful',
    };
  }

  private generateAccessToken(user: User): string {
    return jwt.sign({ id: user.id, email: user.email }, process.env.TOKEN_SECRET!, {
      expiresIn: '1h',
    });
  }

  private async generateRefreshToken(user: User): Promise<string> {
    const token = crypto.randomBytes(64).toString('hex');
    const hash = await bcrypt.hash(token, AuthService.BCRYPT_SALT_ROUNDS);

    await this.userSessionRepository.save({
      user,
      refreshTokenHash: hash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return token;
  }

  private setTokensCookies(res: express.Response, accessToken: string, refreshToken: string) {
    const isProd = process.env.NODE_ENV === 'production';

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: isProd,
      maxAge: 60 * 60 * 1000,
      sameSite: 'lax',
    });
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProd,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });
  }

  async refresh(@Req() req: express.Request, @Res({ passthrough: true }) res: express.Response) {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }

    const payload = jwt.verify(refreshToken, process.env.TOKEN_SECRET!) as any;

    const user = await this.userService.getUserByEmail(payload['email']);

    if (!user) {
      throw new UnauthorizedException('User was not found');
    }

    if (!payload) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (payload.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    const accessToken = jwt.sign(
      { id: payload.user.id, email: payload.user.email },
      process.env.TOKEN_SECRET!,
      { expiresIn: '1h' },
    );

    const newRefreshToken = crypto.randomBytes(64).toString('hex');
    const hashedNewRefreshToken = await bcrypt.hash(
      newRefreshToken,
      AuthService.BCRYPT_SALT_ROUNDS,
    );

    payload.refreshTokenHash = hashedNewRefreshToken;
    payload.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.userSessionRepository.save(payload);

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      maxAge: 60 * 60 * 1000,
    });

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      message: 'Token refreshed successfully',
    };
  }

  async getMe(payload: UserFromJwt) {
    if (!payload.email) {
      throw new BadRequestException('Email not provided in JWT');
    }

    const user = await this.userService.getUserByEmail(payload.email);

    if (!user) {
      throw new NotFoundException(`User with email ${payload.email} not found`);
    }

    return {
      firstName: user.firstName,
      secondName: user.secondName,
      email: user.email,
    };
  }
}
