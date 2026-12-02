import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRateLimit, resetRateLimitStore } from './rateLimiter.ts';

test('checkRateLimit allows requests under limit and blocks requests exceeding limit', () => {
  resetRateLimitStore();
  const testIp = '192.168.1.101';
  const customLimit = 5;
  const customWindowMs = 2000;

  // First 5 requests must be allowed
  for (let i = 1; i <= customLimit; i++) {
    const res = checkRateLimit(testIp, customLimit, customWindowMs);
    assert.equal(res.allowed, true, `Request ${i} should be allowed`);
    assert.equal(res.retryAfter, 0);
  }

  // 6th request must be rate limited
  const blockedRes = checkRateLimit(testIp, customLimit, customWindowMs);
  assert.equal(blockedRes.allowed, false, '6th request should be blocked');
  assert.ok(blockedRes.retryAfter >= 1, 'Retry-After should be at least 1 second');
});

test('checkRateLimit isolates rates by IP address', () => {
  resetRateLimitStore();
  const ipA = '10.0.0.1';
  const ipB = '10.0.0.2';
  const limit = 2;

  // Exhaust IP A
  assert.equal(checkRateLimit(ipA, limit, 5000).allowed, true);
  assert.equal(checkRateLimit(ipA, limit, 5000).allowed, true);
  assert.equal(checkRateLimit(ipA, limit, 5000).allowed, false);

  // IP B should remain unaffected
  assert.equal(checkRateLimit(ipB, limit, 5000).allowed, true);
  assert.equal(checkRateLimit(ipB, limit, 5000).allowed, true);
  assert.equal(checkRateLimit(ipB, limit, 5000).allowed, false);
});

test('checkRateLimit recovers automatically after window expiration', async () => {
  resetRateLimitStore();
  const ip = '172.16.0.5';
  const shortWindowMs = 150;
  const limit = 2;

  checkRateLimit(ip, limit, shortWindowMs);
  checkRateLimit(ip, limit, shortWindowMs);
  assert.equal(checkRateLimit(ip, limit, shortWindowMs).allowed, false);

  // Wait for window to expire
  await new Promise((resolve) => setTimeout(resolve, 200));

  // Should allow requests again
  const refreshed = checkRateLimit(ip, limit, shortWindowMs);
  assert.equal(refreshed.allowed, true, 'Request should be allowed after window expires');
});
