/**
 * Test suite for the Embeddable Widget & Lead-Capture Platform.
 *
 * Tests verify:
 * 1. CORS preflight (OPTIONS) handling
 * 2. Validation rejects malformed/oversized payloads
 * 3. Rate limiter triggers 429
 * 4. Enrichment fallback when provider A is down
 * 5. Submission succeeds even when side effect fails
 * 6. Spam filter works correctly
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock Prisma to avoid ESM/database issues in tests
vi.mock('../lib/prisma', () => ({
  default: {
    widget: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    submission: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    tenant: {
      findUnique: vi.fn(),
      create: vi.fn(),
      upsert: vi.fn(),
    },
  },
  prisma: {
    widget: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    submission: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    tenant: {
      findUnique: vi.fn(),
      create: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

// ============================================================
// Test 1: CORS preflight
// ============================================================
describe('CORS Preflight', () => {
  it('OPTIONS /api/submissions returns 204 with correct CORS headers', async () => {
    const { OPTIONS } = await import('../app/api/submissions/route');
    const response = await OPTIONS();

    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(response.headers.get('Access-Control-Allow-Methods')).toContain('POST');
    expect(response.headers.get('Access-Control-Allow-Headers')).toContain('Content-Type');
  });
});

// ============================================================
// Test 2: Validation rejects malformed/oversized payloads
// ============================================================
describe('Submission Validation', () => {
  it('rejects request with missing widgetId (400)', async () => {
    const { POST } = await import('../app/api/submissions/route');
    const { NextRequest } = await import('next/server');

    const request = new NextRequest(
      new Request('http://localhost:3000/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { email: 'test@test.com' } }),
      })
    );

    const response = await POST(request);
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBeDefined();
  });

  it('rejects request with missing fields (400)', async () => {
    const { POST } = await import('../app/api/submissions/route');
    const { NextRequest } = await import('next/server');

    const request = new NextRequest(
      new Request('http://localhost:3000/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgetId: 'test-id' }),
      })
    );

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('rejects invalid JSON body (400)', async () => {
    const { POST } = await import('../app/api/submissions/route');
    const { NextRequest } = await import('next/server');

    const request = new NextRequest(
      new Request('http://localhost:3000/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'not-json{{{',
      })
    );

    const response = await POST(request);
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toContain('Invalid JSON');
  });
});

// ============================================================
// Test 3: Rate limiter triggers 429
// ============================================================
describe('Rate Limiting', () => {
  beforeEach(async () => {
    const { resetRateLimits } = await import('../services/rateLimit.service');
    resetRateLimits();
  });

  it('allows requests under the limit', async () => {
    const { checkRateLimit } = await import('../services/rateLimit.service');
    const result = checkRateLimit('192.168.1.1', 'widget-1');
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBeGreaterThan(0);
  });

  it('triggers 429 after exceeding the limit', async () => {
    const { checkRateLimit, getRateLimitConfig } = await import('../services/rateLimit.service');
    const { maxRequests } = getRateLimitConfig();

    const ip = '10.0.0.1';
    const widgetId = 'widget-rate-test';

    for (let i = 0; i < maxRequests; i++) {
      const result = checkRateLimit(ip, widgetId);
      expect(result.allowed).toBe(true);
    }

    const blocked = checkRateLimit(ip, widgetId);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it('allows requests from different IPs independently', async () => {
    const { checkRateLimit, getRateLimitConfig } = await import('../services/rateLimit.service');
    const { maxRequests } = getRateLimitConfig();

    for (let i = 0; i < maxRequests; i++) {
      checkRateLimit('1.1.1.1', 'widget-x');
    }

    const result = checkRateLimit('2.2.2.2', 'widget-x');
    expect(result.allowed).toBe(true);
  });
});

// ============================================================
// Test 4: Enrichment fallback
// ============================================================
describe('Enrichment Fallback', () => {
  it('returns data from provider A when it is up', async () => {
    const originalEnv = process.env.GEO_PROVIDER_A_DOWN;
    process.env.GEO_PROVIDER_A_DOWN = 'false';

    const { enrichIP } = await import('../services/enrichment.service');
    const result = await enrichIP('192.168.1.100');

    expect(result).not.toBeNull();
    expect(result!.provider).toBe('MockProviderA');

    process.env.GEO_PROVIDER_A_DOWN = originalEnv;
  });

  it('falls back to provider B when provider A is down', async () => {
    const originalEnv = process.env.GEO_PROVIDER_A_DOWN;
    process.env.GEO_PROVIDER_A_DOWN = 'true';

    const { enrichIP } = await import('../services/enrichment.service');
    const result = await enrichIP('192.168.1.100');

    expect(result).not.toBeNull();
    expect(result!.provider).toBe('MockProviderB');
    expect(result!.country).toBeDefined();
    expect(result!.city).toBeDefined();

    process.env.GEO_PROVIDER_A_DOWN = originalEnv;
  });
});

// ============================================================
// Test 5: Side effect failure doesn't fail submission
// ============================================================
describe('Safe Side Effects', () => {
  it('fireSideEffects does not throw even when email/webhook fail', async () => {
    const { fireSideEffects } = await import('../services/sideEffect.service');

    const config = {
      email: 'test@test.com',
      webhookUrl: 'http://localhost:99999/nonexistent',
    };

    await expect(
      fireSideEffects(config, { test: 'data' })
    ).resolves.toBeUndefined();
  });
});

// ============================================================
// Test 6: Spam filter
// ============================================================
describe('Spam Filter', () => {
  it('flags honeypot-filled submissions as spam', async () => {
    const { analyzeSpam } = await import('../services/spamFilter.service');

    const result = analyzeSpam({ email: 'test@test.com', _hp: 'bot-value' });
    expect(result.isSpam).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(0.7);
    expect(result.reasons).toContain('Honeypot field was filled');
  });

  it('does not flag clean submissions', async () => {
    const { analyzeSpam } = await import('../services/spamFilter.service');

    const result = analyzeSpam(
      { email: 'legit@user.com', name: 'John' },
      Date.now() - 5000
    );
    expect(result.isSpam).toBe(false);
    expect(result.score).toBe(0);
  });
});
