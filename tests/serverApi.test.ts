import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { createApiApp } from '../server/app';

async function withServer<T>(
  appOptions: Parameters<typeof createApiApp>[0],
  fn: (baseUrl: string) => Promise<T>
): Promise<T> {
  const app = createApiApp(appOptions);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    return await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('GET /api/health returns boolean capability flags and never leaks secrets', async () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevResend = process.env.RESEND_API_KEY;
  const prevFrom = process.env.OUTREACH_FROM_EMAIL;
  process.env.GEMINI_API_KEY = 'secret-test-key-must-not-leak';
  delete process.env.RESEND_API_KEY;
  delete process.env.OUTREACH_FROM_EMAIL;

  try {
    await withServer({}, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      const rawText = await res.text();
      assert.equal(rawText.includes('secret-test-key'), false);

      const data = JSON.parse(rawText) as Record<string, unknown>;
      assert.equal(data.ok, true);
      assert.equal(data.geminiConfigured, true);
      assert.equal(data.emailConfigured, false);
      assert.equal(typeof data.mapsConfigured, 'boolean');
      assert.equal(typeof data.appUrlConfigured, 'boolean');
      assert.equal(typeof data.timestamp, 'string');
    });
  } finally {
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGemini;
    if (prevResend === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevResend;
    if (prevFrom === undefined) delete process.env.OUTREACH_FROM_EMAIL;
    else process.env.OUTREACH_FROM_EMAIL = prevFrom;
  }
});

test('Unknown /api/* endpoint returns JSON 404 instead of SPA fallback', async () => {
  await withServer({}, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const body = (await res.json()) as { error?: string };
    assert.equal(body.error, 'API endpoint not found.');
  });
});

test('POST /api/venue/pilot-request validates inputs and builds clamped local RFQ packet', async () => {
  const prevResend = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;

  try {
    await withServer({}, async (baseUrl) => {
      const invalidVenue = await fetch(`${baseUrl}/api/venue/pilot-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ venueName: 'A', contactName: 'Alex', contactEmail: 'alex@example.com' }),
      });
      assert.equal(invalidVenue.status, 400);

      const invalidEmail = await fetch(`${baseUrl}/api/venue/pilot-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ venueName: 'Civic Library', contactName: 'Alex', contactEmail: 'not-an-email' }),
      });
      assert.equal(invalidEmail.status, 400);

      const validRes = await fetch(`${baseUrl}/api/venue/pilot-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venueName: 'Civic Library Branch 4',
          sectorId: 'public_family',
          contactName: 'Jordan Lee',
          contactEmail: 'jordan@civiclibrary.org',
          licenseTrack: 'gpl_community',
          recommendedAnchors: 99999, // should clamp to 1000
          floorAreaSqm: 850,
          entryPoints: 3,
          rangeMeters: 90, // should clamp to 50
          estimatedAnnualTotalUsd: 1200,
          notes: 'North & South doorway mounts.',
        }),
      });
      assert.equal(validRes.status, 200);
      const data = (await validRes.json()) as {
        success: boolean;
        simulated: boolean;
        status: string;
        pilotRefId: string;
        rfqSummary: string;
      };
      assert.equal(data.success, true);
      assert.equal(data.simulated, true);
      assert.equal(data.status, 'LOCAL_RFQ_PACKET_READY');
      assert.match(data.pilotRefId, /^PILOT-/);
      assert.ok(data.rfqSummary.includes('Civic Library Branch 4'));
      assert.ok(data.rfqSummary.includes('1000 beacon node(s)'));
      assert.ok(data.rfqSummary.includes('50m'));
    });
  } finally {
    if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
  }
});

test('POST /api/outreach/send-presentation enforces email validation and returns simulated receipt', async () => {
  const prevResend = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;

  try {
    await withServer({}, async (baseUrl) => {
      const badRes = await fetch(`${baseUrl}/api/outreach/send-presentation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: 'bad-email',
          emailSubject: 'RFC-9402 Partnership',
          emailBody: 'Hello',
        }),
      });
      assert.equal(badRes.status, 400);

      const okRes = await fetch(`${baseUrl}/api/outreach/send-presentation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: 'privacy-team@wearable.example',
          targetName: 'Wearable Standards Panel',
          emailSubject: 'BlurBubble RFC-9402 Spec',
          emailBody: 'Attached is the live RFC-9402 verification demo link.',
        }),
      });
      assert.equal(okRes.status, 200);
      const data = (await okRes.json()) as {
        success: boolean;
        simulated: boolean;
        dispatchId: string;
        cryptographicReceipt: string;
      };
      assert.equal(data.success, true);
      assert.equal(data.simulated, true);
      assert.match(data.dispatchId, /^DISPATCH-/);
      assert.match(data.cryptographicReceipt, /^RFC9402-OUTREACH-/);
    });
  } finally {
    if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
  }
});

test('POST /api/gemini/analyze-frame & /api/gemini/assistant enforce payload validation and 503 when unconfigured', async () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    await withServer({}, async (baseUrl) => {
      const prevDummy = process.env.GEMINI_API_KEY;
      process.env.GEMINI_API_KEY = 'dummy-key-for-validation';

      const unsupportedMime = await fetch(`${baseUrl}/api/gemini/analyze-frame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        }),
      });
      assert.equal(unsupportedMime.status, 400);

      const oversizedPayload = await fetch(`${baseUrl}/api/gemini/analyze-frame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: `data:image/jpeg;base64,${'A'.repeat(7_000_020)}`,
        }),
      });
      assert.equal(oversizedPayload.status, 413);

      const emptyAssistant = await fetch(`${baseUrl}/api/gemini/assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: '   ' }),
      });
      assert.equal(emptyAssistant.status, 400);

      if (prevDummy === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevDummy;

      delete process.env.GEMINI_API_KEY;
      const missingKeyAssistant = await fetch(`${baseUrl}/api/gemini/assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'How does RFC-9402 work?' }),
      });
      assert.equal(missingKeyAssistant.status, 503);
    });
  } finally {
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
  }
});

test('API rate limiter returns 429 with Retry-After once ceiling is exceeded', async () => {
  await withServer({ rateLimiter: { maxRequests: 2, windowMs: 60_000 } }, async (baseUrl) => {
    const r1 = await fetch(`${baseUrl}/api/missing-1`);
    const r2 = await fetch(`${baseUrl}/api/missing-2`);
    const r3 = await fetch(`${baseUrl}/api/missing-3`);
    assert.equal(r1.status, 404);
    assert.equal(r2.status, 404);
    assert.equal(r3.status, 429);
    assert.ok(Number(r3.headers.get('retry-after')) >= 1);
    const body = (await r3.json()) as { error?: string };
    assert.match(body.error || '', /Rate limit exceeded/);
  });
});

test('Server disables x-powered-by and returns clean JSON errors for malformed or oversized non-image payloads', async () => {
  await withServer({}, async (baseUrl) => {
    const badJsonRes = await fetch(`${baseUrl}/api/venue/pilot-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"venueName": broken',
    });
    assert.equal(badJsonRes.status, 400);
    assert.equal(badJsonRes.headers.get('x-powered-by'), null);
    assert.match(badJsonRes.headers.get('content-type') || '', /application\/json/);
    const badJsonBody = (await badJsonRes.json()) as { error?: string };
    assert.equal(badJsonBody.error, 'Invalid JSON payload.');

    // Non-image route enforces tight 256 KB ceiling
    const bigNonImageRes = await fetch(`${baseUrl}/api/venue/pilot-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ venueName: 'Test Hall', notes: 'x'.repeat(300_000) }),
    });
    assert.equal(bigNonImageRes.status, 413);
    assert.match(bigNonImageRes.headers.get('content-type') || '', /application\/json/);
    const bigBody = (await bigNonImageRes.json()) as { error?: string };
    assert.match(bigBody.error || '', /exceeds allowed size limit/);
  });
});

test('Outreach and venue routes strip CRLF control characters and emit crypto SHA-256 receipts', async () => {
  const prevResend = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;

  try {
    await withServer({}, async (baseUrl) => {
      const venueRes = await fetch(`${baseUrl}/api/venue/pilot-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venueName: 'North Hall\r\nBcc: evil@attacker.test',
          contactName: 'Sam\nInjected',
          contactEmail: 'sam@northhall.org',
        }),
      });
      assert.equal(venueRes.status, 200);
      const venueData = (await venueRes.json()) as { pilotRefId: string; rfqSummary: string };
      assert.match(venueData.pilotRefId, /^PILOT-[A-Z0-9]+-[A-F0-9]{6}$/);
      assert.equal(venueData.rfqSummary.includes('North Hall\r'), false);

      const outreachRes = await fetch(`${baseUrl}/api/outreach/send-presentation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: 'panel@standards.example',
          targetName: 'Standards Board',
          emailSubject: 'RFC-9402 Proposal\r\nX-Injected: 1',
          emailBody: 'Please review the live verifier.',
        }),
      });
      assert.equal(outreachRes.status, 200);
      const outreachData = (await outreachRes.json()) as {
        dispatchId: string;
        cryptographicReceipt: string;
      };
      assert.match(outreachData.dispatchId, /^DISPATCH-[A-Z0-9]+-[A-F0-9]{8}$/);
      assert.match(outreachData.cryptographicReceipt, /^RFC9402-OUTREACH-[A-F0-9]{24}$/);
    });
  } finally {
    if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
  }
});

test('Rate limiter enforces maxEntries cap without crashing under rotating IPs', async () => {
  await withServer({ rateLimiter: { maxRequests: 1, maxEntries: 2, windowMs: 60_000 } }, async (baseUrl) => {
    const r1 = await fetch(`${baseUrl}/api/m1`, { headers: { 'X-Forwarded-For': '203.0.113.1' } });
    const r2 = await fetch(`${baseUrl}/api/m2`, { headers: { 'X-Forwarded-For': '203.0.113.2' } });
    const r3 = await fetch(`${baseUrl}/api/m3`, { headers: { 'X-Forwarded-For': '203.0.113.3' } });
    assert.equal(r1.status, 404);
    assert.equal(r2.status, 404);
    assert.equal(r3.status, 404);

    // 203.0.113.3 is still tracked (capped at 2) so a second hit returns 429
    const r3Blocked = await fetch(`${baseUrl}/api/m3`, { headers: { 'X-Forwarded-For': '203.0.113.3' } });
    assert.equal(r3Blocked.status, 429);
  });
});

test('Production mode emits tailored CSP, Referrer-Policy, and Permissions-Policy headers', async () => {
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    await withServer({}, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      const csp = res.headers.get('content-security-policy') || '';
      assert.match(csp, /default-src 'self'/);
      assert.match(csp, /object-src 'none'/);
      assert.match(csp, /worker-src 'self' blob:/);
      assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.match(res.headers.get('permissions-policy') || '', /camera=\(self\)/);
      assert.match(res.headers.get('permissions-policy') || '', /payment=\(\)/);
    });
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
  }
});

test('Standalone CSP mode emits per-request script nonce and frame-ancestors self', async () => {
  const { injectCspNonce } = await import('../server/app');
  const prevEnv = process.env.NODE_ENV;
  const prevStandalone = process.env.STANDALONE_CSP;
  process.env.NODE_ENV = 'production';
  process.env.STANDALONE_CSP = 'true';
  try {
    await withServer({}, async (baseUrl) => {
      const r1 = await fetch(`${baseUrl}/api/health`);
      const r2 = await fetch(`${baseUrl}/api/health`);
      const csp1 = r1.headers.get('content-security-policy') || '';
      const csp2 = r2.headers.get('content-security-policy') || '';
      assert.match(csp1, /frame-ancestors 'self'/);
      assert.match(csp1, /script-src 'self' 'nonce-[A-Za-z0-9+/=]+'/);
      const scriptSrc = csp1.split(';').find((d) => d.trim().startsWith('script-src')) || '';
      assert.equal(scriptSrc.includes("'unsafe-inline'"), false);
      assert.notEqual(csp1, csp2);
    });

    const sampleHtml = '<script type="application/ld+json">{}</script><script type="module" src="/a.js"></script>';
    const injected = injectCspNonce(sampleHtml, 'TESTNONCE123==');
    assert.equal(
      injected,
      '<script nonce="TESTNONCE123==" type="application/ld+json">{}</script><script type="module" src="/a.js"></script>'
    );
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
    if (prevStandalone === undefined) delete process.env.STANDALONE_CSP;
    else process.env.STANDALONE_CSP = prevStandalone;
  }
});
