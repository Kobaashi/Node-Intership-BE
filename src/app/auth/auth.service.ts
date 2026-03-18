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

    if (!user && loginDto?.auth0Token) {
      const payload = await this.verifyAuth0Token(loginDto.auth0Token);

      user = await this.userService.getUserByIdOrAuth0Id(payload.sub);

      if (!user) {
        user = await this.userService.createUserFromAuth0(payload);
      }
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

  private async verifyAuth0Token(token: string): Promise<Auth0Profile> {
    const res = await fetch(`https://${process.env.AUTH0_DOMAIN}/userinfo`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      throw new UnauthorizedException('Invalid Auth0 token');
    }

    return res.json();
  }

  private generateAccessToken(user: User): string {
    return jwt.sign({ id: user.id, email: user.email }, process.env.TOKEN_SECRET!, {
      expiresIn: '1h',
    });
  }

  private async generateRefreshToken(user: User): Promise<string> {
    const refreshtoken = crypto.randomBytes(64).toString('hex');
    const refreshTokenHash = await bcrypt.hash(refreshtoken, AuthService.BCRYPT_SALT_ROUNDS);

    await this.userSessionRepository.update({ userId: user.id, revoked: false }, { revoked: true });

    const session = this.userSessionRepository.create({
      userId: user.id,
      refreshTokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      auth0Id: user.auth0Id ?? undefined,
      revoked: false,
    });

    await this.userSessionRepository.save(session);

    return refreshtoken;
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

    const sessions = await this.userSessionRepository.find({
      where: { revoked: false },
      order: { createdAt: 'DESC' },
    });

    let matchingSession: UserSession | undefined;
    let user: User | null = null;

    for (const session of sessions) {
      const matches = await bcrypt.compare(refreshToken, session.refreshTokenHash);
      if (matches) {
        matchingSession = session;

        user = await this.userService.getUserByIdOrAuth0Id(session.userId);
        break;
      }
    }

    if (!matchingSession || !user) {
      await this.logout(res);
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (matchingSession.expiresAt < new Date()) {
      await this.logout(res);
      matchingSession.revoked = true;
      await this.userSessionRepository.save(matchingSession);
      throw new UnauthorizedException('Refresh token expired');
    }

    const accessToken = this.generateAccessToken(user);
    const newRefreshToken = crypto.randomBytes(64).toString('hex');
    const hashedNewRefreshToken = await bcrypt.hash(
      newRefreshToken,
      AuthService.BCRYPT_SALT_ROUNDS,
    );

    matchingSession.revoked = true;
    await this.userSessionRepository.save(matchingSession);

    const newSession = this.userSessionRepository.create({
      userId: user.id,
      refreshTokenHash: hashedNewRefreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      auth0Id: user.auth0Id ?? undefined,
      revoked: false,
    });
    await this.userSessionRepository.save(newSession);

    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: isProd,
      maxAge: 60 * 60 * 1000,
      sameSite: 'lax',
    });
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: isProd,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });

    return { message: 'Token refreshed successfully' };
  }

  async revokeRefreshToken(userId: string, refreshToken?: string) {
    if (!refreshToken || refreshToken.trim() === '') {
      throw new BadRequestException('No refresh token provided');
    }

    const session = await this.userSessionRepository.findOne({
      where: { userId, revoked: false },
      order: { createdAt: 'DESC' },
    });

    if (!session) {
      this.logger.warn(`No active refresh token found for user ${userId}`);
      throw new NotFoundException(`No active refresh token found for user ${userId}`);
    }

    const match = await bcrypt.compare(refreshToken, session.refreshTokenHash);
    if (!match) {
      this.logger.warn(`Refresh token does not match for user ${userId}`);
      throw new UnauthorizedException(`Invalid refresh token`);
    }

    session.revoked = true;
    await this.userSessionRepository.save(session);
    this.logger.log(`Successfully revoked refresh token for user ${userId}`);
  }

  async logout(@Res({ passthrough: true }) res: express.Response) {
    res.cookie('accessToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      expires: new Date(0),
    });

    res.cookie('refreshToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      expires: new Date(0),
    });

    return { message: 'Logged out successfully' };
  }
}
