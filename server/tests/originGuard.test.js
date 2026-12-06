const test = require('node:test');
const assert = require('node:assert/strict');
const originGuard = require('../middleware/originGuard');

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('write requests are accepted only from the configured client origin', () => {
  process.env.CLIENT_URL = 'http://localhost:5173/';
  const allowedResponse = response();
  let allowedNext = false;
  originGuard({ method: 'POST', get: () => 'http://localhost:5173' }, allowedResponse, () => { allowedNext = true; });
  assert.equal(allowedNext, true);

  const rejectedResponse = response();
  let rejectedNext = false;
  originGuard({ method: 'POST', get: () => 'https://attacker.example' }, rejectedResponse, () => { rejectedNext = true; });
  assert.equal(rejectedNext, false);
  assert.equal(rejectedResponse.statusCode, 403);
});

test('read-only requests do not require an Origin header', () => {
  const res = response();
  let nextCalled = false;
  originGuard({ method: 'GET', get: () => undefined }, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});
