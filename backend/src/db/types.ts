export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  syncConsent: boolean;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SettingsRecord {
  id: string;
  profileId: string;
  dwellTimeMs: number;
  pointerSpeed: number;
  smoothing: number;
  longBlinkClick: boolean;
  longBlinkMs: number;
  mouthSpeakEnabled: boolean;
  browDeleteEnabled: boolean;
  edgeScrollEnabled: boolean;
  switchScanEnabled: boolean;
  switchScanIntervalMs: number;
  dwellRadiusPx: number;
  language: string;
  updatedAt: Date;
}

export interface CalibrationRecord {
  id: string;
  profileId: string;
  matrixA: number;
  matrixB: number;
  matrixTx: number;
  matrixC: number;
  matrixD: number;
  matrixTy: number;
  meanError: number | null;
  updatedAt: Date;
}

export interface ProfileRecord {
  id: string;
  userId: string;
  name: string;
  environment: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
  settings: SettingsRecord | null;
  calibration: CalibrationRecord | null;
}

export interface PhraseRecord {
  id: string;
  boardId: string;
  text: string;
  language: string;
  sortOrder: number;
  createdAt: Date;
}

export interface PhraseBoardRecord {
  id: string;
  userId: string;
  name: string;
  language: string;
  category: string;
  createdAt: Date;
  updatedAt: Date;
  phrases: PhraseRecord[];
}

export type SettingsInput = Omit<SettingsRecord, 'id' | 'profileId' | 'updatedAt'>;
export type CalibrationInput = Omit<CalibrationRecord, 'id' | 'profileId' | 'updatedAt'>;

export interface DataStore {
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createUser(data: {
    email: string;
    passwordHash: string;
    syncConsent: boolean;
  }): Promise<UserRecord>;
  updateUserConsent(userId: string, syncConsent: boolean): Promise<UserRecord | null>;
  incrementTokenVersion(userId: string): Promise<void>;
  deleteUser(userId: string): Promise<boolean>;

  listProfiles(userId: string): Promise<ProfileRecord[]>;
  findProfile(userId: string, profileId: string): Promise<ProfileRecord | null>;
  createProfile(
    userId: string,
    data: { name: string; environment: string; isDefault?: boolean }
  ): Promise<ProfileRecord>;
  updateProfile(
    userId: string,
    profileId: string,
    data: { name?: string; environment?: string; isDefault?: boolean }
  ): Promise<ProfileRecord | null>;
  deleteProfile(userId: string, profileId: string): Promise<boolean>;

  upsertSettings(
    userId: string,
    profileId: string,
    data: SettingsInput
  ): Promise<SettingsRecord | null>;
  upsertCalibration(
    userId: string,
    profileId: string,
    data: CalibrationInput
  ): Promise<CalibrationRecord | null>;

  listPhraseBoards(userId: string): Promise<PhraseBoardRecord[]>;
  createPhraseBoard(
    userId: string,
    data: { name: string; language: string; category: string }
  ): Promise<PhraseBoardRecord>;
  addPhrase(
    userId: string,
    boardId: string,
    data: { text: string; language: string; sortOrder?: number }
  ): Promise<PhraseRecord | null>;
  deletePhrase(userId: string, phraseId: string): Promise<boolean>;
}
