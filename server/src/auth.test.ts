import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from './app.js';
import { UserModel } from './models/user.model.js';

const app = createApp();
let mongo: MongoMemoryServer;

function cookieFrom(response: { headers: Record<string, string | string[] | undefined> }): string {
  const header = response.headers['set-cookie'];
  const cookie = (Array.isArray(header) ? header[0] : header)?.split(';')[0];
  if (!cookie) throw new Error('Expected the refresh cookie');
  return cookie;
}

describe('authentication API', () => {
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
  });

  afterEach(async () => {
    await UserModel.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  it('registers without returning password hashes and sets an httpOnly cookie', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Student',
      email: 'student@example.com',
      password: 'valid-pass-123',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user).toEqual({
      id: expect.any(String),
      name: 'Student',
      email: 'student@example.com',
    });
    expect(response.body.data).not.toHaveProperty('passwordHash');
    expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
  });

  it('rejects duplicate email and short passwords with stable errors', async () => {
    const body = { name: 'Student', email: 'dup@example.com', password: 'valid-pass-123' };
    await request(app).post('/api/auth/register').send(body);

    const duplicate = await request(app).post('/api/auth/register').send(body);
    const short = await request(app).post('/api/auth/register').send({ ...body, email: 'new@example.com', password: 'short' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EMAIL_TAKEN');
    expect(short.status).toBe(400);
    expect(short.body.error.details).toContainEqual({ field: 'password', message: 'Password must be 8–72 characters' });
  });

  it('returns the same credentials error for unknown email and wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Student',
      email: 'known@example.com',
      password: 'valid-pass-123',
    });
    const success = await request(app).post('/api/auth/login').send({
      email: 'known@example.com',
      password: 'valid-pass-123',
    });
    const wrongPassword = await request(app).post('/api/auth/login').send({
      email: 'known@example.com',
      password: 'incorrect-pass',
    });
    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'unknown@example.com',
      password: 'incorrect-pass',
    });

    expect(success.status).toBe(200);
    expect(success.body.data.accessToken).toEqual(expect.any(String));
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('authenticates /me, rotates refresh tokens, and rejects reuse', async () => {
    const registration = await request(app).post('/api/auth/register').send({
      name: 'Student',
      email: 'rotate@example.com',
      password: 'valid-pass-123',
    });
    const oldCookie = cookieFrom(registration);
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registration.body.data.accessToken}`);
    const missingToken = await request(app).get('/api/auth/me');
    const rotated = await request(app).post('/api/auth/refresh').set('Cookie', oldCookie);
    const reused = await request(app).post('/api/auth/refresh').set('Cookie', oldCookie);

    expect(me.status).toBe(200);
    expect(missingToken.status).toBe(401);
    expect(rotated.status).toBe(200);
    expect(cookieFrom(rotated)).not.toBe(oldCookie);
    expect(reused.status).toBe(401);
    expect(reused.body.error.code).toBe('INVALID_TOKEN');
  });

  it('clears refresh credentials on logout and limits the eleventh auth request', async () => {
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Student',
      email: 'logout@example.com',
      password: 'valid-pass-123',
    });
    const cookie = cookieFrom(registered);
    const logout = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    const afterLogout = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    const limiterApp = createApp();
    const attempts = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
      attempts.push(
        await request(limiterApp)
          .post('/api/auth/login')
          .send({ email: 'no@example.com', password: 'wrong-password' }),
      );
    }

    expect(logout.status).toBe(200);
    expect(afterLogout.status).toBe(401);
    expect(attempts.slice(0, 10).every((response) => response.status === 401)).toBe(true);
    expect(attempts.at(10)?.status).toBe(429);
  });
});
