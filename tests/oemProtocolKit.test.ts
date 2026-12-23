import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildBbConformanceSuiteDocument,
  runBbConformanceSuite,
} from '../src/lib/bbConformanceSuite.ts';
import {
  OPEN_PROTOCOL_META,
  OPEN_SPEC_MARKDOWN,
  PATENT_PLEDGE_MARKDOWN,
  SDK_DECODER_ARTIFACTS,
  THREAT_MODEL_MATRIX,
} from '../src/data/openProtocolSpec.ts';
import { OemProtocolHubPanel } from '../src/components/techspecs/OemProtocolHubPanel.tsx';

test('BB-BLE-v1 conformance suite passes all 10 deterministic wire vectors', () => {
  const summary = runBbConformanceSuite();
  assert.equal(summary.total, 10);
  assert.equal(summary.passed, 10);
  assert.equal(summary.failed, 0);
  assert.equal(summary.allPassed, true);
});

test('production_assets/sdk artifacts match source spec, pledge, decoders, and JSON vectors', () => {
  const sdkDir = path.resolve('production_assets/sdk');
  assert.equal(fs.readFileSync(path.join(sdkDir, 'OPEN_SPEC_BB_BLE_V1.md'), 'utf8'), OPEN_SPEC_MARKDOWN);
  assert.equal(fs.readFileSync(path.join(sdkDir, 'PATENT_PLEDGE.md'), 'utf8'), PATENT_PLEDGE_MARKDOWN);

  for (const artifact of SDK_DECODER_ARTIFACTS) {
    const diskContent = fs.readFileSync(path.join(sdkDir, artifact.filename), 'utf8');
    assert.equal(diskContent, artifact.code, `Mismatch in ${artifact.filename}`);
  }

  const diskVectorsRaw = fs.readFileSync(path.join(sdkDir, 'conformance-vectors.json'), 'utf8');
  const expectedRaw = `${JSON.stringify(buildBbConformanceSuiteDocument(), null, 2)}\n`;
  assert.equal(diskVectorsRaw, expectedRaw);
});

test('Open protocol metadata honestly discloses non-IETF status and threat model covers core OEM risks', () => {
  assert.equal(OPEN_PROTOCOL_META.protocolId, 'BB-BLE-v1');
  assert.match(OPEN_PROTOCOL_META.legacyNote, /NOT an IETF RFC/i);
  const ids = new Set(THREAT_MODEL_MATRIX.map((t) => t.id));
  assert.ok(ids.has('denial-of-filming'));
  assert.ok(ids.has('child-flag-spoof'));
  assert.ok(ids.has('legal-exemptions'));
  assert.ok(ids.has('tracking-correlation'));
  assert.ok(ids.has('self-signed-trust'));
  assert.ok(ids.has('power-latency-budget'));
});

test('OemProtocolHubPanel renders BB-BLE-v1 spec, decoders, conformance controls, and threat model via SSR', () => {
  const html = renderToStaticMarkup(React.createElement(OemProtocolHubPanel));
  assert.match(html, /BB-BLE-v1/);
  assert.match(html, /RAND-Zero/);
  assert.match(html, /Zero-Allocation Reference Decoders/);
  assert.match(html, /Golden Conformance Vector Suite/);
  assert.match(html, /Threat Model/);
  assert.match(html, /not certified laboratory measurements/i);
});
