import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const Pagination = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();

  const page = Number(request.query.page) || 1;
  const limit = Number(request.query.limit) || 5;

  return { page, limit };
});
