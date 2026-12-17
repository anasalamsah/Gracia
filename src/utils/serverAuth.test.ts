import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { createRequireAuthorizedUser, extractBearerToken } from './serverAuth';

function makeMockRes() {
  const res = {
    statusCode: 200,
    body: null as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res as unknown as Response & { statusCode: number; body: Record<string, unknown> };
}

test('extractBearerToken parses Bearer header cleanly', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('bearer token123'), 'token123');
  assert.equal(extractBearerToken('Basic xyz'), null);
  assert.equal(extractBearerToken(undefined), null);
});

test('requireAuthorizedUser returns 401 when Authorization header is missing', async () => {
  const middleware = createRequireAuthorizedUser(async () => ({
    uid: 'u1',
    email: 'alamsah.anas@gmail.com',
    email_verified: true,
  }));
  const req = { headers: {} } as Request;
  const res = makeMockRes();
  let nextCalled = false;

  await middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test('requireAuthorizedUser returns 403 Akses Ditolak for unlisted or unverified email', async () => {
  const unlistedMiddleware = createRequireAuthorizedUser(async () => ({
    uid: 'u2',
    email: 'intruder@gmail.com',
    email_verified: true,
  }));
  const res1 = makeMockRes();
  await unlistedMiddleware({ headers: { authorization: 'Bearer tok' } } as Request, res1, () => {});
  assert.equal(res1.statusCode, 403);
  assert.equal(res1.body.error, 'Akses Ditolak. Hubungi Administrator.');

  const unverifiedMiddleware = createRequireAuthorizedUser(async () => ({
    uid: 'u1',
    email: 'alamsah.anas@gmail.com',
    email_verified: false,
  }));
  const res2 = makeMockRes();
  await unverifiedMiddleware({ headers: { authorization: 'Bearer tok' } } as Request, res2, () => {});
  assert.equal(res2.statusCode, 403);
  assert.equal(res2.body.error, 'Akses Ditolak. Hubungi Administrator.');
});

test('requireAuthorizedUser calls next() for verified allowlisted user', async () => {
  const middleware = createRequireAuthorizedUser(async () => ({
    uid: 'u1',
    email: 'Alamsah.Anas@gmail.com',
    email_verified: true,
  }));
  const res = makeMockRes();
  let nextCalled = false;

  await middleware({ headers: { authorization: 'Bearer valid.jwt' } } as Request, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});
