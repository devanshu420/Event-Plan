import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { connectDB, disconnectDB } from '../src/config/db.js';
import { getEmailConfig, resetMailTransporter } from '../src/config/email.js';
import { sendTemplatedEmail } from '../src/services/emailService.js';
import { sanitizeLogMeta } from '../src/utils/logger.js';
import { AUTH_COOKIE_NAME } from '../src/utils/generateToken.js';
import { createApiApp } from '../src/app.js';
import User from '../src/models/User.js';

let mongod;
let app;
const savedEnv = {};

test.before(async () => {
  for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS']) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'hardening_test_secret_1234567890';

  mongod = await MongoMemoryServer.create({
    binary: { systemBinary: '/opt/mongodb/bin/mongod' },
  });
  await connectDB(mongod.getUri());
  app = createApiApp();
});

test.after(async () => {
  resetMailTransporter('hardening_test_done');
  for (const [key, val] of Object.entries(savedEnv)) {
    if (val !== undefined) process.env[key] = val;
    else delete process.env[key];
  }
  await disconnectDB();
  if (mongod) await mongod.stop();
});

test('1. Health endpoints, correlation ID, and standardized 404/400 error responses', async () => {
  const live = await request(app).get('/api/health/live').expect(200);
  assert.equal(live.body.success, true);
  assert.equal(live.body.status, 'alive');
  assert.ok(live.headers['x-request-id']);

  const ready = await request(app).get('/api/health/ready').expect(200);
  assert.equal(ready.body.success, true);
  assert.equal(ready.body.database, 'mongodb_connected');

  const notFound = await request(app)
    .get('/api/non-existent-endpoint')
    .set('X-Request-Id', 'req-test-404')
    .expect(404);
  assert.equal(notFound.body.success, false);
  assert.equal(notFound.body.error.code, 'ROUTE_NOT_FOUND');
  assert.equal(notFound.body.requestId, 'req-test-404');

  const badJson = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"invalid": json')
    .expect(400);
  assert.equal(badJson.body.success, false);
  assert.equal(badJson.body.error.code, 'INVALID_JSON');
});

test('2. Auth & authorization edge cases: duplicate user, bad login, invalid/expired JWT, role check', async () => {
  await User.create({
    name: 'Hardening User',
    email: 'hardening@utsava.test',
    phone: '+919988776655',
    password: 'StrongPassword1',
    role: 'CUSTOMER',
    isEmailVerified: true,
    accountStatus: 'ACTIVE',
  });

  // Duplicate registration returns 409
  const dup = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Hardening User 2',
      email: 'hardening@utsava.test',
      phone: '+919988776655',
      password: 'StrongPassword1',
      confirmPassword: 'StrongPassword1',
      acceptTerms: true,
    })
    .expect(409);
  assert.equal(dup.body.success, false);

  // Invalid password returns 401
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'hardening@utsava.test', password: 'WrongPassword1' })
    .expect(401);

  // Missing auth cookie returns 401
  await request(app).get('/api/events').expect(401);

  // Tampered JWT returns 401
  await request(app)
    .get('/api/events')
    .set('Cookie', [`${AUTH_COOKIE_NAME}=tampered.jwt.token`])
    .expect(401);

  // Expired JWT returns 401
  const expiredToken = jwt.sign(
    { sub: '000000000000000000000001', role: 'CUSTOMER', tv: 0 },
    process.env.JWT_SECRET,
    { expiresIn: -10 }
  );
  await request(app)
    .get('/api/events')
    .set('Cookie', [`${AUTH_COOKIE_NAME}=${expiredToken}`])
    .expect(401);

  // Authenticated CUSTOMER cannot access ADMIN route -> 403
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'hardening@utsava.test', password: 'StrongPassword1' })
    .expect(200);
  const cookies = loginRes.headers['set-cookie'];

  await request(app).get('/api/admin/overview').set('Cookie', cookies).expect(403);
});

test('3. SMTP config auto-correction, unconfigured/invalid recipient handling, and secret redaction', async () => {
  const unconfigured = await sendTemplatedEmail({
    to: 'user@utsava.test',
    templateType: 'EMAIL_VERIFICATION',
    data: { name: 'User', otp: '123456' },
  });
  assert.equal(unconfigured.sent, false);
  assert.equal(unconfigured.status, 'FAILED');
  assert.equal(unconfigured.mode, 'smtp_unconfigured');

  const invalidRecipient = await sendTemplatedEmail({
    to: 'not-an-email',
    templateType: 'EMAIL_VERIFICATION',
    data: { name: 'User', otp: '123456' },
  });
  assert.equal(invalidRecipient.sent, false);
  assert.equal(invalidRecipient.status, 'FAILED');
  assert.equal(invalidRecipient.mode, 'smtp_error');

  process.env.SMTP_HOST = 'smtp.gmail.com';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_SECURE = 'true';
  process.env.SMTP_USER = 'demo@utsava.test';
  process.env.SMTP_PASS = 'secret-pass-value';
  const cfg587 = getEmailConfig();
  assert.equal(cfg587.secure, false);
  assert.equal(cfg587.requireTLS, true);

  process.env.SMTP_PORT = '465';
  process.env.SMTP_SECURE = 'false';
  const cfg465 = getEmailConfig();
  assert.equal(cfg465.secure, true);
  assert.equal(cfg465.requireTLS, false);

  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;

  const redacted = sanitizeLogMeta({
    email: 'user@utsava.test',
    password: 'myPassword123',
    otp: '654321',
    smtpPass: 'app-pass',
    authorization: 'Bearer xyz',
    resetToken: 'reset-tok',
  });
  assert.equal(redacted.email, 'user@utsava.test');
  assert.equal(redacted.password, '[REDACTED]');
  assert.equal(redacted.otp, '[REDACTED]');
  assert.equal(redacted.smtpPass, '[REDACTED]');
  assert.equal(redacted.authorization, '[REDACTED]');
  assert.equal(redacted.resetToken, '[REDACTED]');
});

test('4. Event/ObjectId/Upload validation guards reject malformed input cleanly', async () => {
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'hardening@utsava.test', password: 'StrongPassword1' })
    .expect(200);
  const cookies = loginRes.headers['set-cookie'];

  // Invalid ObjectId on event detail
  const badId = await request(app)
    .get('/api/events/not-a-valid-object-id')
    .set('Cookie', cookies)
    .expect(400);
  assert.equal(badId.body.error.code, 'INVALID_OBJECT_ID');

  // Invalid startDate on event creation
  await request(app)
    .post('/api/events')
    .set('Cookie', cookies)
    .send({ eventName: 'Test Event', startDate: 'not-a-date' })
    .expect(400);

  // endDate earlier than startDate
  await request(app)
    .post('/api/events')
    .set('Cookie', cookies)
    .send({ eventName: 'Test Event', startDate: '2026-12-25', endDate: '2026-12-20' })
    .expect(400);

  // Empty upload payload & unsupported MIME type
  await request(app)
    .post('/api/media/upload')
    .set('Cookie', cookies)
    .send({ fileBase64: '' })
    .expect(400);

  await request(app)
    .post('/api/media/prepare')
    .set('Cookie', cookies)
    .send({ fileName: 'malware.exe', mimeType: 'application/x-msdownload', sizeBytes: 1024 })
    .expect(400);
});
