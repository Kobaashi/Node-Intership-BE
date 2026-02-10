import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import JwksRsa from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserService } from 'src/app/user/user.service';
import { Auth0Profile } from 'src/shared/interface/auth0.interface';

@Injectable()
export class Auth0Strategy extends PassportStrategy(Strategy, 'auth0') {
  constructor(private readonly userService: UserService) {
    const jwksUri = process.env.JWKSURI;
    const audience = process.env.AUDIENCE;
    const issuer = process.env.ISSUER!;

    if (!jwksUri) {
      throw new Error('jwksUri is not defined');
    }

    if (!audience) {
      throw new Error('audience is not defined');
    }

    if (!issuer) {
      throw new Error('issuer is not defined');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKeyProvider: JwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri,
      }),
      audience,
      issuer,
      algorithms: ['RS256'],
    });
  }

  async validate(payload: Auth0Profile) {
    let user = await this.userService.getUserByIdOrAuth0Id(payload.sub);
    let created: boolean;
    if (!user) {
      user = await this.userService.createUserFromAuth0(payload);
    }

    return user;
  }
}
