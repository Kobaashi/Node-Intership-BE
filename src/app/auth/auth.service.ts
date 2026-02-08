import { Injectable, Logger, Req, Res, UnauthorizedException } from '@nestjs/common';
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
    @Res() res?: express.Response,
    user?: Auth0Profile,
  ): Promise<LoginResponse> {
    this.logger.log('Login DTO:', loginDto);
    this.logger.log('Auth0 user:', user);

    let dbUser;

    // --- 1. Локальний логін ---
    if (loginDto?.email) {
      dbUser = await this.userService.getUserByEmail(loginDto.email);

      if (!dbUser) {
        throw new UnauthorizedException('Invalid credentials');
      }

      if (!loginDto.password) {
        throw new UnauthorizedException('Password is required');
      }

      const isPasswordValid = await bcrypt.compare(loginDto.password, dbUser.passwordHash);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }
    }

    // --- 2. Auth0 логін ---
    if (!dbUser && user?.email) {
      dbUser = await this.userService.getUserByEmail(user.email);
      if (!dbUser) {
        dbUser = await this.userService.createUserFromAuth0(user);
      }
    }

    // --- 3. Якщо користувача досі немає ---
    if (!dbUser) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // --- 4. Створення токенів ---
    const accessToken = jwt.sign(
      { id: dbUser.id, email: dbUser.email },
      process.env.TOKEN_SECRET!,
      { expiresIn: '1h' },
    );

    const refreshToken = crypto.randomBytes(64).toString('hex');
    const hashedRefreshToken = await bcrypt.hash(refreshToken, AuthService.BCRYPT_SALT_ROUNDS);

    await this.userSessionRepository.save({
      user: dbUser,
      refreshTokenHash: hashedRefreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    if (res) {
      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 1000,
        sameSite: 'lax',
      });

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        sameSite: 'lax',
      });
    }

    return {
      email: dbUser.email,
      message: 'Login successful',
    };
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

  async getUserByJwt(accessToken: string) {
    if (!accessToken) {
      this.logger.error('AccessToken dont provided');
      throw new UnauthorizedException('No token provided');
    }

    try {
      const payload = jwt.verify(accessToken, process.env.TOKEN_SECRET!) as any;

      const user = await this.userService.getUserByEmail(payload.email);

      if (!user) {
        throw new UnauthorizedException(`User with which email: ${payload.email}was not found`);
      }

      return {
        id: payload.id,
        email: payload.email,
        currentUser: user,
      };
    } catch (error) {
      this.logger.error('AccessToken expired or invalid');
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
