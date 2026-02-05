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
import { Auth0Profile } from 'src/shared/interface/auth0.interface';

@Injectable()
export class AuthService {
  private static readonly BCRYPT_SALT_ROUNDS = 10;
  private readonly logger = new Logger('Auth');

  constructor(
    @InjectRepository(UserSession)
    private readonly userSessionRepository: Repository<UserSession>,
    private readonly userService: UserService,
  ) {}

  async login(loginDto: LoginDto, @Res() res: express.Response): Promise<LoginResponse> {
    const { email, password } = loginDto;
    const user = await this.userService.getUserByEmail(email);

    if (!user) {
      return {
        accessToken: null,
        refreshToken: null,
        message: 'Invalid email',
      };
    }

    const isPasswordvalid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordvalid) {
      return {
        accessToken: null,
        refreshToken: null,
        message: 'Invalid password',
      };
    }

    const accessToken = jwt.sign({ id: user.id, email: user.email }, process.env.TOKEN_SECRET!, {
      expiresIn: '1h',
    });

    const refreshToken = crypto.randomBytes(64).toString('hex');
    const hashedRefreshToken = await bcrypt.hash(refreshToken, AuthService.BCRYPT_SALT_ROUNDS);

    await this.userSessionRepository.save({
      user: user,
      refreshTokenHash: hashedRefreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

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

    return {
      accessToken: null,
      refreshToken: null,
      message: 'Login successful',
    };
  }

  async refresh(@Req() req: express.Request, @Res({ passthrough: true }) res: express.Response) {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }

    const sessions = await this.userSessionRepository.find({
      where: { revoked: false },
      relations: ['user'],
    });

    let validSession: UserSession | null = null;

    for (const sess of sessions) {
      const match = await bcrypt.compare(refreshToken, sess.refreshTokenHash);

      if (match) {
        validSession = sess;
        break;
      }
    }

    if (!validSession) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (validSession.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    const accessToken = jwt.sign(
      { id: validSession.user.id, email: validSession.user.email },
      process.env.TOKEN_SECRET!,
      { expiresIn: '1h' },
    );

    const newRefreshToken = crypto.randomBytes(64).toString('hex');
    const hashedNewRefreshToken = await bcrypt.hash(
      newRefreshToken,
      AuthService.BCRYPT_SALT_ROUNDS,
    );

    validSession.refreshTokenHash = hashedNewRefreshToken;
    validSession.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.userSessionRepository.save(validSession);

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

  async auth0Login(auth0Token: string, @Res() res: express.Response) {
    try {
      const response = await fetch('https://dev-3878cji44ttobimk.uk.auth0.com/userinfo', {
        headers: { Authorization: `Bearer ${auth0Token}` },
      });

      const profile: Auth0Profile = await response.json();

      const email = profile.email;
      if (!email) throw new Error('Email not found in Auth0 payload');

      let user = await this.userService.getUserByEmail(email);
      let created = false;

      if (!user) {
        this.logger.log('User not found, creating new user...');
        user = await this.userService.createUserFromAuth0(profile);
        created = true;
      }

      if (!process.env.TOKEN_SECRET) throw new Error('TOKEN_SECRET is undefined');

      const accessToken = jwt.sign({ id: user.id, email: user.email }, process.env.TOKEN_SECRET, {
        expiresIn: '1h',
      });

      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 1000,
        sameSite: 'lax',
      });

      return {
        message: 'Auth0 login success',
        user,
        created,
      };
    } catch (err) {
      console.error('AUTH0 LOGIN ERROR:', err);
      throw err;
    }
  }
}
