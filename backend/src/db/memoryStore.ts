import { randomUUID } from 'node:crypto';
import {
  CalibrationInput,
  CalibrationRecord,
  DataStore,
  PhraseBoardRecord,
  PhraseRecord,
  ProfileRecord,
  SettingsInput,
  SettingsRecord,
  UserRecord,
} from './types.js';

function defaultSettings(profileId: string): SettingsRecord {
  return {
    id: randomUUID(),
    profileId,
    dwellTimeMs: 900,
    pointerSpeed: 1.2,
    smoothing: 0.6,
    longBlinkClick: true,
    longBlinkMs: 450,
    mouthSpeakEnabled: true,
    browDeleteEnabled: true,
    edgeScrollEnabled: true,
    switchScanEnabled: false,
    switchScanIntervalMs: 1200,
    dwellRadiusPx: 38,
    language: 'en',
    updatedAt: new Date(),
  };
}

function defaultCalibration(profileId: string): CalibrationRecord {
  return {
    id: randomUUID(),
    profileId,
    matrixA: 1,
    matrixB: 0,
    matrixTx: 0,
    matrixC: 0,
    matrixD: 1,
    matrixTy: 0,
    meanError: null,
    updatedAt: new Date(),
  };
}

export function createMemoryStore(): DataStore {
  const users = new Map<string, UserRecord>();
  const profiles = new Map<string, ProfileRecord>();
  const boards = new Map<string, PhraseBoardRecord>();

  const makeProfile = (
    userId: string,
    name: string,
    environment: string,
    isDefault: boolean
  ): ProfileRecord => {
    const id = randomUUID();
    const now = new Date();
    const profile: ProfileRecord = {
      id,
      userId,
      name,
      environment,
      isDefault,
      createdAt: now,
      updatedAt: now,
      settings: defaultSettings(id),
      calibration: defaultCalibration(id),
    };
    profiles.set(id, profile);
    return profile;
  };

  return {
    async findUserByEmail(email) {
      const target = email.toLowerCase();
      for (const user of users.values()) {
        if (user.email === target) return user;
      }
      return null;
    },

    async findUserById(id) {
      return users.get(id) ?? null;
    },

    async createUser({ email, passwordHash, syncConsent }) {
      const now = new Date();
      const user: UserRecord = {
        id: randomUUID(),
        email: email.toLowerCase(),
        passwordHash,
        syncConsent,
        tokenVersion: 0,
        createdAt: now,
        updatedAt: now,
      };
      users.set(user.id, user);
      makeProfile(user.id, 'Desk', 'desk', true);
      makeProfile(user.id, 'Bed', 'bed', false);
      return user;
    },

    async updateUserConsent(userId, syncConsent) {
      const user = users.get(userId);
      if (!user) return null;
      user.syncConsent = syncConsent;
      user.updatedAt = new Date();
      return user;
    },

    async incrementTokenVersion(userId) {
      const user = users.get(userId);
      if (user) user.tokenVersion += 1;
    },

    async deleteUser(userId) {
      if (!users.has(userId)) return false;
      users.delete(userId);
      for (const [pid, p] of profiles.entries()) {
        if (p.userId === userId) profiles.delete(pid);
      }
      for (const [bid, b] of boards.entries()) {
        if (b.userId === userId) boards.delete(bid);
      }
      return true;
    },

    async listProfiles(userId) {
      return Array.from(profiles.values()).filter((p) => p.userId === userId);
    },

    async findProfile(userId, profileId) {
      const p = profiles.get(profileId);
      return p && p.userId === userId ? p : null;
    },

    async createProfile(userId, data) {
      if (data.isDefault) {
        for (const p of profiles.values()) {
          if (p.userId === userId) p.isDefault = false;
        }
      }
      return makeProfile(userId, data.name, data.environment, Boolean(data.isDefault));
    },

    async updateProfile(userId, profileId, data) {
      const p = profiles.get(profileId);
      if (!p || p.userId !== userId) return null;
      if (data.isDefault) {
        for (const other of profiles.values()) {
          if (other.userId === userId) other.isDefault = false;
        }
      }
      if (data.name !== undefined) p.name = data.name;
      if (data.environment !== undefined) p.environment = data.environment;
      if (data.isDefault !== undefined) p.isDefault = data.isDefault;
      p.updatedAt = new Date();
      return p;
    },

    async deleteProfile(userId, profileId) {
      const p = profiles.get(profileId);
      if (!p || p.userId !== userId) return false;
      profiles.delete(profileId);
      return true;
    },

    async upsertSettings(userId, profileId, data: SettingsInput) {
      const p = profiles.get(profileId);
      if (!p || p.userId !== userId) return null;
      const updated: SettingsRecord = {
        id: p.settings?.id ?? randomUUID(),
        profileId,
        ...data,
        updatedAt: new Date(),
      };
      p.settings = updated;
      return updated;
    },

    async upsertCalibration(userId, profileId, data: CalibrationInput) {
      const p = profiles.get(profileId);
      if (!p || p.userId !== userId) return null;
      const updated: CalibrationRecord = {
        id: p.calibration?.id ?? randomUUID(),
        profileId,
        ...data,
        updatedAt: new Date(),
      };
      p.calibration = updated;
      return updated;
    },

    async listPhraseBoards(userId) {
      return Array.from(boards.values()).filter((b) => b.userId === userId);
    },

    async createPhraseBoard(userId, data) {
      const now = new Date();
      const board: PhraseBoardRecord = {
        id: randomUUID(),
        userId,
        name: data.name,
        language: data.language,
        category: data.category,
        createdAt: now,
        updatedAt: now,
        phrases: [],
      };
      boards.set(board.id, board);
      return board;
    },

    async addPhrase(userId, boardId, data) {
      const board = boards.get(boardId);
      if (!board || board.userId !== userId) return null;
      const phrase: PhraseRecord = {
        id: randomUUID(),
        boardId,
        text: data.text,
        language: data.language,
        sortOrder: data.sortOrder ?? 0,
        createdAt: new Date(),
      };
      board.phrases.push(phrase);
      return phrase;
    },

    async deletePhrase(userId, phraseId) {
      for (const board of boards.values()) {
        if (board.userId !== userId) continue;
        const idx = board.phrases.findIndex((ph) => ph.id === phraseId);
        if (idx >= 0) {
          board.phrases.splice(idx, 1);
          return true;
        }
      }
      return false;
    },
  };
}
