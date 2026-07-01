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
