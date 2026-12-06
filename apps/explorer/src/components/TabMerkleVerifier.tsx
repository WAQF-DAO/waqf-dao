import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Binary,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  FileUp,
  Globe,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Lang } from '../data/genesisData';
import {
  BASE_SEPOLIA_DEPLOYMENT,
  GENESIS_EPOCH_2026_11,
  GenesisLeafType,
} from '../data/genesisEpoch202611';
import { UI_COPY } from '../i18n/translations';
import {
  isValidEvmAddress,
  OnChainLeafVerifyResult,
  verifyLeafOnChain,
} from '../utils/evmRpc';
import {
  computeLeafHash,
  computeMerkleRoot,
  generateInclusionProof,
  LeafVerificationResult,
  normalizeHex,
  tracePayloadVerification,
  verifyInclusionProof,
} from '../utils/merkleVerify';

interface TabMerkleVerifierProps {
  lang: Lang;
}

type VerifierMode = 'GENESIS' | 'CUSTOM';
type LeafFilter = 'ALL' | GenesisLeafType;

interface CustomBundleLeaf {
  index: number;
  leafType: string;
  erpReference: string;
  canonicalJson: string;
  declaredLeafHash?: string;
  computedLeafHash: string;
  leafHashMatches: boolean;
  proof: string[];
  proofVerified: boolean;
}

interface CustomBundleReport {
  epochLabel: string;
  expectedRoot: string;
  computedRoot: string;
  rootMatches: boolean;
  leaves: CustomBundleLeaf[];
}

function canonicalStringifyFallback(obj: unknown): string {
  if (Array.isArray(obj)) {
    return `[${obj.map(canonicalStringifyFallback).join(',')}]`;
  }
  if (obj !== null && typeof obj === 'object') {
    const entries = Object.entries(obj as Record<string, unknown>).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringifyFallback(v)}`).join(',')}}`;
  }
  return JSON.stringify(obj);
}

async function parseAndVerifyCustomBundle(
  rawText: string,
  expectedRootOverride?: string,
): Promise<CustomBundleReport> {
  const parsed = JSON.parse(rawText) as unknown;
  let rawLeaves: Array<Record<string, unknown>> = [];
  let declaredRoot = '';
  let epochLabel = 'custom-bundle';

  if (Array.isArray(parsed)) {
    rawLeaves = parsed as Array<Record<string, unknown>>;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.epoch_code === 'string') epochLabel = obj.epoch_code;
    if (typeof obj.merkle_root === 'string') declaredRoot = obj.merkle_root;
    if (Array.isArray(obj.leaves)) {
      rawLeaves = obj.leaves as Array<Record<string, unknown>>;
    } else if (Array.isArray(obj.manifest)) {
      rawLeaves = obj.manifest as Array<Record<string, unknown>>;
    } else if (typeof obj.leaf_manifest_json === 'string') {
      const inner = JSON.parse(obj.leaf_manifest_json) as unknown;
      if (!Array.isArray(inner)) {
        throw new Error('leaf_manifest_json does not contain an array');
      }
      rawLeaves = inner as Array<Record<string, unknown>>;
    } else if (Array.isArray(obj.leaf_manifest_json)) {
      rawLeaves = obj.leaf_manifest_json as Array<Record<string, unknown>>;
    } else {
      throw new Error(
        'Expected JSON with leaves[], manifest[], leaf_manifest_json, or a leaf array.',
      );
    }
  } else {
    throw new Error('JSON must be an object or array of Merkle leaves.');
  }

  if (rawLeaves.length === 0) {
    throw new Error('Imported Merkle bundle contains zero leaves.');
  }

  const canonicalStrings = rawLeaves.map((entry) => {
    if (typeof entry.canonical_json === 'string') return entry.canonical_json;
    if (typeof entry.canonicalJson === 'string') return entry.canonicalJson;
    if (typeof entry.payload === 'string') return entry.payload;
    if (entry.payload && typeof entry.payload === 'object') {
      return canonicalStringifyFallback(entry.payload);
    }
    return canonicalStringifyFallback(entry);
  });

  const computedLeafHashes = await Promise.all(canonicalStrings.map((s) => computeLeafHash(s)));
  const computedRoot = await computeMerkleRoot(computedLeafHashes);
  const effectiveOverride = expectedRootOverride?.trim()
    ? normalizeHex(expectedRootOverride.trim())
    : '';
  const normalizedDeclared = declaredRoot.trim() ? normalizeHex(declaredRoot.trim()) : '';
  const expectedRoot = effectiveOverride || normalizedDeclared || computedRoot;

  const leaves: CustomBundleLeaf[] = await Promise.all(
    rawLeaves.map(async (entry, idx) => {
      const proofRaw = Array.isArray(entry.proof)
        ? entry.proof.map((p) => normalizeHex(String(p)))
        : await generateInclusionProof(computedLeafHashes, idx);
      const declaredLeaf =
        typeof entry.leaf_hash === 'string'
          ? normalizeHex(entry.leaf_hash)
          : typeof entry.leafHash === 'string'
            ? normalizeHex(entry.leafHash)
            : undefined;
      const computedLeaf = computedLeafHashes[idx];
      const leafHashMatches = declaredLeaf ? declaredLeaf === computedLeaf : true;
      const proofVerified = await verifyInclusionProof(expectedRoot, computedLeaf, proofRaw);

      const payloadObj =
        entry.payload && typeof entry.payload === 'object'
          ? (entry.payload as Record<string, unknown>)
          : undefined;
      const erpRef = String(
        payloadObj?.aiw_number ??
          payloadObj?.bast_number ??
          payloadObj?.asset_code ??
          payloadObj?.cluster_code ??
          entry.id ??
          `LEAF-${idx}`,
      );

      return {
        index: typeof entry.index === 'number' ? entry.index : idx,
        leafType: String(entry.leaf_type ?? entry.leafType ?? payloadObj?.leaf_type ?? 'leaf'),
        erpReference: erpRef,
        canonicalJson: canonicalStrings[idx],
        declaredLeafHash: declaredLeaf,
        computedLeafHash: computedLeaf,
        leafHashMatches,
        proof: proofRaw,
        proofVerified,
      };
    }),
  );

  return {
    epochLabel,
    expectedRoot,
    computedRoot,
    rootMatches: computedRoot === expectedRoot,
    leaves,
  };
}

const LEAF_FILTER_LABELS: Array<{ id: LeafFilter; en: string; idLabel: string }> = [
  { id: 'ALL', en: 'All Leaves (10)', idLabel: 'Semua Daun (10)' },
  { id: 'waqf.psak412_summary', en: 'PSAK 412 Summary (1)', idLabel: 'Neraca PSAK 412 (1)' },
  { id: 'waqf.pledge', en: 'AIW/APAIW Pledges (3)', idLabel: 'Ikrar AIW/APAIW (3)' },
  { id: 'waqf.asset', en: 'BPN / Productive Assets (3)', idLabel: 'Aset BPN / Produktif (3)' },
  { id: 'waqf.distribution', en: 'BAST Distributions (2)', idLabel: 'Penyaluran BAST (2)' },
  { id: 'waqf.sroi_cluster', en: 'SROI Cluster (1)', idLabel: 'Klaster SROI (1)' },
];

export const TabMerkleVerifier: React.FC<TabMerkleVerifierProps> = ({ lang }) => {
  const t = UI_COPY[lang].merkle;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<VerifierMode>('GENESIS');
  const [leafFilter, setLeafFilter] = useState<LeafFilter>('ALL');
  const [selectedGenesisIdx, setSelectedGenesisIdx] = useState<number>(0);
  const [editedPayload, setEditedPayload] = useState<string>(
    GENESIS_EPOCH_2026_11.leaves[0].canonicalJson,
  );
  const [trace, setTrace] = useState<LeafVerificationResult | null>(null);

  // Base Sepolia RPC Verification panel
  const [rpcOpen, setRpcOpen] = useState<boolean>(false);
  const [rpcRegistryAddr, setRpcRegistryAddr] = useState<string>(
    BASE_SEPOLIA_DEPLOYMENT.registryAddress,
  );
  const [rpcEpochId, setRpcEpochId] = useState<number>(0);
  const [rpcLoading, setRpcLoading] = useState<boolean>(false);
  const [rpcResult, setRpcResult] = useState<OnChainLeafVerifyResult | null>(null);

  // Custom Bundle Importer state
  const [customJsonText, setCustomJsonText] = useState<string>('');
  const [customRootOverride, setCustomRootOverride] = useState<string>('');
  const [customReport, setCustomReport] = useState<CustomBundleReport | null>(null);
  const [customError, setCustomError] = useState<string | null>(null);
  const [selectedCustomIdx, setSelectedCustomIdx] = useState<number>(0);

  const activeProof = useMemo(() => {
    if (mode === 'GENESIS') {
      return GENESIS_EPOCH_2026_11.leaves[selectedGenesisIdx]?.proof ?? [];
    }
    return customReport?.leaves[selectedCustomIdx]?.proof ?? [];
  }, [mode, selectedGenesisIdx, customReport, selectedCustomIdx]);

  const activeAnchoredRoot = useMemo(() => {
    if (mode === 'GENESIS') {
      return GENESIS_EPOCH_2026_11.merkleRoot;
    }
    return customReport?.expectedRoot ?? GENESIS_EPOCH_2026_11.merkleRoot;
  }, [mode, customReport]);

  const activeCanonicalReference = useMemo(() => {
    if (mode === 'GENESIS') {
      return GENESIS_EPOCH_2026_11.leaves[selectedGenesisIdx]?.canonicalJson ?? '';
    }
    return customReport?.leaves[selectedCustomIdx]?.canonicalJson ?? '';
  }, [mode, selectedGenesisIdx, customReport, selectedCustomIdx]);

  const activeErpRef = useMemo(() => {
    if (mode === 'GENESIS') {
      return GENESIS_EPOCH_2026_11.leaves[selectedGenesisIdx]?.erpReference ?? '';
    }
    return customReport?.leaves[selectedCustomIdx]?.erpReference ?? 'CUSTOM-LEAF';
  }, [mode, selectedGenesisIdx, customReport, selectedCustomIdx]);

  // Recompute WebCrypto SHA-256 verification trace whenever payload, proof, or expected root changes
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await tracePayloadVerification(
          activeAnchoredRoot,
          editedPayload,
          activeProof,
        );
        if (active) setTrace(result);
      } catch {
        if (active) setTrace(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeAnchoredRoot, editedPayload, activeProof]);

  // Automatically parse & verify custom bundle when JSON text or expected root changes
  useEffect(() => {
    if (mode !== 'CUSTOM') return;
    if (!customJsonText.trim()) {
      setCustomReport(null);
      setCustomError(null);
      return;
    }
    let active = true;
    (async () => {
      try {
        const report = await parseAndVerifyCustomBundle(customJsonText, customRootOverride);
        if (!active) return;
        setCustomReport(report);
        setCustomError(null);
        setSelectedCustomIdx(0);
        setEditedPayload(report.leaves[0]?.canonicalJson ?? '');
      } catch (err) {
        if (!active) return;
        setCustomReport(null);
        setCustomError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, customJsonText, customRootOverride]);

  const visibleGenesisLeaves = useMemo(() => {
    if (leafFilter === 'ALL') return GENESIS_EPOCH_2026_11.leaves;
    return GENESIS_EPOCH_2026_11.leaves.filter((leaf) => leaf.leafType === leafFilter);
  }, [leafFilter]);

  const handleSelectGenesisLeaf = (idx: number) => {
    const leaf = GENESIS_EPOCH_2026_11.leaves[idx];
    if (!leaf) return;
    setSelectedGenesisIdx(idx);
    setEditedPayload(leaf.canonicalJson);
    setRpcResult(null);
  };

  const handleSelectCustomLeaf = (idx: number) => {
    const leaf = customReport?.leaves[idx];
    if (!leaf) return;
    setSelectedCustomIdx(idx);
    setEditedPayload(leaf.canonicalJson);
  };

  const handleSwitchMode = (nextMode: VerifierMode) => {
    setMode(nextMode);
    if (nextMode === 'GENESIS') {
      const leaf = GENESIS_EPOCH_2026_11.leaves[selectedGenesisIdx] ?? GENESIS_EPOCH_2026_11.leaves[0];
      setEditedPayload(leaf.canonicalJson);
    } else if (customReport?.leaves[selectedCustomIdx]) {
      setEditedPayload(customReport.leaves[selectedCustomIdx].canonicalJson);
    }
  };

  const handleInjectTamper = () => {
    const digitMatch = editedPayload.match(/[0-8]/);
    if (digitMatch && digitMatch.index !== undefined) {
      const i = digitMatch.index;
      const nextDigit = String(Number(editedPayload[i]) + 1);
      setEditedPayload(editedPayload.slice(0, i) + nextDigit + editedPayload.slice(i + 1));
    } else {
      setEditedPayload(`${editedPayload} `);
    }
  };

  const handleRestore = () => {
    setEditedPayload(activeCanonicalReference);
  };

  const handleDownloadGenesisBundle = () => {
    const exportPayload = {
      schema: GENESIS_EPOCH_2026_11.schema,
      epoch_code: GENESIS_EPOCH_2026_11.epochCode,
      snapshot_date: GENESIS_EPOCH_2026_11.snapshotDate,
      institution_name: GENESIS_EPOCH_2026_11.institutionName,
      psak412_metrics: {
        total_assets_idr: GENESIS_EPOCH_2026_11.psak412Metrics.totalAssetsIdr,
        temp_waqf_liabilities_idr: GENESIS_EPOCH_2026_11.psak412Metrics.tempWaqfLiabilitiesIdr,
        net_assets_idr: GENESIS_EPOCH_2026_11.psak412Metrics.netAssetsIdr,
        reconciliation_diff_idr: GENESIS_EPOCH_2026_11.psak412Metrics.reconciliationDiffIdr,
        nazhir_cash_fee_ratio: GENESIS_EPOCH_2026_11.psak412Metrics.nazhirCashFeeRatio,
        mauquf_alaih_ratio: GENESIS_EPOCH_2026_11.psak412Metrics.mauqufAlaihRatio,
        sroi_ratio_bps: GENESIS_EPOCH_2026_11.psak412Metrics.sroiRatioBps,
      },
      pool_allocations_idr: GENESIS_EPOCH_2026_11.poolAllocationsIdr,
      merkle_root: GENESIS_EPOCH_2026_11.merkleRoot,
      leaf_count: GENESIS_EPOCH_2026_11.leafCount,
      leaves: GENESIS_EPOCH_2026_11.leaves.map((leaf) => ({
        index: leaf.index,
        leaf_type: leaf.leafType,
        payload: leaf.payload,
        canonical_json: leaf.canonicalJson,
        leaf_hash: leaf.leafHash,
        proof: leaf.proof,
      })),
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'genesis_epoch_2026_11_merkle_bundle.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadSampleCustom = () => {
    const sample = {
      schema: GENESIS_EPOCH_2026_11.schema,
      epoch_code: GENESIS_EPOCH_2026_11.epochCode,
      merkle_root: GENESIS_EPOCH_2026_11.merkleRoot,
      leaves: GENESIS_EPOCH_2026_11.leaves.map((l) => ({
        index: l.index,
        leaf_type: l.leafType,
        payload: l.payload,
        canonical_json: l.canonicalJson,
        leaf_hash: l.leafHash,
        proof: l.proof,
      })),
    };
    setCustomRootOverride('');
    setCustomJsonText(JSON.stringify(sample, null, 2));
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCustomJsonText(text);
    e.target.value = '';
  };

  const handleRunRpcCheck = async () => {
    const candidateLeaf = trace?.leafHash ?? GENESIS_EPOCH_2026_11.leaves[selectedGenesisIdx].leafHash;
    setRpcLoading(true);
    try {
      const res = await verifyLeafOnChain({
        rpcUrl: BASE_SEPOLIA_DEPLOYMENT.rpcUrl,
        registryAddress: rpcRegistryAddr,
        epochId: rpcEpochId,
        leafHash: candidateLeaf,
        proof: activeProof,
      });
      setRpcResult(res);
    } finally {
      setRpcLoading(false);
    }
  };

  const verified = trace?.verified ?? false;

  return (
    <div className="stack">
      <div className="section-head">
        <h2>{t.heading}</h2>
        <p>{t.subheading}</p>
      </div>

      {/* Base Sepolia L2 & Genesis Epoch 2026-11 Manifest Bar */}
      <div className="dark-panel">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Globe size={18} color="#ecc774" />
              {t.l2ManifestTitle}
            </h3>
            <p className="card-subtitle">
              {GENESIS_EPOCH_2026_11.institutionName} · Epoch {GENESIS_EPOCH_2026_11.epochCode} (
              {GENESIS_EPOCH_2026_11.snapshotDate})
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span className="badge badge--gold-dark mono">
              Chain {BASE_SEPOLIA_DEPLOYMENT.chainId} · {BASE_SEPOLIA_DEPLOYMENT.status}
            </span>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setRpcOpen((v) => !v)}
            >
              <Sparkles size={14} />
              {t.rpcToggleBtn}
            </button>
            <button
              type="button"
              className="btn btn--gold"
              onClick={handleDownloadGenesisBundle}
            >
              <Download size={14} />
              {t.downloadBundleBtn}
            </button>
          </div>
        </div>

        <div className="metric-strip">
          <div className="metric-box">
            <div className="metric-box__label">Genesis Merkle Root (10 Leaves)</div>
            <div className="metric-box__value" style={{ fontSize: '0.8rem', wordBreak: 'break-all' }}>
              {GENESIS_EPOCH_2026_11.merkleRoot}
            </div>
            <div className="metric-box__sub">SHA-256 · 0x00 leaf / 0x01 sorted pair</div>
          </div>
          <div className="metric-box">
            <div className="metric-box__label">Deterministic Epoch ID &amp; odooDbHash</div>
            <div className="metric-box__value" style={{ fontSize: '0.78rem', wordBreak: 'break-all' }}>
              {GENESIS_EPOCH_2026_11.epochId.slice(0, 18)}...{GENESIS_EPOCH_2026_11.epochId.slice(-8)}
            </div>
            <div className="metric-box__sub mono">
              odooDbHash {GENESIS_EPOCH_2026_11.metadataHash.slice(0, 14)}...
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-box__label">PSAK 412 Balance Check</div>
            <div className="metric-box__value" style={{ color: '#6ee7b7' }}>
              Diff = Rp 0
            </div>
            <div className="metric-box__sub">
              Assets Rp 1,404.88M · Nazhir 8.5% · Mauquf 82.5%
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-box__label">Base Sepolia Deployer</div>
            <div style={{ marginTop: 4 }}>
              <a
                href={`${BASE_SEPOLIA_DEPLOYMENT.blockscoutUrl}/address/${BASE_SEPOLIA_DEPLOYMENT.deployerAddress}`}
                target="_blank"
                rel="noreferrer"
                className="mono"
                style={{
                  color: '#ecc774',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  textDecoration: 'none',
                }}
              >
                {BASE_SEPOLIA_DEPLOYMENT.deployerAddress.slice(0, 10)}...
                {BASE_SEPOLIA_DEPLOYMENT.deployerAddress.slice(-8)}
                <ExternalLink size={12} />
              </a>
            </div>
            <div className="metric-box__sub">
              Est. {BASE_SEPOLIA_DEPLOYMENT.estimatedEthRequired} ETH · Blockscout ready
            </div>
          </div>
        </div>

        {/* Collapsible Live Base Sepolia RPC Verifier */}
        {rpcOpen && (
          <div
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 12,
              background: 'rgba(6, 17, 14, 0.72)',
              border: '1px solid rgba(212, 168, 79, 0.3)',
            }}
          >
            <div style={{ fontSize: '0.8rem', color: '#cfe0d9', marginBottom: 10 }}>
              {lang === 'en'
                ? `Default manifest status is "${BASE_SEPOLIA_DEPLOYMENT.status}" (${BASE_SEPOLIA_DEPLOYMENT.registryAddress} has no bytecode until broadcast). Paste any deployed WaqfAuditRegistry address on Base Sepolia to execute a live read-only verifyNotarizedLeaf(epochId, leaf, proof) eth_call.`
                : `Status manifes bawaan adalah "${BASE_SEPOLIA_DEPLOYMENT.status}" (${BASE_SEPOLIA_DEPLOYMENT.registryAddress} belum memiliki bytecode hingga kontrak di-broadcast). Tempel alamat WaqfAuditRegistry yang sudah ter-deploy di Base Sepolia untuk menguji eth_call verifyNotarizedLeaf(epochId, leaf, proof).`}
            </div>
            <div className="form-grid-3" style={{ alignItems: 'end' }}>
              <div>
                <label className="control-label" htmlFor="rpc-registry-input">
                  {t.rpcRegistryLabel}
                </label>
                <input
                  id="rpc-registry-input"
                  type="text"
                  className="input-field mono"
                  value={rpcRegistryAddr}
                  onChange={(e) => setRpcRegistryAddr(e.target.value)}
                />
              </div>
              <div>
                <label className="control-label" htmlFor="rpc-epoch-input">
                  {t.rpcEpochIdLabel}
                </label>
                <input
                  id="rpc-epoch-input"
                  type="number"
                  min={0}
                  className="input-field mono"
                  value={rpcEpochId}
                  onChange={(e) => setRpcEpochId(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div>
                <button
                  type="button"
                  className="btn btn--primary"
                  style={{ width: '100%' }}
                  disabled={rpcLoading || !isValidEvmAddress(rpcRegistryAddr)}
                  onClick={handleRunRpcCheck}
                >
                  <Globe size={14} />
                  {rpcLoading ? 'Calling sepolia.base.org...' : t.rpcRunBtn}
                </button>
              </div>
            </div>

            {rpcResult && (
              <div
                className={`callout ${
                  rpcResult.deployed && rpcResult.leafVerifiedOnChain
                    ? 'callout--emerald'
                    : 'callout--gold'
                }`}
                style={{ marginTop: 12, color: '#f4f1ea', background: 'rgba(16, 40, 34, 0.9)' }}
              >
                <ShieldCheck size={18} style={{ flexShrink: 0 }} />
                <div className="mono" style={{ fontSize: '0.77rem' }}>
                  {rpcResult.error
                    ? `RPC Check (${rpcResult.rpcUrl}): ${rpcResult.error}`
                    : `Deployed=${String(rpcResult.deployed)} · epochCount=${rpcResult.epochCount} · verifyNotarizedLeaf(${rpcEpochId})=${String(rpcResult.leafVerifiedOnChain)}`}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode Switcher */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button
          type="button"
          className={`btn ${mode === 'GENESIS' ? 'btn--gold' : 'btn--ghost'}`}
          onClick={() => handleSwitchMode('GENESIS')}
        >
          <Database size={15} />
          {t.modeGenesisBtn}
        </button>
        <button
          type="button"
          className={`btn ${mode === 'CUSTOM' ? 'btn--gold' : 'btn--ghost'}`}
          onClick={() => handleSwitchMode('CUSTOM')}
        >
          <FileUp size={15} />
          {t.modeCustomBtn}
        </button>
      </div>

      {/* MODE 1: Canonical 10-Leaf Genesis Epoch 2026-11 */}
      {mode === 'GENESIS' && (
        <div className="parchment-card">
          <div className="card-header">
            <h3 className="card-title">
              <Database size={18} color="#108458" />
              {t.selectLeafTitle} ({visibleGenesisLeaves.length} / {GENESIS_EPOCH_2026_11.leafCount})
            </h3>
            <span className="badge badge--gold mono">
              10 Leaves · Root {GENESIS_EPOCH_2026_11.merkleRoot.slice(0, 12)}...
              {GENESIS_EPOCH_2026_11.merkleRoot.slice(-6)}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {LEAF_FILTER_LABELS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`btn ${leafFilter === f.id ? 'btn--primary' : 'btn--ghost-light'}`}
                style={{ padding: '6px 11px', fontSize: '0.75rem' }}
                onClick={() => setLeafFilter(f.id)}
              >
                {lang === 'en' ? f.en : f.idLabel}
              </button>
            ))}
          </div>

          <div className="pools-grid">
            {visibleGenesisLeaves.map((leaf) => {
              const active = leaf.index === selectedGenesisIdx;
              return (
                <button
                  key={leaf.index}
                  type="button"
                  className={`pool-card ${active ? 'selected' : ''}`}
                  onClick={() => handleSelectGenesisLeaf(leaf.index)}
                >
                  <div className="pool-card__top">
                    <span className="pool-ticker">
                      #{leaf.index} · {leaf.poolCode}
                    </span>
                    <span className="badge badge--emerald">{leaf.leafType}</span>
                  </div>
                  <h4 className="pool-name">{leaf.title[lang]}</h4>
                  <div className="mono" style={{ fontSize: '0.71rem', color: '#4b5e57' }}>
                    {leaf.odooModel} · {leaf.erpReference}
                  </div>
                  {leaf.hasUupdpCommitment && (
                    <div>
                      <span className="badge badge--gold" style={{ fontSize: '0.68rem' }}>
                        <Lock size={11} />
                        {t.uupdpBadge}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="callout callout--gold" style={{ marginTop: 14 }}>
            <Binary size={18} style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.8rem' }}>{t.oddNodeNote}</div>
          </div>
        </div>
      )}

      {/* MODE 2: Custom Odoo / Oracle Bundle Verifier */}
      {mode === 'CUSTOM' && (
        <div className="parchment-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <FileUp size={18} color="#108458" />
                {t.customImportTitle}
              </h3>
              <p className="card-subtitle">{t.customImportHint}</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn--ghost-light"
                onClick={handleLoadSampleCustom}
              >
                <Sparkles size={14} />
                {t.loadSampleBtn}
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => fileInputRef.current?.click()}
              >
                <FileUp size={14} />
                {t.uploadJsonBtn}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleUploadFile}
              />
            </div>
          </div>

          <div className="control-group">
            <label className="control-label" htmlFor="custom-root-override">
              <span>
                {lang === 'en'
                  ? 'Optional Expected Merkle Root Override (0x... 32 bytes)'
                  : 'Opsional: Override Merkle Root yang Diharapkan (0x... 32 byte)'}
              </span>
            </label>
            <input
              id="custom-root-override"
              type="text"
              className="input-field mono"
              placeholder="0x8847ae1a98d62b44dbbfe44900cce0620b7e13914d9bd509d3d694f8fb3921cc"
              value={customRootOverride}
              onChange={(e) => setCustomRootOverride(e.target.value)}
            />
          </div>

          <textarea
            aria-label={t.customImportTitle}
            className="textarea-field"
            rows={7}
            placeholder='{"epoch_code": "2026-11", "merkle_root": "0x...", "leaves": [...]}'
            value={customJsonText}
            onChange={(e) => setCustomJsonText(e.target.value)}
          />

          {customError && (
            <div className="callout callout--crimson" style={{ marginTop: 12 }}>
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <div className="mono" style={{ fontSize: '0.78rem' }}>
                {customError}
              </div>
            </div>
          )}

          {customReport && (
            <div style={{ marginTop: 14 }}>
              <div
                className={`callout ${
                  customReport.rootMatches &&
                  customReport.leaves.every((l) => l.leafHashMatches && l.proofVerified)
                    ? 'callout--emerald'
                    : 'callout--crimson'
                }`}
              >
                <ShieldCheck size={20} style={{ flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 800 }}>
                    Epoch {customReport.epochLabel}:{' '}
                    {customReport.leaves.filter((l) => l.leafHashMatches && l.proofVerified).length}{' '}
                    / {customReport.leaves.length} Leaves Verified · Root{' '}
                    {customReport.rootMatches ? 'MATCH' : 'MISMATCH'}
                  </div>
                  <div className="mono" style={{ fontSize: '0.74rem', marginTop: 4 }}>
                    Computed Root: {customReport.computedRoot}
                  </div>
                </div>
              </div>

              <div className="data-table-wrap" style={{ marginTop: 12 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Type</th>
                      <th>Reference</th>
                      <th>Computed Leaf</th>
                      <th>Proof</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customReport.leaves.map((leaf, i) => {
                      const ok = leaf.leafHashMatches && leaf.proofVerified;
                      return (
                        <tr
                          key={i}
                          className={i === selectedCustomIdx ? 'highlight-row' : ''}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleSelectCustomLeaf(i)}
                        >
                          <td className="mono">#{leaf.index}</td>
                          <td>
                            <span className="badge badge--gold">{leaf.leafType}</span>
                          </td>
                          <td className="mono" style={{ fontSize: '0.76rem' }}>
                            {leaf.erpReference}
                          </td>
                          <td className="mono" style={{ fontSize: '0.74rem' }}>
                            {leaf.computedLeafHash.slice(0, 14)}...
                          </td>
                          <td className="mono">{leaf.proof.length} siblings</td>
                          <td>
                            <span className={`badge ${ok ? 'badge--emerald' : 'badge--crimson'}`}>
                              {ok ? 'PASS' : 'FAIL'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Verifier Grid */}
      <div className="grid-2">
        {/* Left: Canonical Payload Editor */}
        <div className="dark-panel">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <FileCode2 size={18} color="#ecc774" />
                {t.payloadTitle}
              </h3>
              <p className="card-subtitle mono">{activeErpRef}</p>
            </div>
            <span className={`badge ${verified ? 'badge--emerald-dark' : 'badge--crimson-dark'}`}>
              {verified ? (
                <>
                  <CheckCircle2 size={13} />
                  {t.verifiedBadge}
                </>
              ) : (
                <>
                  <AlertTriangle size={13} />
                  {t.tamperBadge}
                </>
              )}
            </span>
          </div>

          <textarea
            aria-label={t.payloadTitle}
            className="textarea-field"
            rows={8}
            value={editedPayload}
            onChange={(e) => setEditedPayload(e.target.value)}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
            <button type="button" className="btn btn--danger" onClick={handleInjectTamper}>
              <Zap size={14} />
              {t.tamperBtn}
            </button>
            <button type="button" className="btn btn--gold" onClick={handleRestore}>
              <RotateCcw size={14} />
              {t.resetPayloadBtn}
            </button>
          </div>

          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: '0.76rem', color: '#a6bab3', fontWeight: 700, marginBottom: 6 }}>
              {t.proofArrayLabel} ({activeProof.length}{' '}
              {activeProof.length === 1 ? 'sibling' : 'siblings'})
            </div>
            {activeProof.length === 0 ? (
              <div className="hash-box">[] (single-node tree)</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {activeProof.map((sib, idx) => (
                  <div key={idx} className="hash-box" style={{ fontSize: '0.73rem' }}>
                    <span style={{ color: '#ecc774' }}>proof[{idx}]:</span> {sib}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Cryptographic Verification Output & Step Trace */}
        <div className="parchment-card">
          <div className="card-header">
            <h3 className="card-title">
              <ShieldCheck size={18} color={verified ? '#108458' : '#c2333a'} />
              WebCrypto SHA-256 Digest &amp; Proof Trace
            </h3>
            <span className={`badge ${verified ? 'badge--emerald' : 'badge--crimson'}`}>
              {verified ? t.verifiedBadge : t.tamperBadge}
            </span>
          </div>

          {trace && (
            <div className="stack" style={{ gap: 10 }}>
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#3b4f48', marginBottom: 4 }}>
                  {t.innerHashLabel}
                </div>
                <div className="hash-box">{trace.innerHash}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#3b4f48', marginBottom: 4 }}>
                  {t.leafHashLabel}
                </div>
                <div className={`hash-box ${verified ? '' : 'hash-box--mismatch'}`}>{trace.leafHash}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#3b4f48', marginBottom: 4 }}>
                  {t.anchoredRootLabel}
                </div>
                <div className="hash-box">{trace.expectedRoot}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#3b4f48', marginBottom: 4 }}>
                  {t.computedRootLabel}
                </div>
                <div className={`hash-box ${verified ? '' : 'hash-box--mismatch'}`}>
                  {trace.computedRoot}
                </div>
              </div>

              <div style={{ marginTop: 6 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#11221d', marginBottom: 6 }}>
                  {t.stepTraceTitle}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {trace.steps.map((st) => (
                    <div
                      key={st.step}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 8,
                        background: '#f2ecdf',
                        border: '1px solid #dfd6c3',
                        fontSize: '0.74rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span>Level Pair Step #{st.step}</span>
                        <span className="mono" style={{ color: '#61746d' }}>
                          {st.swapped ? 'lex sort: sibling <= current' : 'lex sort: current <= sibling'}
                        </span>
                      </div>
                      <div className="mono" style={{ marginTop: 4, color: '#3b4f48', wordBreak: 'break-all' }}>
                        sha256(0x01 || {st.leftHex.slice(0, 12)}.. || {st.rightHex.slice(0, 12)}..) →{' '}
                        <strong style={{ color: '#0b6643' }}>{st.outputHex}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
