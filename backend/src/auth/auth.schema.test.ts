import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  changePasswordSchema,
  checkAccountSchema,
  loginSchema,
  maskPhone,
  normalizePhone,
  phoneNumberSchema,
  registerSchema,
} from './auth.schema.js';

test('normalizePhone menerima format lokal, +62, spasi, dan tanda hubung', () => {
  assert.equal(normalizePhone('081274001122'), '081274001122');
  assert.equal(normalizePhone('0812-7400-1122'), '081274001122');
  assert.equal(normalizePhone('+62 812 7400 1122'), '081274001122');
  assert.equal(normalizePhone('6281274001122'), '081274001122');
});

test('normalizePhone menolak nomor di luar format ponsel Indonesia', () => {
  assert.equal(normalizePhone('02174001122'), null);
  assert.equal(normalizePhone('08123'), null);
  assert.equal(normalizePhone('08123456789012345'), null);
  assert.throws(() => phoneNumberSchema.parse('bukan-nomor'));
});

test('registerSchema memvalidasi nama, nomor WhatsApp, dan kata sandi minimal 6 karakter', () => {
  const parsed = registerSchema.parse({
    fullName: '  Siti Rahmawati  ',
    phoneNumber: '+62 812-8888-9999',
    password: 'Password123',
  });
  assert.deepEqual(parsed, {
    fullName: 'Siti Rahmawati',
    phoneNumber: '081288889999',
    password: 'Password123',
  });

  assert.throws(() =>
    registerSchema.parse({ fullName: 'A', phoneNumber: '081288889999', password: 'Password123' }),
  );
  assert.throws(() =>
    registerSchema.parse({ fullName: 'Siti', phoneNumber: '081288889999', password: '12345' }),
  );
});

test('loginSchema menormalisasi nomor WhatsApp atau kode member dan mewajibkan kata sandi', () => {
  assert.deepEqual(loginSchema.parse({ phoneNumber: '6281274001122', password: 'secret' }), {
    channel: 'phone',
    normalizedIdentifier: '081274001122',
    phoneNumber: '081274001122',
    password: 'secret',
  });
  assert.deepEqual(loginSchema.parse({ identifier: 'fgj-2026-8841', password: 'secret' }), {
    channel: 'member_code',
    normalizedIdentifier: 'FGJ-2026-8841',
    phoneNumber: 'FGJ-2026-8841',
    password: 'secret',
  });
  assert.throws(() => loginSchema.parse({ phoneNumber: '081274001122', password: '' }));
});

test('changePasswordSchema menolak kata sandi baru yang sama atau terlalu pendek', () => {
  assert.throws(() =>
    changePasswordSchema.parse({ currentPassword: 'Fresh12345', newPassword: 'Fresh12345' }),
  );
  assert.throws(() =>
    changePasswordSchema.parse({ currentPassword: 'Fresh12345', newPassword: '123' }),
  );
  assert.deepEqual(
    changePasswordSchema.parse({ currentPassword: 'Fresh12345', newPassword: 'Baru12345' }),
    { currentPassword: 'Fresh12345', newPassword: 'Baru12345' },
  );
});

test('maskPhone menyembunyikan digit tengah', () => {
  assert.equal(maskPhone('081274001122'), '0812-****-1122');
});

test('checkAccountSchema memvalidasi nomor WhatsApp dan kode member', () => {
  const phoneResult = checkAccountSchema.parse({ identifier: '+62 812-7400-1122' });
  assert.deepEqual(phoneResult.identifier, {
    channel: 'phone',
    normalizedIdentifier: '081274001122',
    maskedIdentifier: '0812-****-1122',
  });

  const codeResult = checkAccountSchema.parse({ identifier: 'fgj-2026-8841' });
  assert.deepEqual(codeResult.identifier, {
    channel: 'member_code',
    normalizedIdentifier: 'FGJ-2026-8841',
    maskedIdentifier: 'FGJ-****-8841',
  });

  assert.throws(() => checkAccountSchema.parse({ identifier: 'tidak-valid' }));
});
