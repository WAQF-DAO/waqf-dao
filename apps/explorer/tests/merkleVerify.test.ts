import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { GENESIS_POOLS } from '../src/data/genesisData.ts';
import { GENESIS_EPOCH_2026_11 } from '../src/data/genesisEpoch202611.ts';
import {
  encodeVerifyNotarizedLeafCalldata,
  functionSelector,
  keccak256Hex,
} from '../src/utils/evmRpc.ts';
import {
  computeLeafHash,
  computeMerkleRoot,
  generateInclusionProof,
  hashPair,
  tracePayloadVerification,
  verifyInclusionProof,
} from '../src/utils/merkleVerify.ts';

function refSha256(buf: Buffer): Buffer {
  return createHash('sha256').update(buf).digest();
}

function refLeaf(payload: string): string {
  const inner = refSha256(Buffer.from(payload, 'utf8'));
  const leaf = refSha256(Buffer.concat([Buffer.from([0x00]), inner]));
  return `0x${leaf.toString('hex')}`;
}

function refHashPair(aHex: string, bHex: string): string {
  const a = Buffer.from(aHex.replace(/^0x/, ''), 'hex');
  const b = Buffer.from(bHex.replace(/^0x/, ''), 'hex');
  const [left, right] = Buffer.compare(a, b) <= 0 ? [a, b] : [b, a];
  const parent = refSha256(Buffer.concat([Buffer.from([0x01]), left, right]));
  return `0x${parent.toString('hex')}`;
}

test('computeLeafHash matches domain-separated 0x00 || sha256(utf8)', async () => {
  const payloads = [
    '{"doc":"AIW-YAPI-2026-001","amount_idr":532400000}',
    'unicode-wakaf-produktif-✓',
    '',
  ];
  for (const p of payloads) {
    assert.equal(await computeLeafHash(p), refLeaf(p));
  }
});

test('hashPair sorts raw 32-byte digests lexicographically with 0x01 prefix', async () => {
  const a = await computeLeafHash('alpha');
  const b = await computeLeafHash('beta');
  assert.equal(await hashPair(a, b), refHashPair(a, b));
  assert.equal(await hashPair(b, a), refHashPair(a, b));
  assert.equal(await hashPair(a, b), await hashPair(b, a));
});

test('5-leaf odd-node Merkle tree promotes unpaired node unchanged and verifies all indices', async () => {
  const payloads = ['leaf-0', 'leaf-1', 'leaf-2', 'leaf-3', 'leaf-4'];
  const leaves = await Promise.all(payloads.map((p) => computeLeafHash(p)));

  // Manual reference for 5 leaves:
  // Level 0: [L0, L1, L2, L3, L4]
  // Level 1: [H(L0, L1), H(L2, L3), L4]  (L4 promoted unchanged)
  // Level 2: [H(H(L0, L1), H(L2, L3)), L4] (L4 promoted unchanged again)
  // Level 3: [H(H(H(L0, L1), H(L2, L3)), L4)]
  const h01 = refHashPair(leaves[0], leaves[1]);
  const h23 = refHashPair(leaves[2], leaves[3]);
  const h0123 = refHashPair(h01, h23);
  const expectedRoot = refHashPair(h0123, leaves[4]);

  const root = await computeMerkleRoot(leaves);
  assert.equal(root, expectedRoot);

  // Leaf 4 should have proof of length 1: [h0123] (skipping 2 unpaired levels!)
  const proof4 = await generateInclusionProof(leaves, 4);
  assert.deepEqual(proof4, [h0123]);

  for (let i = 0; i < leaves.length; i++) {
    const proof = await generateInclusionProof(leaves, i);
    const ok = await verifyInclusionProof(root, leaves[i], proof);
    assert.equal(ok, true, `Expected leaf ${i} to verify`);

    const tamperedLeaf = await computeLeafHash(`${payloads[i]}!`);
    const bad = await verifyInclusionProof(root, tamperedLeaf, proof);
    assert.equal(bad, false, `Expected tampered leaf ${i} to fail`);
  }
});

test('all tree sizes 1..9 verify every leaf and reject tampering', async () => {
  for (let n = 1; n <= 9; n++) {
    const payloads = Array.from({ length: n }, (_, i) => `record-${n}-${i}`);
    const leaves = await Promise.all(payloads.map((p) => computeLeafHash(p)));
    const root = await computeMerkleRoot(leaves);

    for (let i = 0; i < n; i++) {
      const proof = await generateInclusionProof(leaves, i);
      assert.equal(await verifyInclusionProof(root, leaves[i], proof), true);

      const trace = await tracePayloadVerification(root, payloads[i], proof);
      assert.equal(trace.verified, true);
      assert.equal(trace.computedRoot, root);
    }
  }
});

interface FixtureLeaf {
  index: number;
  leaf_type: string;
  canonical_json: string;
  leaf_hash: string;
  proof: string[];
}

interface GenesisFixture {
  epoch_code: string;
  merkle_root: string;
  leaf_count: number;
  pool_allocations_idr: Record<string, number>;
  psak412_metrics: {
    total_assets_idr: number;
  };
  leaves: FixtureLeaf[];
}

function loadGenesisFixture(): GenesisFixture {
  const fixturePath = resolve(
    import.meta.dirname,
    '../../../packages/oracle-bridge/fixtures/genesis_epoch_2026_11.json',
  );
  return JSON.parse(readFileSync(fixturePath, 'utf8')) as GenesisFixture;
}

test('GENESIS_EPOCH_2026_11 matches 10-leaf oracle fixture bit-for-bit and verifies via WebCrypto', async () => {
  const fixture = loadGenesisFixture();
  assert.equal(GENESIS_EPOCH_2026_11.epochCode, fixture.epoch_code);
  assert.equal(GENESIS_EPOCH_2026_11.leafCount, 10);
  assert.equal(GENESIS_EPOCH_2026_11.leaves.length, fixture.leaves.length);
  assert.equal(GENESIS_EPOCH_2026_11.merkleRoot, fixture.merkle_root);

  const computedLeaves = await Promise.all(
    GENESIS_EPOCH_2026_11.leaves.map((leaf) => computeLeafHash(leaf.canonicalJson)),
  );
  const computedRoot = await computeMerkleRoot(computedLeaves);
  assert.equal(computedRoot, fixture.merkle_root);

  for (let i = 0; i < fixture.leaves.length; i++) {
    const fLeaf = fixture.leaves[i];
    const tsLeaf = GENESIS_EPOCH_2026_11.leaves[i];
    assert.equal(tsLeaf.index, fLeaf.index);
    assert.equal(tsLeaf.leafType, fLeaf.leaf_type);
    assert.equal(tsLeaf.canonicalJson, fLeaf.canonical_json);
    assert.equal(tsLeaf.leafHash, fLeaf.leaf_hash);
    assert.equal(computedLeaves[i], fLeaf.leaf_hash);
    assert.deepEqual(tsLeaf.proof, fLeaf.proof);

    const generatedProof = await generateInclusionProof(computedLeaves, i);
    assert.deepEqual(generatedProof, fLeaf.proof);

    const trace = await tracePayloadVerification(
      fixture.merkle_root,
      tsLeaf.canonicalJson,
      tsLeaf.proof,
    );
    assert.equal(trace.verified, true);
    assert.equal(trace.computedRoot, fixture.merkle_root);

    const tampered = await tracePayloadVerification(
      fixture.merkle_root,
      `${tsLeaf.canonicalJson} `,
      tsLeaf.proof,
    );
    assert.equal(tampered.verified, false);
  }
});

test('GENESIS_POOLS allocations match Epoch 2026-11 fixture and sum to 1,404,880,000 IDR', () => {
  const fixture = loadGenesisFixture();
  assert.equal(GENESIS_POOLS.length, 5);
  let total = 0;
  for (const pool of GENESIS_POOLS) {
    assert.equal(
      pool.allocatedPrincipalIdr,
      fixture.pool_allocations_idr[pool.id],
      `Pool ${pool.id} principal allocation mismatch`,
    );
    total += pool.allocatedPrincipalIdr;
  }
  assert.equal(total, 1_404_880_000);
  assert.equal(total, fixture.psak412_metrics.total_assets_idr);
});

test('evmRpc Keccak-256 selectors and verifyNotarizedLeaf ABI calldata encoding', () => {
  assert.equal(
    keccak256Hex(''),
    '0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470',
  );
  assert.equal(functionSelector('transfer(address,uint256)'), '0xa9059cbb');

  const leaf = GENESIS_EPOCH_2026_11.leaves[0];
  const calldata = encodeVerifyNotarizedLeafCalldata(0, leaf.leafHash, leaf.proof);
  assert.ok(calldata.startsWith(functionSelector('verifyNotarizedLeaf(uint256,bytes32,bytes32[])')));
  // 4-byte selector (10 chars with 0x) + (3 head words + 1 length word + 4 proof words) * 64 chars
  assert.equal(calldata.length, 10 + (3 + 1 + leaf.proof.length) * 64);
  assert.ok(calldata.includes(leaf.leafHash.slice(2)));
});
