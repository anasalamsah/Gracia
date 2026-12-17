import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESS_DENIED_MESSAGE,
  ALLOWED_EMAILS,
  isAuthorizedEmail,
} from './authAllowlist';

test('allowlist grants access only to verified alamsah.anas@gmail.com', () => {
  assert.deepEqual([...ALLOWED_EMAILS], ['alamsah.anas@gmail.com']);
  assert.equal(ACCESS_DENIED_MESSAGE, 'Akses Ditolak. Hubungi Administrator.');

  assert.equal(isAuthorizedEmail('alamsah.anas@gmail.com', true), true);
  assert.equal(isAuthorizedEmail('  ALAMSAH.ANAS@GMAIL.COM ', true), true);
});

test('allowlist rejects unverified, empty, or unlisted email addresses', () => {
  assert.equal(isAuthorizedEmail('alamsah.anas@gmail.com', false), false);
  assert.equal(isAuthorizedEmail('alamsah.anas@gmail.com', undefined), false);
  assert.equal(isAuthorizedEmail('other.user@gmail.com', true), false);
  assert.equal(isAuthorizedEmail('', true), false);
  assert.equal(isAuthorizedEmail(null, true), false);
});
