import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { AuthRequest, RequestUser } from '../types/auth-request';

export const CurrentUser = createParamDecorator(
  (data: keyof RequestUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthRequest>();
    if (data) {
      return request.user[data];
    }
    return request.user;
  },
);
