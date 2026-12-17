export type UserProfile = {
  id: string;
  email: string;
  displayName: string;
  timezone: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserProfile;
};
