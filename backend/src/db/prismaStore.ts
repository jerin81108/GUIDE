import { PrismaClient } from '@prisma/client';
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

export const prisma = new PrismaClient();

export function createPrismaStore(client: PrismaClient = prisma): DataStore {
  return {
    async findUserByEmail(email) {
      return client.user.findUnique({ where: { email: email.toLowerCase() } });
    },

    async findUserById(id) {
      return client.user.findUnique({ where: { id } });
    },

    async createUser({ email, passwordHash, syncConsent }): Promise<UserRecord> {
      return client.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash,
          syncConsent,
          profiles: {
            create: [
              {
                name: 'Desk',
                environment: 'desk',
                isDefault: true,
                settings: { create: {} },
                calibration: { create: {} },
              },
              {
                name: 'Bed',
                environment: 'bed',
                isDefault: false,
                settings: { create: {} },
                calibration: { create: {} },
              },
            ],
          },
        },
      });
    },

    async updateUserConsent(userId, syncConsent) {
      return client.user
        .update({
          where: { id: userId },
          data: { syncConsent },
        })
        .catch(() => null);
    },

    async incrementTokenVersion(userId) {
      await client.user
        .update({
          where: { id: userId },
          data: { tokenVersion: { increment: 1 } },
        })
        .catch(() => undefined);
    },

    async deleteUser(userId) {
      try {
        await client.user.delete({ where: { id: userId } });
        return true;
      } catch {
        return false;
      }
    },

    async listProfiles(userId): Promise<ProfileRecord[]> {
      return client.profile.findMany({
        where: { userId },
        include: { settings: true, calibration: true },
        orderBy: { createdAt: 'asc' },
      });
    },

    async findProfile(userId, profileId): Promise<ProfileRecord | null> {
      return client.profile.findFirst({
        where: { id: profileId, userId },
        include: { settings: true, calibration: true },
      });
    },

    async createProfile(userId, data): Promise<ProfileRecord> {
      if (data.isDefault) {
        await client.profile.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }
      return client.profile.create({
        data: {
          userId,
          name: data.name,
          environment: data.environment,
          isDefault: Boolean(data.isDefault),
          settings: { create: {} },
          calibration: { create: {} },
        },
        include: { settings: true, calibration: true },
      });
    },

    async updateProfile(userId, profileId, data): Promise<ProfileRecord | null> {
      const existing = await client.profile.findFirst({
        where: { id: profileId, userId },
      });
      if (!existing) return null;

      if (data.isDefault) {
        await client.profile.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      return client.profile.update({
        where: { id: profileId },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.environment !== undefined ? { environment: data.environment } : {}),
          ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
        },
        include: { settings: true, calibration: true },
      });
    },

    async deleteProfile(userId, profileId): Promise<boolean> {
      const res = await client.profile.deleteMany({
        where: { id: profileId, userId },
      });
      return res.count > 0;
    },

    async upsertSettings(
      userId,
      profileId,
      data: SettingsInput
    ): Promise<SettingsRecord | null> {
      const existing = await client.profile.findFirst({
        where: { id: profileId, userId },
      });
      if (!existing) return null;

      return client.settings.upsert({
        where: { profileId },
        update: data,
        create: { profileId, ...data },
      });
    },

    async upsertCalibration(
      userId,
      profileId,
      data: CalibrationInput
    ): Promise<CalibrationRecord | null> {
      const existing = await client.profile.findFirst({
        where: { id: profileId, userId },
      });
      if (!existing) return null;

      return client.calibration.upsert({
        where: { profileId },
        update: data,
        create: { profileId, ...data },
      });
    },

    async listPhraseBoards(userId): Promise<PhraseBoardRecord[]> {
      return client.phraseBoard.findMany({
        where: { userId },
        include: { phrases: { orderBy: { sortOrder: 'asc' } } },
        orderBy: { createdAt: 'asc' },
      });
    },

    async createPhraseBoard(userId, data): Promise<PhraseBoardRecord> {
      return client.phraseBoard.create({
        data: {
          userId,
          name: data.name,
          language: data.language,
          category: data.category,
        },
        include: { phrases: true },
      });
    },

    async addPhrase(userId, boardId, data): Promise<PhraseRecord | null> {
      const board = await client.phraseBoard.findFirst({
        where: { id: boardId, userId },
      });
      if (!board) return null;

      return client.phrase.create({
        data: {
          boardId,
          text: data.text,
          language: data.language,
          sortOrder: data.sortOrder ?? 0,
        },
      });
    },

    async deletePhrase(userId, phraseId): Promise<boolean> {
      const phrase = await client.phrase.findFirst({
        where: { id: phraseId, board: { userId } },
      });
      if (!phrase) return false;
      await client.phrase.delete({ where: { id: phraseId } });
      return true;
    },
  };
}
