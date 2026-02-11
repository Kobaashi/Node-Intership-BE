import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalAuth0Guard extends AuthGuard(['auth0', 'jwt']) {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const hasAuthHeader = !!request.headers.authorization || !!request.cookies?.accessToken;
    if (!hasAuthHeader) return true;
    return super.canActivate(context);
  }
}
