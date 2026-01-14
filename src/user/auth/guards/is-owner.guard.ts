import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthRequest } from 'src/common/types/auth-request';

@Injectable()
export class IsOwnerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const currentUserId = request.user.id;
    const userIdFromParams = +request.params.id;

    if (!currentUserId || !userIdFromParams) return false;

    return currentUserId === userIdFromParams;
  }
}
