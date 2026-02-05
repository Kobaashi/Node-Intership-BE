import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import JwksRsa from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserService } from 'src/app/user/user.service';

@Injectable()
export class Auth0Strategy extends PassportStrategy(Strategy, 'auth0') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKeyProvider: JwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: `https://dev-3878cji44ttobimk.uk.auth0.com/.well-known/jwks.json`,
      }),
      audience: 'https://internship-api',
      issuer: `https://dev-3878cji44ttobimk.uk.auth0.com/`,
      algorithms: ['RS256'],
    });
  }

  async validate(payload: any) {
    console.log('AUTH0 PAYLOAD:', payload);
    const namespace = 'https://internship-api.com/';
    return {
      auth0Id: payload.sub,
      email: payload[`${namespace}email`],
      emailVerified: payload.email_verified,
    };
  }
}
