import { Injectable, NotFoundException } from '@nestjs/common';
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
          if (!req || !req.headers || !req.headers.cookie) return null;
          const cookies = parse(req.headers.cookie);
          return cookies.accessToken || null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: UserFromJwt) {
    const user = this.userService.getUserByEmail(payload.email);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
