import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class Jwt_Auth0Guard extends AuthGuard(['jwt', 'auth0']) {
  constructor() {
    super({ session: false });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const result = await super.canActivate(context);
    const request = context.switchToHttp().getRequest();

    return result as boolean;
  }

  async logIn(request: any): Promise<void> {
    return Promise.resolve();
  }

  handleRequest(err: any, user: any, info: any): any {
    if (err || !user) {
      throw err || new UnauthorizedException('Invalid token');
    }
    return user;
  }
}
