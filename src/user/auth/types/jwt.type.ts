export interface JwtPayload {
  sub: number;
  username: string;
}

export interface JwtTokenPair {
  accessToken: string;
  refreshToken: string;
}
