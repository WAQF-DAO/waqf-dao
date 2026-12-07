import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import baseSepoliaManifestRaw from '../data/baseSepoliaManifest.json';
import { Lang } from '../data/genesisData';
import { GENESIS_EPOCH_2026_11 } from '../data/genesisEpoch202611';
import { UI_COPY } from '../i18n/translations';
import {
  AuditRegistryInspection,
  BaseSepoliaTelemetry,
  fetchBaseSepoliaTelemetry,
  formatWeiToEth,
  formatWeiToGwei,
  inspectAuditRegistryOnChain,
  inspectPrincipalVaultOnChain,
  isValidEvmAddress,
  PrincipalVaultInspection,
} from '../utils/baseSepoliaRpc';
import { formatShortHash } from '../utils/formatters';

interface DeployedContractEntry {
  address?: string;
  deployTxHash?: string;
}

interface BaseSepoliaManifest {
  network: string;
  chainId: number;
  rpcUrl: string;
  blockscoutUrl: string;
  basescanUrl: string;
  explorerUrl: string;
  status: string;
  deployerAddress: string;
  estimatedDeployGas: number;
  estimatedEthRequired: string;
  contracts: Record<string, DeployedContractEntry | undefined>;
  genesisEpoch: {
    epochLabel: string;
    merkleRoot: string;
    leafCount: number;
    notarized: boolean;
    txHash: string | null;
  };
}

const manifest = baseSepoliaManifestRaw as unknown as BaseSepoliaManifest;
const PROTOCOL_CONTRACTS: ReadonlyArray<{ name: string; roleEn: string; roleId: string }> = [
  { name: 'WaqfPrincipalVault', roleEn: "Mu'abbad & Mu'aqqat Custody", roleId: "Brankas Mu'abbad & Mu'aqqat" },
  { name: 'PSAK412WaterfallSplitter', roleEn: '40/50.5/9.5 Statutory Waterfall', roleId: 'Air Terjun 40/50,5/9,5' },
  { name: 'DigitalHisbahGovernor', roleEn: '21-Day Dual-Chamber DAO', roleId: 'DAO Hisbah Dua Kamar' },
  { name: 'WaqfIdentitySBT', roleEn: 'ERC-5192 Soulbound DID', roleId: 'DID Soulbound ERC-5192' },
  { name: 'ShariahOracle', roleEn: 'KJPP & SSB Istibdal Guard', roleId: 'Oracle KJPP & DPS Istibdal' },
  { name: 'WaqfAuditRegistry', roleEn: 'PSAK 412 Merkle Notarizer', roleId: 'Notaris Merkle PSAK 412' },
  { name: 'LocalHalalReserveToken', roleEn: 'Testnet Settlement Reserve', roleId: 'Token Cadangan Uji Testnet' },
];

const MIN_DEPLOYER_WEI = 500_000_000_000_000n; // 0.0005 ETH

interface LiveBaseSepoliaPanelProps {
  lang: Lang;
}

export const LiveBaseSepoliaPanel: React.FC<LiveBaseSepoliaPanelProps> = ({ lang }) => {
  const t = UI_COPY[lang].baseSepolia;

  const [rpcUrl, setRpcUrl] = useState<string>(manifest.rpcUrl);
  const [telemetry, setTelemetry] = useState<BaseSepoliaTelemetry | null>(null);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [loadingTelemetry, setLoadingTelemetry] = useState<boolean>(false);

  const defaultRegistryAddr = manifest.contracts?.WaqfAuditRegistry?.address ?? '';
  const defaultVaultAddr = manifest.contracts?.WaqfPrincipalVault?.address ?? '';

  const [inspectTargetType, setInspectTargetType] = useState<'registry' | 'vault'>('registry');
  const [inspectAddress, setInspectAddress] = useState<string>(defaultRegistryAddr);
  const [inspectLoading, setInspectLoading] = useState<boolean>(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [registryResult, setRegistryResult] = useState<AuditRegistryInspection | null>(null);
  const [vaultResult, setVaultResult] = useState<PrincipalVaultInspection | null>(null);

  const loadTelemetry = useCallback(async () => {
    setLoadingTelemetry(true);
    setTelemetryError(null);
    try {
      const data = await fetchBaseSepoliaTelemetry(rpcUrl.trim(), manifest.deployerAddress);
      setTelemetry(data);
    } catch (err) {
      setTelemetryError(err instanceof Error ? err.message : t.rpcOfflineMsg);
    } finally {
      setLoadingTelemetry(false);
    }
  }, [rpcUrl, t.rpcOfflineMsg]);

  useEffect(() => {
    void loadTelemetry();
  }, [loadTelemetry]);

  const handleContractTypeSwitch = (nextType: 'registry' | 'vault') => {
    setInspectTargetType(nextType);
    setInspectError(null);
    setRegistryResult(null);
    setVaultResult(null);
    if (nextType === 'registry' && defaultRegistryAddr) {
      setInspectAddress(defaultRegistryAddr);
    } else if (nextType === 'vault' && defaultVaultAddr) {
      setInspectAddress(defaultVaultAddr);
    }
  };

  const handleInspectContract = async () => {
    const addr = inspectAddress.trim();
    if (!isValidEvmAddress(addr)) {
      setInspectError('Invalid EVM address (expected 0x + 40 hex chars).');
      return;
    }
    setInspectLoading(true);
    setInspectError(null);
    setRegistryResult(null);
    setVaultResult(null);
    try {
      if (inspectTargetType === 'registry') {
        const res = await inspectAuditRegistryOnChain(
          rpcUrl.trim(),
          addr,
          GENESIS_EPOCH_2026_11.merkleRoot,
        );
        setRegistryResult(res);
      } else {
        const res = await inspectPrincipalVaultOnChain(rpcUrl.trim(), addr);
        setVaultResult(res);
      }
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : t.rpcOfflineMsg);
    } finally {
      setInspectLoading(false);
    }
  };

  const deployedCount = PROTOCOL_CONTRACTS.filter((c) =>
    Boolean(manifest.contracts?.[c.name]?.address),
  ).length;
  const deployerFunded = telemetry ? telemetry.deployerBalanceWei >= MIN_DEPLOYER_WEI : false;
  const isFullyDeployed = deployedCount === PROTOCOL_CONTRACTS.length && manifest.genesisEpoch.notarized;

  const statusBadge = isFullyDeployed
    ? { cls: 'badge--emerald-dark', label: t.statusDeployed }
    : deployerFunded
      ? { cls: 'badge--emerald-dark', label: t.statusFunded }
      : { cls: 'badge--gold-dark', label: t.statusAwaiting };

  return (
    <div className="dark-panel">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            <Activity size={18} color="#ecc774" />
            {t.panelTitle}
          </h3>
          <p className="card-subtitle">{t.panelSubtitle}</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className={`badge ${statusBadge.cls}`}>{statusBadge.label}</span>
          <button
            type="button"
            className="btn btn--gold"
            onClick={() => void loadTelemetry()}
            disabled={loadingTelemetry}
          >
            <RefreshCw size={14} />
            {loadingTelemetry ? '...' : t.refreshBtn}
          </button>
        </div>
      </div>

      {/* Editable RPC Endpoint Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(220px, 1fr) auto',
          gap: 10,
          alignItems: 'end',
          marginBottom: 14,
        }}
      >
        <div className="control-group" style={{ marginBottom: 0 }}>
          <label className="control-label" htmlFor="base-sepolia-rpc-input">
            <span>{t.rpcEndpointLabel}</span>
            <span className="mono" style={{ fontSize: '0.72rem', color: '#a6bab3' }}>
              Chain ID {manifest.chainId}
            </span>
          </label>
          <input
            id="base-sepolia-rpc-input"
            type="url"
            className="input-field mono"
            value={rpcUrl}
            onChange={(e) => setRpcUrl(e.target.value)}
            style={{ background: '#091612', color: '#e6f4ee', borderColor: 'rgba(212,168,79,0.28)' }}
          />
        </div>
        <a
          href={`${manifest.blockscoutUrl}/address/${manifest.deployerAddress}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--ghost"
          style={{ textDecoration: 'none', height: 40 }}
        >
          <ExternalLink size={14} />
          Blockscout
        </a>
      </div>

      {telemetryError && (
        <div className="callout callout--crimson" style={{ marginBottom: 12, color: '#fca5a5' }}>
          <span>
            {t.rpcOfflineMsg} ({telemetryError})
          </span>
        </div>
      )}

      {/* Live Network Telemetry Strip */}
      <div className="telemetry-grid" style={{ marginBottom: 14 }}>
        <div className="telemetry-tile">
          <div className="telemetry-tile__label">{t.chainLabel}</div>
          <div className="telemetry-tile__value">
            {telemetry ? `${manifest.network} (${telemetry.chainId})` : `${manifest.network} (${manifest.chainId})`}
          </div>
          <div className="telemetry-tile__sub">
            {telemetry ? (telemetry.chainIdMatches ? 'Chain 84532 Verified' : 'Chain Mismatch') : 'Connecting...'}
          </div>
        </div>

        <div className="telemetry-tile">
          <div className="telemetry-tile__label">{t.blockLabel}</div>
          <div className="telemetry-tile__value">
            {telemetry ? `#${telemetry.blockNumber.toLocaleString('en-US')}` : '—'}
          </div>
          <div className="telemetry-tile__sub">eth_blockNumber</div>
        </div>

        <div className="telemetry-tile">
          <div className="telemetry-tile__label">{t.gasLabel}</div>
          <div className="telemetry-tile__value">
            {telemetry ? `${formatWeiToGwei(telemetry.gasPriceWei, 4)} gwei` : '—'}
          </div>
          <div className="telemetry-tile__sub">eth_gasPrice</div>
        </div>

        <div className="telemetry-tile">
          <div className="telemetry-tile__label">{t.latencyLabel}</div>
          <div className="telemetry-tile__value">
            {telemetry ? `${telemetry.latencyMs} ms` : '—'}
          </div>
          <div className="telemetry-tile__sub">
            {telemetry ? telemetry.fetchedAtIso.slice(11, 19) + ' UTC' : 'Pending'}
          </div>
        </div>
      </div>

      {/* Deployer Readiness + Canonical Epoch Strip */}
      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="telemetry-tile">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span className="telemetry-tile__label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Wallet size={13} color="#ecc774" />
              {t.deployerTitle}
            </span>
            <span className={`badge ${deployerFunded ? 'badge--emerald-dark' : 'badge--gold-dark'}`}>
              {deployerFunded ? 'READY' : '0.0005 ETH MIN'}
            </span>
          </div>
          <div className="mono" style={{ marginTop: 8, fontSize: '0.82rem', color: '#e6f4ee', wordBreak: 'break-all' }}>
            {manifest.deployerAddress}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
              marginTop: 10,
              paddingTop: 10,
              borderTop: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div>
              <div className="telemetry-tile__label">{t.balanceLabel}</div>
              <div className="mono" style={{ fontSize: '0.94rem', fontWeight: 700, color: deployerFunded ? '#6ee7b7' : '#ecc774' }}>
                {telemetry ? `${formatWeiToEth(telemetry.deployerBalanceWei, 6)} ETH` : '—'}
              </div>
            </div>
            <div>
              <div className="telemetry-tile__label">{t.requiredGasLabel}</div>
              <div className="mono" style={{ fontSize: '0.88rem', color: '#f4f1ea' }}>
                {manifest.estimatedDeployGas.toLocaleString('en-US')} gas (~{manifest.estimatedEthRequired} ETH)
              </div>
            </div>
          </div>
        </div>

        <div className="telemetry-tile">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span className="telemetry-tile__label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={13} color="#6ee7b7" />
              {t.genesisRootLabel}
            </span>
            <span className="badge badge--emerald-dark">
              Epoch {GENESIS_EPOCH_2026_11.epochCode} · {GENESIS_EPOCH_2026_11.leafCount} Leaves
            </span>
          </div>
          <div className="mono" style={{ marginTop: 8, fontSize: '0.78rem', color: '#9ae6b4', wordBreak: 'break-all' }}>
            {GENESIS_EPOCH_2026_11.merkleRoot}
          </div>
          <div style={{ marginTop: 8, fontSize: '0.74rem', color: '#a6bab3' }}>
            Manifest status: <strong className="mono" style={{ color: '#ecc774' }}>{manifest.status}</strong> ·{' '}
            {deployedCount} / {PROTOCOL_CONTRACTS.length} contracts published
          </div>
        </div>
      </div>

      {/* 7-Contract Protocol Suite Manifest */}
      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            fontSize: '0.82rem',
            fontWeight: 700,
            color: '#ecc774',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Server size={14} />
          {t.contractsTitle}
        </div>
        <div className="manifest-grid">
          {PROTOCOL_CONTRACTS.map((item) => {
            const deployed = manifest.contracts?.[item.name];
            const address = deployed?.address;
            return (
              <div key={item.name} className="manifest-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f4f1ea' }}>
                    {item.name}
                  </span>
                  {address ? (
                    <span className="badge badge--emerald-dark">
                      <CheckCircle2 size={11} />
                      LIVE
                    </span>
                  ) : (
                    <span className="badge badge--gold-dark">
                      <Clock size={11} />
                      {t.pendingBadge}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.73rem', color: '#a6bab3' }}>
                  {lang === 'en' ? item.roleEn : item.roleId}
                </div>
                {address && (
                  <a
                    href={`${manifest.blockscoutUrl}/address/${address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mono"
                    style={{ fontSize: '0.73rem', color: '#6ee7b7', textDecoration: 'none' }}
                  >
                    {formatShortHash(address, 8, 6)} ↗
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live On-Chain Contract Inspector */}
      <div
        style={{
          padding: 14,
          borderRadius: 12,
          background: 'rgba(6, 17, 14, 0.55)',
          border: '1px solid rgba(212, 168, 79, 0.2)',
        }}
      >
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#f4f1ea', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Search size={15} color="#ecc774" />
            {t.inspectorTitle}
          </div>
          <div style={{ fontSize: '0.76rem', color: '#a6bab3', marginTop: 2 }}>{t.inspectorSubtitle}</div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(180px, 230px) minmax(220px, 1fr) auto',
            gap: 10,
            alignItems: 'end',
          }}
        >
          <div className="control-group" style={{ marginBottom: 0 }}>
            <label className="control-label" htmlFor="contract-type-select">
              {t.contractTypeLabel}
            </label>
            <select
              id="contract-type-select"
              className="select-field"
              value={inspectTargetType}
              onChange={(e) => handleContractTypeSwitch(e.target.value as 'registry' | 'vault')}
              style={{ background: '#091612', color: '#e6f4ee', borderColor: 'rgba(212,168,79,0.28)' }}
            >
              <option value="registry">WaqfAuditRegistry</option>
              <option value="vault">WaqfPrincipalVault</option>
            </select>
          </div>

          <div className="control-group" style={{ marginBottom: 0 }}>
            <label className="control-label" htmlFor="contract-addr-input">
              Base Sepolia Address (Chain 84532)
            </label>
            <input
              id="contract-addr-input"
              type="text"
              className="input-field mono"
              placeholder={t.contractAddrPlaceholder}
              value={inspectAddress}
              onChange={(e) => setInspectAddress(e.target.value)}
              style={{ background: '#091612', color: '#e6f4ee', borderColor: 'rgba(212,168,79,0.28)' }}
            />
          </div>

          <button
            type="button"
            className="btn btn--primary"
            style={{ height: 40 }}
            onClick={() => void handleInspectContract()}
            disabled={inspectLoading}
          >
            <Search size={14} />
            {inspectLoading ? '...' : t.inspectBtn}
          </button>
        </div>

        {inspectError && (
          <div className="callout callout--crimson" style={{ marginTop: 10, color: '#fca5a5' }}>
            {inspectError}
          </div>
        )}

        {registryResult && (
          <div className="hash-box" style={{ marginTop: 10 }}>
            {!registryResult.hasCode ? (
              <span style={{ color: '#ecc774' }}>{t.noBytecodeMsg}</span>
            ) : (
              <div>
                <div>
                  Bytecode: <strong>VERIFIED</strong> · epochCount ={' '}
                  <strong>{registryResult.epochCount}</strong>
                  {registryResult.matchesGenesisRoot !== null && (
                    <span style={{ marginLeft: 10 }}>
                      · Genesis Match:{' '}
                      <strong style={{ color: registryResult.matchesGenesisRoot ? '#6ee7b7' : '#fca5a5' }}>
                        {registryResult.matchesGenesisRoot ? 'YES (2026-11)' : 'NO'}
                      </strong>
                    </span>
                  )}
                </div>
                {registryResult.latestEpoch && (
                  <div style={{ marginTop: 6, color: '#e6f4ee' }}>
                    Epoch #0 [{registryResult.latestEpoch.periodCode}] · root={registryResult.latestEpoch.merkleRoot} ·
                    assets=Rp {registryResult.latestEpoch.totalAssetsIdr.toLocaleString('en-US')}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {vaultResult && (
          <div className="hash-box" style={{ marginTop: 10 }}>
            {!vaultResult.hasCode ? (
              <span style={{ color: '#ecc774' }}>{t.noBytecodeMsg}</span>
            ) : (
              <div>
                Bytecode: <strong>VERIFIED</strong> · poolCount = <strong>{vaultResult.poolCount}</strong> ·
                totalAssets={vaultResult.totalAssets.toString()} · tempLiab={vaultResult.tempWaqfLiabilities.toString()} ·
                netAssets={vaultResult.netAssets.toString()}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
