import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApiApp } from '../src/app.js';
import { runSeed } from '../src/seed/seedDatabase.js';
import User from '../src/models/User.js';
import Vendor from '../src/models/Vendor.js';
import Venue from '../src/models/Venue.js';
import OtpRecord from '../src/models/OtpRecord.js';
import EmailVerificationToken from '../src/models/EmailVerificationToken.js';
import Notification from '../src/models/Notification.js';
import MediaAsset from '../src/models/MediaAsset.js';
import Event from '../src/models/Event.js';
import VendorCategory from '../src/models/VendorCategory.js';
import WeddingFunction from '../src/models/WeddingFunction.js';
import VendorListing from '../src/models/VendorListing.js';
import Review from '../src/models/Review.js';
import { sendWhatsAppMessage } from '../src/services/whatsappService.js';

let mongod;
let app;
let originalFetch;

test.before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_jwt_secret_for_automated_verification_only_123456';
  delete process.env.SEED_ADMIN_EMAIL;
  delete process.env.SEED_ADMIN_PASSWORD;
  delete process.env.SEED_ADMIN_PHONE;
  process.env.IMAGEKIT_PUBLIC_KEY = 'public_test_utsava_key';
  process.env.IMAGEKIT_PRIVATE_KEY = 'private_test_utsava_key';
  process.env.IMAGEKIT_URL_ENDPOINT = 'https://ik.imagekit.io/utsava_test';
  process.env.WHATSAPP_API_VERSION = 'v21.0';
  process.env.WHATSAPP_PHONE_NUMBER_ID = '123456789012345';
  process.env.WHATSAPP_ACCESS_TOKEN = 'test_wa_access_token';
  process.env.WHATSAPP_OTP_TEMPLATE_NAME = 'auth_otp_template';
  process.env.WHATSAPP_PASSWORD_CHANGE_TEMPLATE_NAME = 'password_changed_alert';
  process.env.WHATSAPP_APP_SECRET = 'test_app_secret_hmac';
  process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = 'test_verify_token';

  // Intercept Meta Graph API calls during tests (no external network required)
  originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('graph.facebook.com')) {
      return new Response(
        JSON.stringify({
          messaging_product: 'whatsapp',
          messages: [{ id: `wamid.test_${Date.now()}` }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return originalFetch(url, init);
  };

  mongod = await MongoMemoryServer.create({
    binary: { systemBinary: '/opt/mongodb/bin/mongod' },
  });
  await connectDB(mongod.getUri());
  await runSeed();
  app = createApiApp();
});

test.after(async () => {
  globalThis.fetch = originalFetch;
  await disconnectDB();
  if (mongod) await mongod.stop();
});

test('1. Initial Admin bootstrap, lock-out, and public catalog seed verification', async () => {
  const status1 = await request(app).get('/api/auth/bootstrap-status').expect(200);
  assert.equal(status1.body.adminClaimed, false);

  const claimRes = await request(app)
    .post('/api/auth/bootstrap-admin')
    .send({
      name: 'Platform Admin',
      email: 'admin@utsava.test',
      phone: '+919900000001',
      password: 'AdminPassword123',
    })
    .expect(201);
  assert.equal(claimRes.body.user.role, 'ADMIN');

  // Second claim must be rejected
  await request(app)
    .post('/api/auth/bootstrap-admin')
    .send({
      name: 'Attacker',
      email: 'attacker@utsava.test',
      phone: '+919900000099',
      password: 'AdminPassword123',
    })
    .expect(403);

  // Verify seeded venues, menus, packages, categories (14 main + subcategories), 12 wedding functions, and homepage
  const [venuesRes, menusRes, pkgRes, catRes, fnRes, locRes, homeRes] = await Promise.all([
    request(app).get('/api/venues?hasPowerBackup=true&minCapacity=200').expect(200),
    request(app).get('/api/menus?dietary=JAIN').expect(200),
    request(app).get('/api/packages').expect(200),
    request(app).get('/api/vendor-categories?includeSubcategories=true').expect(200),
    request(app).get('/api/wedding-functions').expect(200),
    request(app).get('/api/locations').expect(200),
    request(app).get('/api/homepage?city=Orai').expect(200),
  ]);

  assert.ok(venuesRes.body.venues.length >= 2);
  assert.ok(menusRes.body.menus.length >= 1);
  assert.ok(pkgRes.body.packages.length >= 5);
  assert.equal(catRes.body.categories.length, 14);
  assert.equal(catRes.body.tree.length, 14);
  assert.ok(catRes.body.tree[0].subcategories.length >= 1);
  assert.equal(fnRes.body.weddingFunctions.length, 12);
  assert.ok(locRes.body.locations.some((l) => l.name === 'Orai'));
  assert.ok(homeRes.body.banners.length >= 1);
  assert.ok(homeRes.body.stories.length >= 1);
  assert.ok(homeRes.body.collections.length >= 1);
});

test('2. Customer registration, email verification, WhatsApp OTP login, password recovery & security alerts', async () => {
  const customerAgent = request.agent(app);

  // Attempt to pass ADMIN role must be ignored — backend always assigns CUSTOMER
  const regRes = await customerAgent
    .post('/api/auth/register')
    .send({
      name: 'Ananya Customer',
      email: 'ananya@utsava.test',
      phone: '+919876500010',
      password: 'CustomerPass123',
      confirmPassword: 'CustomerPass123',
      role: 'ADMIN',
      acceptTerms: true,
    })
    .expect(201);

  assert.equal(regRes.body.user.role, 'CUSTOMER');
  assert.equal(regRes.body.user.isEmailVerified, false);
  assert.equal(regRes.body.user.isMobileVerified, false);
  assert.equal(regRes.body.requiresEmailVerification, true);

  // Unverified user MUST NOT have an active session or log in before verifying email
  await customerAgent.get('/api/auth/me').expect(401);
  const unverifiedLogin = await customerAgent
    .post('/api/auth/login')
    .send({ email: 'ananya@utsava.test', password: 'CustomerPass123' })
    .expect(403);
  assert.equal(unverifiedLogin.body.code, 'EMAIL_NOT_VERIFIED');

  // Unauthenticated Get a Quote / Enquiry submission MUST be rejected (401)
  await request(app)
    .post('/api/enquiries')
    .send({
      city: 'Indore',
      eventType: 'Wedding',
      preferredDates: { preferredDate: '2027-02-14' },
      contactInfo: { fullName: 'Guest', email: 'guest@utsava.test', phone: '+919876500010' },
    })
    .expect(401);

  // Verify email using a known OTP on EmailVerificationToken
  const { generateNumericOtp, hashSecretValue } = await import('../src/services/otpService.js');
  const emailOtp = generateNumericOtp(6);
  await EmailVerificationToken.updateMany({ email: 'ananya@utsava.test' }, { $set: { isUsed: true } });
  await EmailVerificationToken.create({
    userId: regRes.body.user.id,
    email: 'ananya@utsava.test',
    tokenHash: hashSecretValue('known_verify_token_ananya'),
    otpHash: hashSecretValue(emailOtp),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    lastSentAt: new Date(Date.now() - 120 * 1000),
  });

  // Wrong email verification OTP rejected
  await request(app)
    .post('/api/auth/verify-email')
    .send({ email: 'ananya@utsava.test', otp: '000000' })
    .expect(400);

  // Valid OTP verifies email
  const verifyEmailRes = await request(app)
    .post('/api/auth/verify-email')
    .send({ email: 'ananya@utsava.test', otp: emailOtp })
    .expect(200);
  assert.equal(verifyEmailRes.body.user.isEmailVerified, true);

  // Repeated verification attempt is rejected
  await request(app)
    .post('/api/auth/verify-email')
    .send({ email: 'ananya@utsava.test', otp: emailOtp })
    .expect(400);

  // Verified user can now sign in normally
  await customerAgent
    .post('/api/auth/login')
    .send({ email: 'ananya@utsava.test', password: 'CustomerPass123' })
    .expect(200);

  const meRes = await customerAgent.get('/api/auth/me').expect(200);
  assert.equal(meRes.body.user.email, 'ananya@utsava.test');
  assert.equal(meRes.body.user.isEmailVerified, true);

  // Test Notifications API: fetch & mark all as read
  const notifRes1 = await customerAgent.get('/api/notifications/me').expect(200);
  assert.ok(Array.isArray(notifRes1.body.notifications));
  await customerAgent.patch('/api/notifications/read-all').expect(200);
  const notifRes2 = await customerAgent.get('/api/notifications/me').expect(200);
  assert.equal(notifRes2.body.unreadCount, 0);

  // Verify OTP is NOT stored in plaintext in MongoDB
  await customerAgent
    .post('/api/auth/request-login-otp')
    .send({ phone: '+919876500010' })
    .expect(200);

  const otpDoc = await OtpRecord.findOne({ phone: '+919876500010', purpose: 'MOBILE_LOGIN', isUsed: false }).select('+otpHash');
  assert.ok(otpDoc);
  assert.ok(otpDoc.otpHash.length === 64);

  // Simulate wrong OTP attempt tracking
  await customerAgent
    .post('/api/auth/verify-login-otp')
    .send({ phone: '+919876500010', otp: '000000' })
    .expect(400);

  const updatedOtpDoc = await OtpRecord.findById(otpDoc._id);
  assert.equal(updatedOtpDoc.attemptCount, 1);

  // Verify WhatsApp business notifications remain disabled in initial release
  const blockedWa = await sendWhatsAppMessage({
    eventType: 'ENQUIRY_UPDATE',
    phone: '+919876500010',
  });
  assert.equal(blockedWa.sent, false);
  assert.equal(blockedWa.error, 'WHATSAPP_BUSINESS_NOTIFICATIONS_DISABLED');

  // Issue a fresh OTP with known hash for full verification + mobile verification test
  const knownOtp = generateNumericOtp(6);
  await OtpRecord.updateMany({ phone: '+919876500010', purpose: 'MOBILE_LOGIN' }, { $set: { isUsed: true } });
  await OtpRecord.create({
    userId: regRes.body.user.id,
    phone: '+919876500010',
    otpHash: hashSecretValue(knownOtp),
    purpose: 'MOBILE_LOGIN',
    channel: 'WHATSAPP',
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });

  const waLoginRes = await customerAgent
    .post('/api/auth/verify-login-otp')
    .send({ phone: '+919876500010', otp: knownOtp })
    .expect(200);
  assert.equal(waLoginRes.body.user.isMobileVerified, true);
  assert.ok(waLoginRes.body.user.mobileVerifiedAt);

  // Change password -> triggers Email + WhatsApp security notifications & increments tokenVersion
  await customerAgent
    .post('/api/auth/change-password')
    .send({
      currentPassword: 'CustomerPass123',
      newPassword: 'NewCustomerPass456',
      confirmPassword: 'NewCustomerPass456',
    })
    .expect(200);

  const waAlertLog = await Notification.findOne({
    userId: regRes.body.user.id,
    eventType: 'PASSWORD_CHANGED_ALERT',
    channel: 'WHATSAPP',
  });
  assert.ok(waAlertLog);
  assert.equal(waAlertLog.status, 'SENT');

  // Forgot password via WhatsApp OTP -> Reset Password
  await request(app)
    .post('/api/auth/forgot-password/mobile')
    .send({ phone: '+919876500010' })
    .expect(200);

  const fpOtp = generateNumericOtp(6);
  await OtpRecord.updateMany({ phone: '+919876500010', purpose: 'FORGOT_PASSWORD' }, { $set: { isUsed: true } });
  await OtpRecord.create({
    userId: regRes.body.user.id,
    phone: '+919876500010',
    otpHash: hashSecretValue(fpOtp),
    purpose: 'FORGOT_PASSWORD',
    channel: 'WHATSAPP',
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });

  const verifyFp = await request(app)
    .post('/api/auth/verify-forgot-password-otp')
    .send({ channel: 'WHATSAPP', identifier: '+919876500010', otp: fpOtp })
    .expect(200);
  assert.ok(verifyFp.body.resetToken);

  await request(app)
    .post('/api/auth/reset-password')
    .send({
      token: verifyFp.body.resetToken,
      password: 'ResetCustomerPass789',
      confirmPassword: 'ResetCustomerPass789',
    })
    .expect(200);

  // Old session cookie from before reset must now be rejected (tokenVersion invalidated!)
  await customerAgent.get('/api/auth/me').expect(401);

  // Sign in with new password succeeds
  await customerAgent
    .post('/api/auth/login')
    .send({ email: 'ananya@utsava.test', password: 'ResetCustomerPass789' })
    .expect(200);
});

test('3. Vendor registration, approval gating, ownership checks, and admin management', async () => {
  const vendorAgent = request.agent(app);
  const adminAgent = request.agent(app);

  await adminAgent
    .post('/api/auth/login')
    .send({ email: 'admin@utsava.test', password: 'AdminPassword123' })
    .expect(200);

  const vReg = await vendorAgent
    .post('/api/auth/vendor/register')
    .send({
      ownerName: 'Suresh Tentwala',
      businessName: 'Indore Royal Tents & Waiters',
      email: 'suresh@vendor.test',
      phone: '+919826011122',
      password: 'VendorPassword123',
      confirmPassword: 'VendorPassword123',
      vendorType: 'Tent Provider',
      city: 'Indore',
      serviceAreas: ['Indore', 'Ujjain'],
      experienceYears: 10,
      teamSize: 25,
      description: 'Waterproof German hangars and uniformed catering waiters across Indore.',
      acceptTerms: true,
    })
    .expect(201);

  const vendorId = vReg.body.vendor.id;
  assert.equal(vReg.body.vendor.approvalStatus, 'PENDING_APPROVAL');
  assert.equal(vReg.body.requiresEmailVerification, true);

  // Verify vendor email before vendor portal login
  const { hashSecretValue: hashFn } = await import('../src/services/otpService.js');
  await EmailVerificationToken.updateMany({ email: 'suresh@vendor.test' }, { $set: { isUsed: true } });
  await EmailVerificationToken.create({
    userId: vReg.body.user.id,
    email: 'suresh@vendor.test',
    tokenHash: hashFn('vendor_verify_token_suresh'),
    otpHash: hashFn('654321'),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    lastSentAt: new Date(),
  });
  await request(app)
    .post('/api/auth/verify-email')
    .send({ email: 'suresh@vendor.test', otp: '654321' })
    .expect(200);
  await vendorAgent
    .post('/api/auth/login')
    .send({ email: 'suresh@vendor.test', password: 'VendorPassword123' })
    .expect(200);

  // Unapproved vendor MUST NOT appear in public vendor listings
  const publicBefore = await request(app).get('/api/vendors?q=Indore+Royal+Tents').expect(200);
  assert.equal(publicBefore.body.vendors.length, 0);

  // Vendor cannot self-approve via PATCH /api/vendors/me
  await vendorAgent
    .patch('/api/vendors/me')
    .send({ approvalStatus: 'APPROVED', isVerified: true, description: 'Updated description from vendor portal.' })
    .expect(200);

  const stillPending = await Vendor.findById(vendorId);
  assert.equal(stillPending.approvalStatus, 'PENDING_APPROVAL');
  assert.equal(stillPending.isVerified, false);

  // Vendor cannot approve themselves via admin route
  await vendorAgent.patch(`/api/admin/vendors/${vendorId}/approve`).expect(403);

  // Admin approves vendor
  await adminAgent.patch(`/api/admin/vendors/${vendorId}/approve`).expect(200);

  // Now vendor appears in public listings
  const publicAfter = await request(app).get('/api/vendors?q=Indore+Royal+Tents').expect(200);
  assert.equal(publicAfter.body.vendors.length, 1);

  // Vendor creates a service
  const svcRes = await vendorAgent
    .post('/api/vendors/services')
    .send({
      title: '5000 sq.ft Waterproof Hangar',
      category: 'Tent Provider',
      pricingModel: 'FIXED',
      unitPrice: 90000,
      unitLabel: 'per event',
    })
    .expect(201);
  assert.equal(svcRes.body.service.unitPrice, 90000);
});

test('4. Custom builder backend validation, versioned quotations, multi-function events, and double-booking prevention', async () => {
  const customerAgent = request.agent(app);
  const adminAgent = request.agent(app);

  await customerAgent
    .post('/api/auth/login')
    .send({ email: 'ananya@utsava.test', password: 'ResetCustomerPass789' })
    .expect(200);

  await adminAgent
    .post('/api/auth/login')
    .send({ email: 'admin@utsava.test', password: 'AdminPassword123' })
    .expect(200);

  // Server calculates custom estimate & flags missing tent for outdoor venue
  const estRes = await request(app)
    .post('/api/packages/custom-estimate')
    .send({
      guestCount: 300,
      numberOfFunctions: 2,
      venue: { includeVenue: true, venueType: 'Garden', indoorOutdoor: 'OUTDOOR' },
      tent: { tentType: 'None' },
      soundLight: { dj: false, generator: false },
    })
    .expect(200);

  assert.ok(estRes.body.estimate.estimatedTotal > 0);
  assert.ok(estRes.body.estimate.missingEssentialsWarnings.length >= 2);

  // Customer submits enquiry -> creates Event in INQUIRY (never confirmed automatically)
  const enqRes = await customerAgent
    .post('/api/enquiries')
    .send({
      city: 'Indore',
      eventType: 'Wedding',
      title: 'Sharma Family Wedding',
      preferredDates: { preferredDate: '2027-02-14', numberOfFunctions: 2 },
      guestBreakdown: { total: 300 },
      selectedServices: ['Venues', 'Catering / Food', 'Tent & Seating'],
      contactInfo: {
        fullName: 'Ananya Customer',
        phone: '+919876500010',
        email: 'ananya@utsava.test',
      },
    })
    .expect(201);

  const eventId = enqRes.body.event.id;
  assert.equal(enqRes.body.event.bookingStatus, 'INQUIRY');

  // Admin creates Quotation v1 and v2 (server recalculates total, never trusts client subtotal)
  const qtRes = await adminAgent
    .post('/api/quotations')
    .send({
      eventId,
      title: 'Wedding Quote',
      items: [{ itemName: 'Venue & Catering', quantity: 2, unitPrice: 200000, subtotal: 1 }], // forged subtotal 1 ignored!
      platformFee: 20000,
      taxRatePercent: 18,
    })
    .expect(201);

  const quotationId = qtRes.body.quotation.id;
  assert.equal(qtRes.body.quotation.versions[0].subtotal, 400000);

  const qtV2 = await adminAgent
    .post(`/api/quotations/${quotationId}/versions`)
    .send({
      title: 'Revised Wedding Quote v2',
      items: [{ itemName: 'Venue, Catering & Tent', quantity: 2, unitPrice: 225000 }],
      platformFee: 20000,
      discount: 10000,
      taxRatePercent: 18,
    })
    .expect(200);

  assert.equal(qtV2.body.quotation.versions.length, 2);
  assert.equal(qtV2.body.quotation.currentVersion, 2);

  // Customer approves quotation v2
  const approveRes = await customerAgent
    .post(`/api/quotations/${quotationId}/approve`)
    .send({ comment: 'Looks great!' })
    .expect(200);
  assert.equal(approveRes.body.quotation.status, 'APPROVED');
  assert.equal(approveRes.body.event.bookingStatus, 'PENDING_CONFIRMATION');

  // Assign a venue to an EventFunction and confirm event -> creates ResourceReservation lock
  const venue = await Venue.findOne({ slug: 'malwa-courtyard-lawns' });
  const eventDetail = await adminAgent.get(`/api/events/${eventId}`).expect(200);
  const fnId = eventDetail.body.functions[0].id;

  await adminAgent
    .patch(`/api/event-functions/${fnId}`)
    .send({ venueId: venue._id, date: '2027-02-14', slot: 'FULL_DAY' })
    .expect(200);

  const confirmRes = await adminAgent.post(`/api/events/${eventId}/confirm`).expect(200);
  assert.equal(confirmRes.body.event.bookingStatus, 'CONFIRMED');

  // Now create a SECOND customer event trying to book the SAME venue on 2027-02-14 EVENING -> MUST BE BLOCKED (409)!
  const user2 = await User.create({
    name: 'Second Customer',
    email: 'second@utsava.test',
    phone: '+919876500099',
    password: 'SecondPassword123',
    role: 'CUSTOMER',
  });
  const secondEvtRes = await adminAgent
    .post('/api/events')
    .send({ eventName: 'Conflicting Wedding', startDate: '2027-02-14', guestCount: 200 })
    .expect(201);
  const secondEvtId = secondEvtRes.body.event.id;
  await adminAgent
    .post(`/api/events/${secondEvtId}/functions`)
    .send({ title: 'Evening Reception', date: '2027-02-14', slot: 'EVENING', venueId: venue._id, guestCount: 200 })
    .expect(201);
  const qt2 = await adminAgent
    .post('/api/quotations')
    .send({ eventId: secondEvtId, items: [{ itemName: 'Venue', quantity: 1, unitPrice: 100000 }] })
    .expect(201);
  await adminAgent.post(`/api/quotations/${qt2.body.quotation.id}/approve`).expect(200);

  // Confirming conflicting event must fail with 409 Conflict!
  await adminAgent.post(`/api/events/${secondEvtId}/confirm`).expect(409);

  // Verify user2 exists cleanly
  assert.ok(user2._id);

  // Record payment + expense and check Finance summary
  await adminAgent
    .post(`/api/events/${eventId}/payments`)
    .send({ milestoneName: 'Advance Received', amount: 150000, paidAmount: 150000, status: 'PAID' })
    .expect(201);
  await adminAgent
    .post(`/api/events/${eventId}/expenses`)
    .send({ category: 'FOOD_COST', description: 'Caterer Advance', amount: 90000 })
    .expect(201);

  const overview = await adminAgent.get('/api/admin/overview').expect(200);
  assert.equal(overview.body.summary.finance.collectedRevenue, 150000);
  assert.equal(overview.body.summary.finance.directCost, 90000);
  assert.equal(overview.body.summary.finance.grossContribution, 60000);
});

test('5. Meta WhatsApp Webhook verification and HMAC-SHA256 delivery status update', async () => {
  const verifyRes = await request(app)
    .get('/api/notifications/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=test_verify_token&hub.challenge=challenge_123')
    .expect(200);
  assert.equal(verifyRes.text, 'challenge_123');

  const log = await Notification.create({
    eventType: 'MOBILE_LOGIN_OTP',
    channel: 'WHATSAPP',
    recipient: '+919876500010',
    status: 'SENT',
    providerMessageId: 'wamid.delivery_check_1',
  });

  const payload = JSON.stringify({
    entry: [
      {
        changes: [
          {
            value: {
              statuses: [{ id: 'wamid.delivery_check_1', status: 'delivered' }],
            },
          },
        ],
      },
    ],
  });

  const sig =
    'sha256=' +
    crypto.createHmac('sha256', process.env.WHATSAPP_APP_SECRET).update(payload).digest('hex');

  await request(app)
    .post('/api/notifications/whatsapp/webhook')
    .set('Content-Type', 'application/json')
    .set('X-Hub-Signature-256', sig)
    .send(payload)
    .expect(200);

  const updated = await Notification.findById(log._id);
  assert.equal(updated.status, 'DELIVERED');
});

test('6. ImageKit upload preparation, validation, registration, duplicate avoidance, and profile photo replacement', async () => {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/login')
    .send({ email: 'ananya@utsava.test', password: 'ResetCustomerPass789' })
    .expect(200);

  // Reject unsupported file type
  await agent
    .post('/api/media/prepare')
    .send({ fileName: 'malware.exe', mimeType: 'application/x-msdownload', sizeBytes: 1024, folder: 'profile' })
    .expect(400);

  // Reject oversized file
  await agent
    .post('/api/media/prepare')
    .send({ fileName: 'huge.jpg', mimeType: 'image/jpeg', sizeBytes: 15 * 1024 * 1024, folder: 'profile' })
    .expect(400);

  // Prepare upload returns signed ImageKit auth parameters
  const prepRes = await agent
    .post('/api/media/prepare')
    .send({
      fileName: 'portrait.webp',
      mimeType: 'image/webp',
      sizeBytes: 250000,
      folder: 'profile',
      checksum: 'abc123checksum',
    })
    .expect(200);
  assert.equal(prepRes.body.duplicate, false);
  assert.ok(prepRes.body.auth.signature);
  assert.ok(prepRes.body.auth.token);
  assert.equal(prepRes.body.auth.publicKey, 'public_test_utsava_key');
  assert.ok(prepRes.body.folder.startsWith('/Utsava/users/'));
  assert.ok(prepRes.body.fileName.includes('-profile-'));

  // Register uploaded ImageKit asset
  const regAsset = await agent
    .post('/api/media/register')
    .send({
      url: 'https://ik.imagekit.io/utsava_test/utsava/profiles/portrait.webp',
      fileId: 'ik_file_001',
      filePath: '/utsava/profiles/portrait.webp',
      mimeType: 'image/webp',
      sizeBytes: 250000,
      checksum: 'abc123checksum',
      folder: 'profile',
    })
    .expect(201);
  assert.equal(regAsset.body.fileId, 'ik_file_001');

  // Duplicate checksum returns existing asset without re-uploading
  const dupRes = await agent
    .post('/api/media/prepare')
    .send({
      fileName: 'portrait-copy.webp',
      mimeType: 'image/webp',
      sizeBytes: 250000,
      folder: 'profile',
      checksum: 'abc123checksum',
    })
    .expect(200);
  assert.equal(dupRes.body.duplicate, true);
  assert.equal(dupRes.body.fileId, 'ik_file_001');

  // Update user profile photo URL and fileId
  const imgRes = await agent
    .patch('/api/users/profile-image')
    .send({
      profileImage: 'https://ik.imagekit.io/utsava_test/utsava/profiles/portrait.webp',
      profileImageFileId: 'ik_file_001',
    })
    .expect(200);
  assert.equal(imgRes.body.user.profileImageFileId, 'ik_file_001');

  const storedAsset = await MediaAsset.findOne({ imagekitFileId: 'ik_file_001' });
  assert.ok(storedAsset);
  assert.equal(storedAsset.ownerType, 'User');
});

test('7. Marketplace rules: group-only waiters, multi-listing moderation, function mapping, verified reviews, direct vendor quotes & CMS', async () => {
  const adminAgent = request.agent(app);
  const vendorAgent = request.agent(app);
  const customerAgent = request.agent(app);

  await adminAgent
    .post('/api/auth/login')
    .send({ email: 'admin@utsava.test', password: 'AdminPassword123' })
    .expect(200);

  await customerAgent
    .post('/api/auth/login')
    .send({ email: 'ananya@utsava.test', password: 'ResetCustomerPass789' })
    .expect(200);

  // 1) Group-only enforcement for Waiter & Hospitality Staff (teamSize < 4 must be rejected)
  const soloRes = await request(app)
    .post('/api/auth/vendor/register')
    .send({
      ownerName: 'Solo Waiter',
      businessName: 'Single Waiter Profile',
      email: 'solowaiter@vendor.test',
      phone: '+919826055501',
      password: 'VendorPassword123',
      confirmPassword: 'VendorPassword123',
      vendorType: 'Waiter & Hospitality Staff',
      city: 'Orai',
      serviceAreas: ['Orai'],
      teamSize: 1,
      description: 'Individual waiter offering single-person event serving.',
      acceptTerms: true,
    })
    .expect(400);
  assert.match(soloRes.body.message, /group\/team/i);

  // Valid organized waiter team (teamSize >= 4) succeeds
  const teamReg = await request(app)
    .post('/api/auth/vendor/register')
    .send({
      ownerName: 'Ramesh Hospitality',
      businessName: 'Bundelkhand Uniformed Waiter Team',
      email: 'teamwaiter@vendor.test',
      phone: '+919826055502',
      password: 'VendorPassword123',
      confirmPassword: 'VendorPassword123',
      vendorType: 'Waiter & Hospitality Staff',
      city: 'Orai',
      serviceAreas: ['Orai', 'Jalaun'],
      teamSize: 12,
      description: 'Uniformed hospitality waiter team with supervisors across Orai and Jalaun.',
      categorySpecificDetails: {
        teamLeaderName: 'Ramesh Sharma',
        minimumBookingSize: 6,
        perWaiterPricing: 950,
        uniformAvailability: true,
      },
      acceptTerms: true,
    })
    .expect(201);

  const vendorId = teamReg.body.vendor.id;
  assert.equal(teamReg.body.vendor.isGroupOnly, true);

  // Verify email -> login -> still not public until admin approves
  const { hashSecretValue: hashFn } = await import('../src/services/otpService.js');
  await EmailVerificationToken.updateMany({ email: 'teamwaiter@vendor.test' }, { $set: { isUsed: true } });
  await EmailVerificationToken.create({
    userId: teamReg.body.user.id,
    email: 'teamwaiter@vendor.test',
    tokenHash: hashFn('vendor_verify_waiter_team'),
    otpHash: hashFn('112233'),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  await request(app).post('/api/auth/verify-email').send({ token: 'vendor_verify_waiter_team' }).expect(200);
  await vendorAgent
    .post('/api/auth/login')
    .send({ email: 'teamwaiter@vendor.test', password: 'VendorPassword123' })
    .expect(200);

  const preApprovePublic = await request(app).get('/api/vendors?q=Bundelkhand+Uniformed').expect(200);
  assert.equal(preApprovePublic.body.vendors.length, 0);

  await adminAgent.patch(`/api/admin/vendors/${vendorId}/approve`).send({ reason: 'Team verified' }).expect(200);

  const postApprovePublic = await request(app).get('/api/vendors?q=Bundelkhand+Uniformed').expect(200);
  assert.equal(postApprovePublic.body.vendors.length, 1);

  // 2) Multi-listing & listing moderation
  const venueCat = await VendorCategory.findOne({ slug: 'waiter-and-hospitality-staff' });
  const listingRes = await vendorAgent
    .post('/api/vendors/listings')
    .send({
      title: '12-Member Uniformed Silver Service Squad',
      listingType: 'STAFFING',
      categoryId: venueCat?._id,
      city: 'Orai',
      description: 'Supervisor-led uniformed hospitality team for baraat and dining halls.',
      pricing: { startingPrice: 12000, unitLabel: 'per event' },
    })
    .expect(201);
  const listingId = listingRes.body.listing.id || listingRes.body.listing._id;
  assert.equal(listingRes.body.listing.approvalStatus, 'pending');

  const unapprovedListings = await request(app).get('/api/vendors/listings?q=Silver+Service+Squad').expect(200);
  assert.equal(unapprovedListings.body.listings.length, 0);

  await adminAgent
    .patch(`/api/admin/listings/${listingId}/moderate`)
    .send({ approvalStatus: 'approved' })
    .expect(200);

  const approvedListings = await request(app).get('/api/vendors/listings?q=Silver+Service+Squad').expect(200);
  assert.equal(approvedListings.body.listings.length, 1);

  // Package creation
  const pkgCreate = await vendorAgent
    .post('/api/vendors/packages')
    .send({
      title: 'Full Reception 12-Waiter Package',
      price: 14500,
      unitLabel: 'per event',
      inclusions: ['12 uniformed staff', '1 team captain', '8-hour shift'],
    })
    .expect(201);
  assert.equal(pkgCreate.body.package.title, 'Full Reception 12-Waiter Package');

  // 3) Wedding function mapping & discovery
  const haldiFn = await WeddingFunction.findOne({ slug: 'haldi' });
  assert.ok(haldiFn);
  await vendorAgent
    .put('/api/vendors/me/functions')
    .send({ functionIds: [String(haldiFn._id)] })
    .expect(200);

  const byFnRes = await request(app).get('/api/wedding-functions/haldi/vendors').expect(200);
  assert.ok(byFnRes.body.vendors.some((v) => String(v.id || v._id) === String(vendorId)));

  // 4) Direct Vendor Quote Request & Vendor Response
  const directQuoteRes = await customerAgent
    .post('/api/enquiries')
    .send({
      vendorId,
      listingId,
      eventType: 'Wedding',
      city: 'Orai',
      preferredDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      totalGuests: 250,
      estimatedBudgetRange: '₹2–5 lakh',
      contactInfo: {
        fullName: 'Ananya Verma',
        phone: '+919876500010',
        email: 'ananya@utsava.test',
      },
      additionalNotes: 'Need uniformed team for reception dinner in Orai.',
    })
    .expect(201);
  assert.equal(String(directQuoteRes.body.enquiry.vendorId), String(vendorId));

  const vendorEnqList = await vendorAgent.get('/api/vendors/me/enquiries').expect(200);
  assert.ok(vendorEnqList.body.enquiries.some((e) => String(e.id || e._id) === String(directQuoteRes.body.enquiry.id || directQuoteRes.body.enquiry._id)));

  await vendorAgent
    .patch(`/api/vendors/me/enquiries/${directQuoteRes.body.enquiry.id || directQuoteRes.body.enquiry._id}/respond`)
    .send({ quotationAmount: 14000, message: 'Confirmed team availability for ₹14,000.' })
    .expect(200);

  // 5) Genuine Verified-Booking Review & Rating Aggregation
  const customerUser = await User.findOne({ email: 'ananya@utsava.test' });
  const fakeEvent = await Event.create({
    eventCode: `UTS-REV-${Date.now()}`,
    eventName: 'Ananya Wedding Reception',
    eventType: 'Wedding',
    city: 'Orai',
    customerId: customerUser._id,
    guestCount: 250,
    preferredDates: {
      startDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    },
    bookingStatus: 'COMPLETED',
    assignedVendors: [{ vendorId, roleLabel: 'Waiters', status: 'ACCEPTED' }],
  });

  // Vendor self-review blocked
  await vendorAgent
    .post('/api/reviews')
    .send({ vendorId, bookingId: fakeEvent._id, rating: 5, comment: 'Self review attempt' })
    .expect(403);

  // Eligible customer review succeeds and aggregates Vendor.rating
  const revCreate = await customerAgent
    .post('/api/reviews')
    .send({
      vendorId,
      bookingId: fakeEvent._id,
      rating: 5,
      title: 'Impeccable Service',
      comment: 'Punctual uniformed squad with courteous hospitality throughout.',
    })
    .expect(201);
  assert.equal(revCreate.body.rating.average, 5);
  assert.equal(revCreate.body.rating.totalReviews, 1);

  const updatedVendorDoc = await Vendor.findById(vendorId);
  assert.equal(updatedVendorDoc.rating.average, 5);
  assert.equal(updatedVendorDoc.rating.totalReviews, 1);

  // Duplicate review on same booking rejected
  await customerAgent
    .post('/api/reviews')
    .send({
      vendorId,
      bookingId: fakeEvent._id,
      rating: 4,
      comment: 'Second review on same booking should fail',
    })
    .expect(403);

  // 6) Admin CMS & Category CRUD
  const cmsRes = await adminAgent.get('/api/admin/cms').expect(200);
  assert.ok(Array.isArray(cmsRes.body.banners));
  assert.ok(Array.isArray(cmsRes.body.sections));

  const newBanner = await adminAgent
    .post('/api/admin/cms/banners')
    .send({
      title: 'Monsoon Palace Bookings Open',
      subtitle: 'Book verified Orai gardens and lighting crews early.',
      imageUrl: 'https://ik.imagekit.io/utsava_test/Utsava/banners/monsoon-banner.jpg',
      ctaLabel: 'Browse Venues',
      ctaLink: '/vendors',
    })
    .expect(201);
  assert.equal(newBanner.body.banner.title, 'Monsoon Palace Bookings Open');

  await Review.deleteMany({ bookingId: fakeEvent._id });
  await VendorListing.deleteMany({ vendorId });
});
