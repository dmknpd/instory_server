import { Request } from 'express';

export interface AuthRequest extends Request {
  user: RequestUser;
}

export interface RequestUser {
  id: number;
}
