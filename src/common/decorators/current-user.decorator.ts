import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { User } from 'src/user/entities/user.entity';
import { AuthRequest } from '../types/auth-request';

export const CurrentUser = createParamDecorator(
  (data: keyof User | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthRequest>();
    if (data) {
      return request.user[data];
    }
    return request.user;
  },
);
