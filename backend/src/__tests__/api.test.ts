import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createMemoryStore } from '../db/memoryStore.js';

describe('Glide Backend API', () => {
  const setup = () => createApp(createMemoryStore());

  it('serves health check and rejects camera/landmark payloads at boundary', async () => {
    const app = setup();
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const badPayload = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'privacy@example.com',
        password: 'password123',
        faceLandmarks: [{ x: 0.5, y: 0.5 }],
      });
    expect(badPayload.status).toBe(400);
    expect(badPayload.body.error).toMatch(/Privacy violation/i);
  });

  it('registers, logs in, rotates refresh cookie, and enforces explicit consent', async () => {
    const app = setup();
    const agent = request.agent(app);

    const reg = await agent.post('/api/auth/register').send({
      email: 'user@glide.org',
      password: 'strongpassword123',
      syncConsent: false,
    });
    expect(reg.status).toBe(201);
    expect(reg.body.accessToken).toBeTruthy();
    expect(reg.headers['set-cookie']?.[0]).toMatch(/glide_refresh_token=.*HttpOnly/i);

    const token = reg.body.accessToken as string;

    // Default Desk and Bed profiles are provisioned
    const profilesRes = await agent
      .get('/api/profiles')
      .set('Authorization', `Bearer ${token}`);
    expect(profilesRes.status).toBe(200);
    expect(profilesRes.body.profiles).toHaveLength(2);
    expect(profilesRes.body.profiles.map((p: { name: string }) => p.name)).toEqual([
      'Desk',
      'Bed',
    ]);

    // Sync & writes blocked until explicit consent is granted
    const blockedSync = await agent
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${token}`)
      .send({ customPhrases: { en: ['Need water'] } });
    expect(blockedSync.status).toBe(403);

    // Grant explicit consent
    const consentRes = await agent
      .patch('/api/auth/consent')
      .set('Authorization', `Bearer ${token}`)
      .send({ syncConsent: true });
    expect(consentRes.status).toBe(200);
    expect(consentRes.body.user.syncConsent).toBe(true);

    // Refresh token rotation using httpOnly cookie
    const refreshRes = await agent.post('/api/auth/refresh');
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTruthy();
  });

  it('handles profiles, settings, calibration, Tamil phrases, sync, export, and deletion', async () => {
    const app = setup();
    const reg = await request(app).post('/api/auth/register').send({
      email: 'jerin@glide.org',
      password: 'securepassword123',
      syncConsent: true,
    });
    const token = reg.body.accessToken as string;

    // Create custom profile
    const createdProf = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Wheelchair', environment: 'wheelchair', isDefault: true });
    expect(createdProf.status).toBe(201);
    const profileId = createdProf.body.profile.id as string;

    // Update settings & calibration
    const settingsRes = await request(app)
      .put(`/api/profiles/${profileId}/settings`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        dwellTimeMs: 750,
        pointerSpeed: 1.5,
        smoothing: 0.7,
        longBlinkClick: true,
        longBlinkMs: 400,
        mouthSpeakEnabled: true,
        browDeleteEnabled: true,
        edgeScrollEnabled: true,
        switchScanEnabled: false,
        switchScanIntervalMs: 1200,
        dwellRadiusPx: 36,
        language: 'ta',
      });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.settings.language).toBe('ta');

    const calRes = await request(app)
      .put(`/api/profiles/${profileId}/calibration`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        matrixA: 1.1,
        matrixB: 0.02,
        matrixTx: -0.03,
        matrixC: -0.01,
        matrixD: 1.15,
        matrixTy: -0.02,
        meanError: 0.014,
      });
    expect(calRes.status).toBe(200);
    expect(calRes.body.calibration.matrixA).toBeCloseTo(1.1, 4);

    // Sync custom phrases (EN + TA)
    const syncPush = await request(app)
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customPhrases: {
          en: ['Call sister'],
          ta: ['தண்ணீர் வேண்டும்'],
        },
      });
    expect(syncPush.status).toBe(200);
    expect(syncPush.body.phraseBoards.length).toBeGreaterThanOrEqual(2);

    // Export account JSON
    const exported = await request(app)
      .get('/api/account/export')
      .set('Authorization', `Bearer ${token}`);
    expect(exported.status).toBe(200);
    expect(exported.body.user.email).toBe('jerin@glide.org');
    expect(exported.body.profiles).toHaveLength(3);

    // Delete account
    const delRes = await request(app)
      .delete('/api/account')
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(204);

    // Token no longer valid
    const afterDelete = await request(app)
      .get('/api/profiles')
      .set('Authorization', `Bearer ${token}`);
    expect(afterDelete.status).toBe(401);
  });
});
