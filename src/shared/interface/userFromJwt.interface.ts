export interface UserFromJwt {
  id: string;
  sub?: string;
  email: string;
  refreshToken?: string;
}
