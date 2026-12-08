import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
  syncConsent: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const consentSchema = z.object({
  syncConsent: z.boolean(),
});

export const createProfileSchema = z.object({
  name: z.string().trim().min(1).max(60),
  environment: z.enum(['desk', 'bed', 'wheelchair', 'custom']).default('desk'),
  isDefault: z.boolean().optional().default(false),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  environment: z.enum(['desk', 'bed', 'wheelchair', 'custom']).optional(),
  isDefault: z.boolean().optional(),
});

export const settingsSchema = z.object({
  dwellTimeMs: z.number().int().min(150).max(5000),
  pointerSpeed: z.number().min(0.25).max(4),
  smoothing: z.number().min(0).max(1),
  longBlinkClick: z.boolean(),
  longBlinkMs: z.number().int().min(150).max(3000),
  mouthSpeakEnabled: z.boolean(),
  browDeleteEnabled: z.boolean(),
  edgeScrollEnabled: z.boolean(),
  switchScanEnabled: z.boolean(),
  switchScanIntervalMs: z.number().int().min(300).max(5000),
  dwellRadiusPx: z.number().int().min(10).max(150),
  language: z.enum(['en', 'ta']).default('en'),
});

export const calibrationSchema = z.object({
  matrixA: z.number().finite(),
  matrixB: z.number().finite(),
  matrixTx: z.number().finite(),
  matrixC: z.number().finite(),
  matrixD: z.number().finite(),
  matrixTy: z.number().finite(),
  meanError: z.number().finite().min(0).max(10).nullable().optional().default(null),
});

export const createPhraseBoardSchema = z.object({
  name: z.string().trim().min(1).max(80),
  language: z.enum(['en', 'ta']).default('en'),
  category: z.enum(['needs', 'quick', 'medical', 'custom']).default('custom'),
});

export const createPhraseSchema = z.object({
  boardId: z.string().min(1),
  text: z.string().trim().min(1).max(240),
  language: z.enum(['en', 'ta']).default('en'),
  sortOrder: z.number().int().min(0).optional().default(0),
});

export const syncPushSchema = z.object({
  profiles: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        environment: z.enum(['desk', 'bed', 'wheelchair', 'custom']).default('desk'),
        isDefault: z.boolean().default(false),
        settings: settingsSchema.optional(),
        calibration: calibrationSchema.optional(),
      })
    )
    .max(20)
    .optional(),
  customPhrases: z
    .object({
      en: z.array(z.string().trim().min(1).max(240)).max(200).optional(),
      ta: z.array(z.string().trim().min(1).max(240)).max(200).optional(),
    })
    .optional(),
});
