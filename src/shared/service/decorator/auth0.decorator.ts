import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Auth0Profile } from 'src/shared/interface/auth0.interface';

export const Auth0User = createParamDecorator((_: Auth0Profile, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  return request.user ?? null;
});
