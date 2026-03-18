// decorators/current-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator((data: string, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  const user = request.user;

  console.log('🚀 [CurrentUser] Decorator executed!');
  console.log('🚀 [CurrentUser] request.user:', user);
  console.log('🚀 [CurrentUser] request.cookies:', request.cookies);

  const refreshToken = request.cookies?.refreshToken;
  const currentUser = { ...user, refreshToken };

  console.log('🚀 [CurrentUser] Returning:', currentUser);

  return data ? currentUser?.[data] : currentUser;
});
