/**
 * Minimal pure-TypeScript Keccak-256 + EVM read-only JSON-RPC helper
 * for verifying WaqfAuditRegistry.sol on Base Sepolia (Chain ID 84532).
 */

import { normalizeHex } from './merkleVerify.ts';

const RC_LOW = new Uint32Array([
  0x00000001, 0x00008082, 0x0000808a, 0x80008000, 0x0000808b, 0x80000001,
  0x80008081, 0x00008009, 0x0000008a, 0x00000088, 0x80008009, 0x8000000a,
  0x8000808b, 0x0000008b, 0x00008089, 0x00008003, 0x00008002, 0x00000080,
  0x0000800a, 0x8000000a, 0x80008081, 0x00008080, 0x80000001, 0x80008008,
]);

const RC_HIGH = new Uint32Array([
  0x00000000, 0x00000000, 0x80000000, 0x80000000, 0x00000000, 0x00000000,
  0x80000000, 0x80000000, 0x00000000, 0x00000000, 0x00000000, 0x00000000,
  0x00000000, 0x80000000, 0x80000000, 0x80000000, 0x80000000, 0x80000000,
  0x00000000, 0x80000000, 0x80000000, 0x80000000, 0x00000000, 0x80000000,
]);

const ROTATIONS = [
  0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18,
  2, 61, 56, 14,
];

const PI_INDEX = [
  0, 10, 20, 5, 15, 16, 1, 11, 21, 6, 7, 17, 2, 12, 22, 23, 8, 18, 3, 13, 14, 24,
  9, 19, 4,
];

function rotl64(lo: number, hi: number, shift: number): [number, number] {
  if (shift === 0) return [lo >>> 0, hi >>> 0];
  if (shift < 32) {
    return [
      ((lo << shift) | (hi >>> (32 - shift))) >>> 0,
      ((hi << shift) | (lo >>> (32 - shift))) >>> 0,
    ];
  }
  const s = shift - 32;
  return [
    ((hi << s) | (lo >>> (32 - s))) >>> 0,
    ((lo << s) | (hi >>> (32 - s))) >>> 0,
  ];
}

function keccakF1600(state: Uint32Array): void {
  const cLo = new Uint32Array(5);
  const cHi = new Uint32Array(5);
  const dLo = new Uint32Array(5);
  const dHi = new Uint32Array(5);
  const bLo = new Uint32Array(25);
  const bHi = new Uint32Array(25);

  for (let round = 0; round < 24; round++) {
    for (let x = 0; x < 5; x++) {
      cLo[x] =
        state[x * 2] ^
        state[(x + 5) * 2] ^
        state[(x + 10) * 2] ^
        state[(x + 15) * 2] ^
        state[(x + 20) * 2];
      cHi[x] =
        state[x * 2 + 1] ^
        state[(x + 5) * 2 + 1] ^
        state[(x + 10) * 2 + 1] ^
        state[(x + 15) * 2 + 1] ^
        state[(x + 20) * 2 + 1];
    }

    for (let x = 0; x < 5; x++) {
      const prev = (x + 4) % 5;
      const next = (x + 1) % 5;
      const [rLo, rHi] = rotl64(cLo[next], cHi[next], 1);
      dLo[x] = (cLo[prev] ^ rLo) >>> 0;
      dHi[x] = (cHi[prev] ^ rHi) >>> 0;
    }

    for (let i = 0; i < 25; i++) {
      const x = i % 5;
      const lo = (state[i * 2] ^ dLo[x]) >>> 0;
      const hi = (state[i * 2 + 1] ^ dHi[x]) >>> 0;
      const [rLo, rHi] = rotl64(lo, hi, ROTATIONS[i]);
      const dest = PI_INDEX[i];
      bLo[dest] = rLo;
      bHi[dest] = rHi;
    }

    for (let y = 0; y < 5; y++) {
      const row = y * 5;
      for (let x = 0; x < 5; x++) {
        const i = row + x;
        const i1 = row + ((x + 1) % 5);
        const i2 = row + ((x + 2) % 5);
        state[i * 2] = (bLo[i] ^ (~bLo[i1] & bLo[i2])) >>> 0;
        state[i * 2 + 1] = (bHi[i] ^ (~bHi[i1] & bHi[i2])) >>> 0;
      }
    }

    state[0] = (state[0] ^ RC_LOW[round]) >>> 0;
    state[1] = (state[1] ^ RC_HIGH[round]) >>> 0;
  }
}

export function keccak256Hex(input: string | Uint8Array): string {
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const rateBytes = 136; // 1088 bits for Keccak-256
  const state = new Uint32Array(50); // 25 x 64-bit words (lo, hi)

  const blockCount = Math.floor(bytes.length / rateBytes) + 1;
  const padded = new Uint8Array(blockCount * rateBytes);
  padded.set(bytes);
  padded[bytes.length] = 0x01;
  padded[padded.length - 1] |= 0x80;

  for (let offset = 0; offset < padded.length; offset += rateBytes) {
    for (let i = 0; i < rateBytes; i += 4) {
      const word =
        (padded[offset + i] |
          (padded[offset + i + 1] << 8) |
          (padded[offset + i + 2] << 16) |
          (padded[offset + i + 3] << 24)) >>>
        0;
      state[i >> 2] = (state[i >> 2] ^ word) >>> 0;
    }
    keccakF1600(state);
  }

  let hex = '0x';
  for (let i = 0; i < 8; i++) {
    const word = state[i];
    for (let b = 0; b < 4; b++) {
      hex += ((word >>> (b * 8)) & 0xff).toString(16).padStart(2, '0');
    }
  }
  return hex;
}

export function functionSelector(signature: string): string {
  return keccak256Hex(signature).slice(0, 10);
}

export function encodeUint256Word(value: number | bigint): string {
  const bi = typeof value === 'bigint' ? value : BigInt(value);
  if (bi < 0n) {
    throw new Error('uint256 cannot be negative');
  }
  return bi.toString(16).padStart(64, '0');
}

export function encodeVerifyNotarizedLeafCalldata(
  epochId: number,
  leafHash: string,
  proof: string[],
): string {
  const selector = functionSelector('verifyNotarizedLeaf(uint256,bytes32,bytes32[])');
  const words = [
    encodeUint256Word(epochId),
    normalizeHex(leafHash).slice(2),
    encodeUint256Word(96), // 3 head words * 32 bytes
    encodeUint256Word(proof.length),
    ...proof.map((sib) => normalizeHex(sib).slice(2)),
  ];
  return `${selector}${words.join('')}`;
}

export function isValidEvmAddress(addr: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(addr.trim());
}

export interface OnChainLeafVerifyResult {
  rpcUrl: string;
  registryAddress: string;
  deployed: boolean;
  epochCount: number | null;
  leafVerifiedOnChain: boolean | null;
  error?: string;
}

async function jsonRpcCall(
  rpcUrl: string,
  method: string,
  params: unknown[],
): Promise<string> {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) {
    throw new Error(`RPC HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    result?: string;
    error?: { message?: string };
  };
  if (json.error) {
    throw new Error(json.error.message ?? 'Unknown RPC error');
  }
  return json.result ?? '0x';
}

export async function verifyLeafOnChain(params: {
  rpcUrl: string;
  registryAddress: string;
  epochId: number;
  leafHash: string;
  proof: string[];
}): Promise<OnChainLeafVerifyResult> {
  const address = params.registryAddress.trim();
  if (!isValidEvmAddress(address)) {
    return {
      rpcUrl: params.rpcUrl,
      registryAddress: address,
      deployed: false,
      epochCount: null,
      leafVerifiedOnChain: null,
      error: 'Invalid 20-byte EVM address.',
    };
  }

  try {
    const code = await jsonRpcCall(params.rpcUrl, 'eth_getCode', [address, 'latest']);
    if (!code || code === '0x' || code === '0x0') {
      return {
        rpcUrl: params.rpcUrl,
        registryAddress: address,
        deployed: false,
        epochCount: null,
        leafVerifiedOnChain: null,
        error: 'No contract bytecode deployed at this address yet.',
      };
    }

    const epochCountHex = await jsonRpcCall(params.rpcUrl, 'eth_call', [
      { to: address, data: functionSelector('epochCount()') },
      'latest',
    ]);
    const epochCount = Number(BigInt(epochCountHex));

    const calldata = encodeVerifyNotarizedLeafCalldata(
      params.epochId,
      params.leafHash,
      params.proof,
    );
    const verifyHex = await jsonRpcCall(params.rpcUrl, 'eth_call', [
      { to: address, data: calldata },
      'latest',
    ]);
    const leafVerifiedOnChain = BigInt(verifyHex) === 1n;

    return {
      rpcUrl: params.rpcUrl,
      registryAddress: address,
      deployed: true,
      epochCount,
      leafVerifiedOnChain,
    };
  } catch (err) {
    return {
      rpcUrl: params.rpcUrl,
      registryAddress: address,
      deployed: false,
      epochCount: null,
      leafVerifiedOnChain: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
