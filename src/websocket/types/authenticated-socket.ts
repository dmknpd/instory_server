import { Socket } from 'socket.io';
import { RequestUser } from 'src/common/types/auth-request';

interface AuthPayload {
  token?: string;
}

export interface MySocket extends Socket {
  handshake: Socket['handshake'] & {
    auth: AuthPayload;
  };
  data: {
    user?: RequestUser;
  };
}

export interface AuthenticatedSocket extends MySocket {
  data: { user: RequestUser };
}

export function isAuthenticated(
  client: MySocket,
): client is AuthenticatedSocket {
  return client.data.user !== undefined;
}
