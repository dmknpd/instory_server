export interface JwtPayload {
  sub: number;
}

export interface JwtTokenPair {
  accessToken: string;
  refreshToken: string;
  refreshExpiresIn: number;
}

export interface RefreshJwtPayload extends JwtPayload {
  jti: string;
}

export interface AccessJwtPayload extends JwtPayload {
  username: string;
}

export interface RefreshTokenData {
  token: string;
  expiresIn: number;
}

export interface AccessTokenData {
  accessToken: string;
}
