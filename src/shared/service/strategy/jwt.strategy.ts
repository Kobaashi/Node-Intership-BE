import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { parse } from 'cookie';
import { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { UserService } from 'src/app/user/user.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly userService: UserService) {
    const secret = process.env.TOKEN_SECRET;
    if (!secret) throw new Error('TOKEN_SECRET is not set');

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req) => {
          if (!req?.headers?.cookie) return null;
          const cookies = parse(req.headers.cookie);
          return cookies.accessToken || null;
        },
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: UserFromJwt) {
    console.log('🔐 [JwtStrategy] validate() called with payload:', {
      email: payload?.email,
      sub: payload?.sub,
      id: payload?.id,
    });

    const userId = payload.id || payload.sub;
    if (!userId) {
      throw new UnauthorizedException('Invalid JWT payload: missing id/sub');
    }

    const user = await this.userService.getUserByIdOrAuth0Id(userId);

    console.log('🔐 [JwtStrategy] User found:', user ? `id=${user.id}` : 'NOT FOUND');

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      auth0Id: user.auth0Id,
      firstName: user.firstName,
      secondName: user.secondName,
    };
  }
}
