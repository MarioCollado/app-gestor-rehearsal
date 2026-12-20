export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type UserProfile = {
  id: string;
  email: string;
  displayName: string;
  timezone: string;
  birthDate: string | null;
  age: number | null;
  gender: Gender | null;
  /** null si no hay foto. Se usa también como versión para evitar caché obsoleta. */
  avatarUpdatedAt: string | null;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserProfile;
};
