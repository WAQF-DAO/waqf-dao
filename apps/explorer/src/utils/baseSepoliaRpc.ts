/**
 * Dependency-free Ethereum Keccak-256, ABI codec, and JSON-RPC 2.0 client
 * for reading live Base Sepolia (Chain 84532) state directly from the browser.
 */

export interface BaseSepoliaTelemetry {
  rpcUrl: string;
  chainId: number;
  chainIdMatches: boolean;
  blockNumber: number;
  gasPriceWei: bigint;
  deployerBalanceWei: bigint;
  latencyMs: number;
  fetchedAtIso: string;
}

export interface OnChainAuditEpoch {
  periodCode: string;
  merkleRoot: string;
  totalAssetsIdr: bigint;
  tempWaqfLiabilitiesIdr: bigint;
  netAssetsIdr: bigint;
  sroiRatioBps: bigint;
  odooDbHash: string;
  timestamp: number;
  notarizer: string;
}

export interface AuditRegistryInspection {
  address: string;
  hasCode: boolean;
  epochCount: number;
  latestEpoch: OnChainAuditEpoch | null;
  matchesGenesisRoot: boolean | null;
}

export interface PrincipalVaultInspection {
  address: string;
  hasCode: boolean;
  poolCount: number;
  totalAssets: bigint;
  tempWaqfLiabilities: bigint;
  netAssets: bigint;
}

const KECCAK_RC: readonly bigint[] = [
  0x0000000000000001n,
  0x0000000000008082n,
  0x800000000000808an,
  0x8000000080008000n,
  0x000000000000808bn,
  0x0000000080000001n,
  0x8000000080008081n,
  0x8000000000008009n,
  0x000000000000008an,
  0x0000000000000088n,
  0x0000000080008009n,
  0x000000008000000an,
  0x000000008000808bn,
  0x800000000000008bn,
  0x8000000000008089n,
  0x8000000000008003n,
  0x8000000000008002n,
  0x8000000000000080n,
  0x000000000000800an,
  0x800000008000000an,
  0x8000000080008081n,
  0x8000000000008080n,
  0x0000000080000001n,
  0x8000000080008008n,
];

const KECCAK_ROTC: readonly number[] = [
  1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 2, 14, 27, 41, 56, 8, 25, 43, 62, 18, 39, 61, 20, 44,
];

const KECCAK_PILN: readonly number[] = [
  10, 7, 11, 17, 18, 3, 5, 16, 8, 21, 24, 4, 15, 23, 19, 13, 12, 2, 20, 14, 22, 9, 6, 1,
];

const U64_MASK = 0xffffffffffffffffn;
const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder();

function rotl64(x: bigint, n: number): bigint {
  const shift = BigInt(n);
  if (shift === 0n) return x & U64_MASK;
  return ((x << shift) | (x >> (64n - shift))) & U64_MASK;
}

function keccakF1600(state: BigUint64Array): void {
  const bc = new BigUint64Array(5);

  for (let round = 0; round < 24; round++) {
    // Theta
    for (let i = 0; i < 5; i++) {
      bc[i] =
        state[i] ^
        state[i + 5] ^
        state[i + 10] ^
        state[i + 15] ^
        state[i + 20];
    }
    for (let i = 0; i < 5; i++) {
      const t = bc[(i + 4) % 5] ^ rotl64(bc[(i + 1) % 5], 1);
      for (let j = 0; j < 25; j += 5) {
        state[j + i] = (state[j + i] ^ t) & U64_MASK;
      }
    }

    // Rho + Pi
    let t = state[1];
    for (let i = 0; i < 24; i++) {
      const j = KECCAK_PILN[i];
      bc[0] = state[j];
      state[j] = rotl64(t, KECCAK_ROTC[i]);
      t = bc[0];
    }

    // Chi
    for (let j = 0; j < 25; j += 5) {
      for (let i = 0; i < 5; i++) {
        bc[i] = state[j + i];
      }
      for (let i = 0; i < 5; i++) {
        state[j + i] = (bc[i] ^ ((~bc[(i + 1) % 5] & U64_MASK) & bc[(i + 2) % 5])) & U64_MASK;
      }
    }

    // Iota
    state[0] = (state[0] ^ KECCAK_RC[round]) & U64_MASK;
  }
}

export function keccak256Bytes(data: Uint8Array): Uint8Array {
  const rate = 136; // 1088 bits
  const state = new BigUint64Array(25);
  const block = new Uint8Array(rate);

  let offset = 0;
  while (offset + rate <= data.length) {
    for (let i = 0; i < rate; i += 8) {
      const laneIdx = i >> 3;
      const word =
        BigInt(data[offset + i]) |
        (BigInt(data[offset + i + 1]) << 8n) |
        (BigInt(data[offset + i + 2]) << 16n) |
        (BigInt(data[offset + i + 3]) << 24n) |
        (BigInt(data[offset + i + 4]) << 32n) |
        (BigInt(data[offset + i + 5]) << 40n) |
        (BigInt(data[offset + i + 6]) << 48n) |
        (BigInt(data[offset + i + 7]) << 56n);
      state[laneIdx] ^= word;
    }
    keccakF1600(state);
    offset += rate;
  }

  block.fill(0);
  const remaining = data.length - offset;
  if (remaining > 0) {
    block.set(data.subarray(offset));
  }
  // Original Keccak-256 domain separation (0x01) + pad10*1 (0x80 at end of rate block)
  block[remaining] ^= 0x01;
  block[rate - 1] ^= 0x80;

  for (let i = 0; i < rate; i += 8) {
    const laneIdx = i >> 3;
    const word =
      BigInt(block[i]) |
      (BigInt(block[i + 1]) << 8n) |
      (BigInt(block[i + 2]) << 16n) |
      (BigInt(block[i + 3]) << 24n) |
      (BigInt(block[i + 4]) << 32n) |
      (BigInt(block[i + 5]) << 40n) |
      (BigInt(block[i + 6]) << 48n) |
      (BigInt(block[i + 7]) << 56n);
    state[laneIdx] ^= word;
  }
  keccakF1600(state);

  const out = new Uint8Array(32);
  for (let i = 0; i < 4; i++) {
    const lane = state[i];
    for (let b = 0; b < 8; b++) {
      out[i * 8 + b] = Number((lane >> BigInt(b * 8)) & 0xffn);
    }
  }
  return out;
}

export function keccak256Hex(utf8: string): string {
  const digest = keccak256Bytes(utf8Encoder.encode(utf8));
  let hex = '0x';
  for (let i = 0; i < digest.length; i++) {
    hex += digest[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function functionSelector(signature: string): string {
  return keccak256Hex(signature).slice(0, 10);
}

export function isValidEvmAddress(address: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(address.trim());
}

export function encodeUint256(value: bigint | number): string {
  const n = typeof value === 'bigint' ? value : BigInt(Math.trunc(value));
  if (n < 0n || n >= 1n << 256n) {
    throw new Error(`uint256 out of range: ${value}`);
  }
  return n.toString(16).padStart(64, '0');
}

export function encodeBytes32(hex: string): string {
  const clean = hex.trim().toLowerCase().replace(/^0x/, '');
  if (!/^[0-9a-f]{64}$/.test(clean)) {
    throw new Error(`Invalid bytes32 hex value: "${hex}"`);
  }
  return clean;
}

export function encodeGetEpochCall(epochId: number): string {
  return functionSelector('getEpoch(uint256)') + encodeUint256(epochId);
}

export function encodeVerifyNotarizedLeafCall(
  epochId: number,
  leafHex: string,
  proofHex: string[],
): string {
  const selector = functionSelector('verifyNotarizedLeaf(uint256,bytes32,bytes32[])');
  const headEpoch = encodeUint256(epochId);
  const headLeaf = encodeBytes32(leafHex);
  const headProofOffset = encodeUint256(3 * 32); // 0x60
  const tailLen = encodeUint256(proofHex.length);
  const tailItems = proofHex.map(encodeBytes32).join('');
  return selector + headEpoch + headLeaf + headProofOffset + tailLen + tailItems;
}

function strip0x(hex: string): string {
  return hex.trim().toLowerCase().replace(/^0x/, '');
}

function readWordBigInt(cleanHex: string, byteOffset: number): bigint {
  const charOffset = byteOffset * 2;
  if (cleanHex.length < charOffset + 64) {
    throw new Error(`ABI payload too short at byte offset ${byteOffset}`);
  }
  return BigInt('0x' + cleanHex.slice(charOffset, charOffset + 64));
}

function readWordHex32(cleanHex: string, byteOffset: number): string {
  const charOffset = byteOffset * 2;
  if (cleanHex.length < charOffset + 64) {
    throw new Error(`ABI payload too short at byte offset ${byteOffset}`);
  }
  return '0x' + cleanHex.slice(charOffset, charOffset + 64);
}

export function decodeUint256(hexResult: string): bigint {
  const clean = strip0x(hexResult);
  if (!clean) return 0n;
  return readWordBigInt(clean, 0);
}

export function decodeBool(hexResult: string): boolean {
  return decodeUint256(hexResult) !== 0n;
}

export function decodePsak412Balances(hexResult: string): {
  totalAssets: bigint;
  tempWaqfLiabilities: bigint;
  netAssets: bigint;
} {
  const clean = strip0x(hexResult);
  return {
    totalAssets: readWordBigInt(clean, 0),
    tempWaqfLiabilities: readWordBigInt(clean, 32),
    netAssets: readWordBigInt(clean, 64),
  };
}

export function decodeAuditEpoch(hexResult: string): OnChainAuditEpoch {
  const clean = strip0x(hexResult);
  if (clean.length < 10 * 64) {
    throw new Error('AuditEpoch ABI payload is shorter than expected.');
  }
  // Solidity wraps returned struct containing dynamic string with an outer offset (usually 0x20).
  const structStartByte = Number(readWordBigInt(clean, 0));
  const periodOffsetRel = Number(readWordBigInt(clean, structStartByte));
  const merkleRoot = readWordHex32(clean, structStartByte + 32);
  const totalAssetsIdr = readWordBigInt(clean, structStartByte + 64);
  const tempWaqfLiabilitiesIdr = readWordBigInt(clean, structStartByte + 96);
  const netAssetsIdr = readWordBigInt(clean, structStartByte + 128);
  const sroiRatioBps = readWordBigInt(clean, structStartByte + 160);
  const odooDbHash = readWordHex32(clean, structStartByte + 192);
  const timestamp = Number(readWordBigInt(clean, structStartByte + 224));
  const notarizerWord = readWordHex32(clean, structStartByte + 256);
  const notarizer = '0x' + notarizerWord.slice(-40);

  const strLenByte = structStartByte + periodOffsetRel;
  const strByteLen = Number(readWordBigInt(clean, strLenByte));
  const strDataStartChar = (strLenByte + 32) * 2;
  const strHex = clean.slice(strDataStartChar, strDataStartChar + strByteLen * 2);
  const strBytes = new Uint8Array(strByteLen);
  for (let i = 0; i < strByteLen; i++) {
    strBytes[i] = parseInt(strHex.slice(i * 2, i * 2 + 2), 16);
  }
  const periodCode = utf8Decoder.decode(strBytes);

  return {
    periodCode,
    merkleRoot,
    totalAssetsIdr,
    tempWaqfLiabilitiesIdr,
    netAssetsIdr,
    sroiRatioBps,
    odooDbHash,
    timestamp,
    notarizer,
  };
}

export function formatWeiToEth(wei: bigint, decimals = 6): string {
  const neg = wei < 0n;
  const abs = neg ? -wei : wei;
  const whole = abs / 1_000_000_000_000_000_000n;
  const rem = abs % 1_000_000_000_000_000_000n;
  if (decimals <= 0) {
    return `${neg ? '-' : ''}${whole.toString()}`;
  }
  const fracStr = rem.toString().padStart(18, '0').slice(0, decimals);
  return `${neg ? '-' : ''}${whole.toString()}.${fracStr}`;
}

export function formatWeiToGwei(wei: bigint, decimals = 3): string {
  const whole = wei / 1_000_000_000n;
  const rem = wei % 1_000_000_000n;
  if (decimals <= 0) return whole.toString();
  const fracStr = rem.toString().padStart(9, '0').slice(0, decimals);
  return `${whole.toString()}.${fracStr}`;
}

export async function rpcCall<T = string>(
  rpcUrl: string,
  method: string,
  params: unknown[] = [],
  timeoutMs = 8000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`RPC HTTP ${res.status} (${res.statusText})`);
    }
    const json = (await res.json()) as {
      result?: T;
      error?: { code?: number; message?: string };
    };
    if (json.error) {
      throw new Error(`RPC error ${json.error.code ?? ''}: ${json.error.message ?? 'Unknown'}`);
    }
    if (json.result === undefined) {
      throw new Error(`RPC returned empty result for ${method}`);
    }
    return json.result;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchBaseSepoliaTelemetry(
  rpcUrl: string,
  deployerAddress: string,
): Promise<BaseSepoliaTelemetry> {
  if (!isValidEvmAddress(deployerAddress)) {
    throw new Error(`Invalid deployer address: ${deployerAddress}`);
  }
  const t0 = Date.now();
  const [chainHex, blockHex, gasHex, balanceHex] = await Promise.all([
    rpcCall<string>(rpcUrl, 'eth_chainId', []),
    rpcCall<string>(rpcUrl, 'eth_blockNumber', []),
    rpcCall<string>(rpcUrl, 'eth_gasPrice', []),
    rpcCall<string>(rpcUrl, 'eth_getBalance', [deployerAddress, 'latest']),
  ]);
  const latencyMs = Math.max(1, Date.now() - t0);
  const chainId = Number(BigInt(chainHex));

  return {
    rpcUrl,
    chainId,
    chainIdMatches: chainId === 84532,
    blockNumber: Number(BigInt(blockHex)),
    gasPriceWei: BigInt(gasHex),
    deployerBalanceWei: BigInt(balanceHex),
    latencyMs,
    fetchedAtIso: new Date().toISOString(),
  };
}

export async function inspectAuditRegistryOnChain(
  rpcUrl: string,
  registryAddress: string,
  expectedGenesisRoot?: string,
): Promise<AuditRegistryInspection> {
  if (!isValidEvmAddress(registryAddress)) {
    throw new Error(`Invalid WaqfAuditRegistry address: ${registryAddress}`);
  }
  const code = await rpcCall<string>(rpcUrl, 'eth_getCode', [registryAddress, 'latest']);
  const hasCode = code !== '0x' && code.length > 2;
  if (!hasCode) {
    return {
      address: registryAddress,
      hasCode: false,
      epochCount: 0,
      latestEpoch: null,
      matchesGenesisRoot: null,
    };
  }

  const countHex = await rpcCall<string>(rpcUrl, 'eth_call', [
    { to: registryAddress, data: functionSelector('epochCount()') },
    'latest',
  ]);
  const epochCount = Number(decodeUint256(countHex));
  if (epochCount === 0) {
    return {
      address: registryAddress,
      hasCode: true,
      epochCount: 0,
      latestEpoch: null,
      matchesGenesisRoot: null,
    };
  }

  const epochHex = await rpcCall<string>(rpcUrl, 'eth_call', [
    { to: registryAddress, data: encodeGetEpochCall(0) },
    'latest',
  ]);
  const latestEpoch = decodeAuditEpoch(epochHex);
  const matchesGenesisRoot = expectedGenesisRoot
    ? latestEpoch.merkleRoot.toLowerCase() === expectedGenesisRoot.trim().toLowerCase()
    : null;

  return {
    address: registryAddress,
    hasCode: true,
    epochCount,
    latestEpoch,
    matchesGenesisRoot,
  };
}

export async function verifyLeafOnChain(
  rpcUrl: string,
  registryAddress: string,
  epochId: number,
  leafHex: string,
  proofHex: string[],
): Promise<boolean> {
  if (!isValidEvmAddress(registryAddress)) {
    throw new Error(`Invalid WaqfAuditRegistry address: ${registryAddress}`);
  }
  const data = encodeVerifyNotarizedLeafCall(epochId, leafHex, proofHex);
  const res = await rpcCall<string>(rpcUrl, 'eth_call', [
    { to: registryAddress, data },
    'latest',
  ]);
  return decodeBool(res);
}

export async function inspectPrincipalVaultOnChain(
  rpcUrl: string,
  vaultAddress: string,
): Promise<PrincipalVaultInspection> {
  if (!isValidEvmAddress(vaultAddress)) {
    throw new Error(`Invalid WaqfPrincipalVault address: ${vaultAddress}`);
  }
  const code = await rpcCall<string>(rpcUrl, 'eth_getCode', [vaultAddress, 'latest']);
  const hasCode = code !== '0x' && code.length > 2;
  if (!hasCode) {
    return {
      address: vaultAddress,
      hasCode: false,
      poolCount: 0,
      totalAssets: 0n,
      tempWaqfLiabilities: 0n,
      netAssets: 0n,
    };
  }

  const [poolCountHex, balancesHex] = await Promise.all([
    rpcCall<string>(rpcUrl, 'eth_call', [
      { to: vaultAddress, data: functionSelector('poolCount()') },
      'latest',
    ]),
    rpcCall<string>(rpcUrl, 'eth_call', [
      { to: vaultAddress, data: functionSelector('getPSAK412Balances()') },
      'latest',
    ]),
  ]);

  const balances = decodePsak412Balances(balancesHex);
  return {
    address: vaultAddress,
    hasCode: true,
    poolCount: Number(decodeUint256(poolCountHex)),
    totalAssets: balances.totalAssets,
    tempWaqfLiabilities: balances.tempWaqfLiabilities,
    netAssets: balances.netAssets,
  };
}
