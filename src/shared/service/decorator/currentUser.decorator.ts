import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator((data: string, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  const user = request.user;

  const refreshToken = request.cookies?.refreshToken;
  const currentUser = { ...user, refreshToken };

  return data ? currentUser?.[data] : currentUser;
});
