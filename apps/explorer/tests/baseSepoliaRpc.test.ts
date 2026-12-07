import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  decodeAuditEpoch,
  decodeBool,
  decodePsak412Balances,
  decodeUint256,
  encodeBytes32,
  encodeGetEpochCall,
  encodeUint256,
  encodeVerifyNotarizedLeafCall,
  formatWeiToEth,
  functionSelector,
  keccak256Hex,
} from '../src/utils/baseSepoliaRpc.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const EXPLORER_ROOT = path.resolve(TEST_DIR, '..');
const REPO_ROOT = path.resolve(EXPLORER_ROOT, '..', '..');

test('keccak256Hex and functionSelector match canonical Ethereum ABI vectors', () => {
  assert.equal(
    keccak256Hex(''),
    '0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470',
  );
  assert.equal(functionSelector('balanceOf(address)'), '0x70a08231');
  assert.equal(functionSelector('transfer(address,uint256)'), '0xa9059cbb');
});

test('ABI encoders produce exact calldata for getEpoch and verifyNotarizedLeaf', () => {
  const getEpoch0 = encodeGetEpochCall(0);
  assert.equal(getEpoch0, functionSelector('getEpoch(uint256)') + encodeUint256(0));
  assert.equal(getEpoch0.length, 2 + 8 + 64);

  const leaf = '0x' + 'aa'.repeat(32);
  const sib0 = '0x' + 'bb'.repeat(32);
  const sib1 = '0x' + 'cc'.repeat(32);
  const verifyCall = encodeVerifyNotarizedLeafCall(0, leaf, [sib0, sib1]);
  const expectedSelector = functionSelector('verifyNotarizedLeaf(uint256,bytes32,bytes32[])');
  assert.equal(verifyCall.slice(0, 10), expectedSelector);

  const body = verifyCall.slice(10);
  // 3 head slots (epochId, leaf, offset=0x60) + length (2) + 2 siblings = 6 * 64 chars
  assert.equal(body.length, 6 * 64);
  assert.equal(body.slice(0, 64), encodeUint256(0));
  assert.equal(body.slice(64, 128), encodeBytes32(leaf));
  assert.equal(body.slice(128, 192), encodeUint256(96));
  assert.equal(body.slice(192, 256), encodeUint256(2));
  assert.equal(body.slice(256, 320), encodeBytes32(sib0));
  assert.equal(body.slice(320, 384), encodeBytes32(sib1));
});

test('decodeAuditEpoch, decodePsak412Balances, decodeUint256, decodeBool & formatWeiToEth decode accurately', () => {
  const merkleRoot = '0x8847ae1a98d62b44dbbfe44900cce0620b7e13914d9bd509d3d694f8fb3921cc';
  const odooDbHash = '0x3c2e57688df33a7b3722edc808a0e52838b1bdd0d8b5119803aa2a4601d55868';
  const notarizer = '0x4d95c86b6d5619d8097be64ae3eebdcbf28e3650'.slice(0, 42);
  const periodBytes = Buffer.from('2026-11', 'utf8');
  const periodHexPadded = periodBytes.toString('hex').padEnd(64, '0');

  const syntheticEpochHex =
    '0x' +
    encodeUint256(32) + // outer struct pointer (0x20)
    encodeUint256(9 * 32) + // periodCode offset relative to struct start (288 bytes)
    encodeBytes32(merkleRoot) +
    encodeUint256(1_404_880_000n) +
    encodeUint256(63_000_000n) +
    encodeUint256(1_341_880_000n) +
    encodeUint256(41_100n) +
    encodeBytes32(odooDbHash) +
    encodeUint256(1_795_000_000n) +
    notarizer.slice(2).padStart(64, '0') +
    encodeUint256(periodBytes.length) +
    periodHexPadded;

  const decoded = decodeAuditEpoch(syntheticEpochHex);
  assert.equal(decoded.periodCode, '2026-11');
  assert.equal(decoded.merkleRoot, merkleRoot);
  assert.equal(decoded.totalAssetsIdr, 1_404_880_000n);
  assert.equal(decoded.tempWaqfLiabilitiesIdr, 63_000_000n);
  assert.equal(decoded.netAssetsIdr, 1_341_880_000n);
  assert.equal(decoded.sroiRatioBps, 41_100n);
  assert.equal(decoded.odooDbHash, odooDbHash);
  assert.equal(decoded.timestamp, 1_795_000_000);
  assert.equal(decoded.notarizer, notarizer);

  const balancesHex =
    '0x' + encodeUint256(1_404_880_000n) + encodeUint256(63_000_000n) + encodeUint256(1_341_880_000n);
  const balances = decodePsak412Balances(balancesHex);
  assert.equal(balances.totalAssets, 1_404_880_000n);
  assert.equal(balances.tempWaqfLiabilities, 63_000_000n);
  assert.equal(balances.netAssets, 1_341_880_000n);

  assert.equal(decodeUint256('0x' + encodeUint256(5n)), 5n);
  assert.equal(decodeBool('0x' + encodeUint256(1n)), true);
  assert.equal(decodeBool('0x' + encodeUint256(0n)), false);
  assert.equal(formatWeiToEth(500_000_000_000_000n, 6), '0.000500');
  assert.equal(formatWeiToEth(0n, 6), '0.000000');
});

test('explorer baseSepoliaManifest.json matches deployments/base-sepolia.json byte-for-byte', () => {
  const rootManifest = fs.readFileSync(
    path.join(REPO_ROOT, 'deployments/base-sepolia.json'),
    'utf8',
  );
  const explorerManifest = fs.readFileSync(
    path.join(EXPLORER_ROOT, 'src/data/baseSepoliaManifest.json'),
    'utf8',
  );
  assert.equal(explorerManifest, rootManifest);
});
