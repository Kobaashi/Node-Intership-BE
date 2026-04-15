import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { parse } from 'cookie';
import { UserService } from 'src/app/user/user.service';
import { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly userService: UserService) {
    const secret = process.env.TOKEN_SECRET;
    if (!secret) throw new Error('TOKEN_SECRET is not set');

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req) => {
          console.log('REQ HEADERS:', req?.headers);
          if (!req?.headers?.cookie) return null;
          const cookies = parse(req.headers.cookie);
          console.log('COOKIE TOKEN:', cookies.accessToken);
          return cookies.accessToken || null;
        },
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: UserFromJwt) {
    console.log('JWT PAYLOAD:', payload);
    const userId = payload.id ?? payload.sub;
    if (!userId) {
      throw new UnauthorizedException('Invalid JWT payload: missing id/sub');
    }

    const user = await this.userService.getUserByIdOrAuth0Id(userId);
    console.log('FOUND USER:', user);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Повертаємо чистий user без password
    return {
      id: user.id,
      email: user.email,
      auth0Id: user.auth0Id,
      firstName: user.firstName,
      secondName: user.secondName,
    };
  }
}
