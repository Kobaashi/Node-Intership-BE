import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtGuard extends AuthGuard('jwt') {
  async canActivate(context: ExecutionContext) {
    console.log('JwtGuard triggered');
    const result = (await super.canActivate(context)) as boolean;

    const request = context.switchToHttp().getRequest();
    console.log('Request user after JWT validation:', request.user); // should log user

    return result;
  }
}
