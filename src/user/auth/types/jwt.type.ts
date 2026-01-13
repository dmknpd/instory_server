export interface JwtPayload {
  sub: number;
}

export interface JwtTokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshJwtPayload extends JwtPayload {
  jti: string;
}

export interface AccessJwtPayload extends JwtPayload {
  username: string;
}
