import assert from 'node:assert/strict';
import { test } from 'node:test';
import { maskPhone, normalizePhone, phoneNumberSchema, verifyOtpSchema } from './otp.schema.js';

test('normalizePhone menerima format Indonesia yang umum', () => {
  assert.equal(normalizePhone('081274001122'), '081274001122');
  assert.equal(normalizePhone('0812-7400-1122'), '081274001122');
  assert.equal(normalizePhone('+62 812 7400 1122'), '081274001122');
  assert.equal(normalizePhone('6281274001122'), '081274001122');
});

test('normalizePhone menolak nomor tidak valid', () => {
  assert.equal(normalizePhone('12345'), null);
  assert.equal(normalizePhone('021-555-1234'), null);
  assert.equal(normalizePhone(''), null);
});

test('phoneNumberSchema menormalkan payload dan menolak input salah', () => {
  assert.equal(phoneNumberSchema.parse('+62 812-7400-1122'), '081274001122');
  assert.throws(() => phoneNumberSchema.parse('0812'));
});

test('verifyOtpSchema mewajibkan kode 6 digit', () => {
  assert.deepEqual(verifyOtpSchema.parse({ phone_number: '081274001122', code: '123456' }), {
    phone_number: '081274001122',
    code: '123456',
  });
  assert.throws(() => verifyOtpSchema.parse({ phone_number: '081274001122', code: '12ab' }));
});

test('maskPhone menyamarkan bagian tengah nomor', () => {
  assert.equal(maskPhone('081274001122'), '0812-****-1122');
});
