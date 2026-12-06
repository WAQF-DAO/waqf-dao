import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Filter,
  GitBranch,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { FORENSIC_9_CHECKS, Lang } from '../data/genesisData';
import { UI_COPY } from '../i18n/translations';
import {
  auditProposal,
  CONDITIONAL_CAPEX_PROPOSAL,
  ContractWaterfallParams,
  formatVerdictMarkdown,
  HIGHLAND_BIOFLOC_PROPOSAL,
  LandLegalParams,
  NAUTERA_BENCHMARK_PROPOSAL,
  PoolCode,
  Severity,
  TechnicalAgroParams,
  triageRemark,
  VALID_POOLS,
  WaqfInvestmentProposal,
} from '../utils/cioSentinel';

interface TabForensicConsoleProps {
  lang: Lang;
}

function cloneProposal(p: WaqfInvestmentProposal): WaqfInvestmentProposal {
  return JSON.parse(JSON.stringify(p)) as WaqfInvestmentProposal;
}

const TRIAGE_SAMPLES: Array<{ label: string; remark: string }> = [
  {
    label: 'WPUD',
    remark: 'Modal kerja usaha produktif akuakultur udang vannamei Nautera via ijarah',
  },
  {
    label: 'WPUM',
    remark: 'Wakaf umum beasiswa pendidikan pesantren dan klinik kesehatan umat',
  },
  {
    label: 'WPAIR',
    remark: 'Wakaf air bersih pembangunan sumur bor pipanisasi dan sanitasi MCK',
  },
  {
    label: 'WPPAL',
    remark: 'Wakaf pangan produktif lahan pertanian sawah hidroponik ketahanan pangan',
  },
  {
    label: 'WPMAS',
    remark: 'Wakaf masjid renovasi musholla tempat wudhu karpet masjid dan marbot',
  },
  {
    label: 'Abstain',
    remark: 'Transfer donasi berkah',
  },
];

export const TabForensicConsole: React.FC<TabForensicConsoleProps> = ({ lang }) => {
  const t = UI_COPY[lang].forensic;

  // Section 1: Interactive AI CIO Proposal Auditor state
  const [proposal, setProposal] = useState<WaqfInvestmentProposal>(() =>
    cloneProposal(NAUTERA_BENCHMARK_PROPOSAL),
  );
  const [showRawJson, setShowRawJson] = useState<boolean>(false);
  const [rawJsonText, setRawJsonText] = useState<string>(() =>
    JSON.stringify(NAUTERA_BENCHMARK_PROPOSAL, null, 2),
  );
  const [rawJsonError, setRawJsonError] = useState<string | null>(null);
  const [flagFilter, setFlagFilter] = useState<'ALL' | Severity>('ALL');
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  // Section 2: Laya System-1 Pool Triage state
  const [remarkInput, setRemarkInput] = useState<string>(TRIAGE_SAMPLES[2].remark);

  // Section 3: Canonical 9-check table filter
  const [filterMode, setFilterMode] = useState<'ALL' | 'CRITICAL'>('ALL');

  const verdict = useMemo(() => auditProposal(proposal), [proposal]);
  const triage = useMemo(() => triageRemark(remarkInput), [remarkInput]);

  const harvestDensityKgM3 = useMemo(() => {
    if (
      verdict.effective_water_volume_m3 <= 0 ||
      proposal.technical_agro.claimed_harvest_kg_per_cycle <= 0
    ) {
      return 0;
    }
    return (
      proposal.technical_agro.claimed_harvest_kg_per_cycle /
      verdict.effective_water_volume_m3
    );
  }, [
    verdict.effective_water_volume_m3,
    proposal.technical_agro.claimed_harvest_kg_per_cycle,
  ]);

  const visibleFlags = useMemo(() => {
    if (flagFilter === 'ALL') return verdict.red_flags;
    return verdict.red_flags.filter((f) => f.severity === flagFilter);
  }, [verdict.red_flags, flagFilter]);

  const visibleChecks =
    filterMode === 'CRITICAL'
      ? FORENSIC_9_CHECKS.filter((c) => c.bioflocStatus === 'CRITICAL_FAIL')
      : FORENSIC_9_CHECKS;

  const applyPreset = (preset: WaqfInvestmentProposal) => {
    const next = cloneProposal(preset);
    setProposal(next);
    setRawJsonText(JSON.stringify(next, null, 2));
    setRawJsonError(null);
    setFlagFilter('ALL');
  };

  const updateLand = <K extends keyof LandLegalParams>(
    key: K,
    value: LandLegalParams[K],
  ) => {
    setProposal((prev) => {
      const next: WaqfInvestmentProposal = {
        ...prev,
        land_legal: { ...prev.land_legal, [key]: value },
      };
      setRawJsonText(JSON.stringify(next, null, 2));
      return next;
    });
  };

  const updateTech = <K extends keyof TechnicalAgroParams>(
    key: K,
    value: TechnicalAgroParams[K],
  ) => {
    setProposal((prev) => {
      const next: WaqfInvestmentProposal = {
        ...prev,
        technical_agro: { ...prev.technical_agro, [key]: value },
      };
      setRawJsonText(JSON.stringify(next, null, 2));
      return next;
    });
  };

  const updateContract = <K extends keyof ContractWaterfallParams>(
    key: K,
    value: ContractWaterfallParams[K],
  ) => {
    setProposal((prev) => {
      const next: WaqfInvestmentProposal = {
        ...prev,
        contract_waterfall: { ...prev.contract_waterfall, [key]: value },
      };
      setRawJsonText(JSON.stringify(next, null, 2));
      return next;
    });
  };

  const handleRawJsonChange = (text: string) => {
    setRawJsonText(text);
    try {
      const parsed = JSON.parse(text) as WaqfInvestmentProposal;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.land_legal ||
        !parsed.technical_agro ||
        !parsed.contract_waterfall
      ) {
        throw new Error(
          'Proposal JSON must include land_legal, technical_agro, and contract_waterfall.',
        );
      }
      setProposal(parsed);
      setRawJsonError(null);
    } catch (err) {
      setRawJsonError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCopyMarkdown = async () => {
    const md = formatVerdictMarkdown(proposal, verdict);
    await navigator.clipboard?.writeText(md);
    setCopiedReport(true);
    window.setTimeout(() => setCopiedReport(false), 1800);
  };

  const handleDownloadVerdictJson = () => {
    const payload = { proposal, verdict };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${proposal.proposal_id || 'waqf-proposal'}-verdict.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const verdictBadgeClass =
    verdict.verdict === 'PASS'
      ? 'badge--emerald-dark'
      : verdict.verdict === 'CONDITIONAL_RESTRUCTURE'
        ? 'badge--gold-dark'
        : 'badge--crimson-dark';

  const maxPoolScore = useMemo(() => {
    const vals = VALID_POOLS.map((p) => triage.pool_scores[p] ?? 0);
    return Math.max(4.0, ...vals);
  }, [triage.pool_scores]);

  return (
    <div className="stack">
      <div className="section-head">
        <h2>{t.heading}</h2>
        <p>{t.subheading}</p>
      </div>

      {/* SECTION 1: Interactive AI CIO 9-Point Proposal Auditor */}
      <div className="dark-panel">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Sliders size={18} color="#ecc774" />
              {t.interactiveTitle}
            </h3>
            <p className="card-subtitle">{t.interactiveSub}</p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => applyPreset(NAUTERA_BENCHMARK_PROPOSAL)}
            >
              {t.presetNautera}
            </button>
            <button
              type="button"
              className="btn btn--gold"
              onClick={() => applyPreset(CONDITIONAL_CAPEX_PROPOSAL)}
            >
              {t.presetConditional}
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => applyPreset(HIGHLAND_BIOFLOC_PROPOSAL)}
            >
              {t.presetHighland}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setShowRawJson((v) => !v)}
            >
              <Code2 size={14} />
              {t.toggleJsonBtn}
            </button>
          </div>
        </div>

        {/* Live Verdict Banner & 5 KPI Chips */}
        <div
          style={{
            padding: 16,
            borderRadius: 12,
            background: 'rgba(6, 17, 14, 0.72)',
            border: `1.5px solid ${
              verdict.verdict === 'PASS'
                ? 'rgba(30, 185, 128, 0.55)'
                : verdict.verdict === 'CONDITIONAL_RESTRUCTURE'
                  ? 'rgba(212, 168, 79, 0.6)'
                  : 'rgba(240, 90, 98, 0.65)'
            }`,
            marginBottom: 16,
          }}
        >
          <div className="card-header" style={{ marginBottom: 10 }}>
            <div>
              <div className="mono" style={{ fontSize: '0.76rem', color: '#a6bab3' }}>
                {proposal.proposal_id} · {proposal.location || 'Indonesia'}
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f4f1ea', marginTop: 2 }}>
                {proposal.title}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span className={`badge ${verdictBadgeClass}`} style={{ fontSize: '0.84rem', padding: '6px 12px' }}>
                {verdict.verdict}
              </span>
              <span className="badge badge--gold-dark mono">
                Risk {verdict.risk_score_0_to_100}/100
              </span>
              <span
                className={`badge ${
                  verdict.shariah_compliant ? 'badge--emerald-dark' : 'badge--crimson-dark'
                }`}
              >
                {verdict.shariah_compliant ? 'SHARIAH PASS' : 'SHARIAH VIOLATION'}
              </span>
            </div>
          </div>

          <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: '#cfe0d9', lineHeight: 1.5 }}>
            {verdict.recommendation}
          </p>

          <div className="metric-strip">
            <div className="metric-box">
              <div className="metric-box__label">Implied FCR</div>
              <div
                className="metric-box__value"
                style={{ color: verdict.true_fcr > 0 && verdict.true_fcr < 1.15 ? '#fca5a5' : '#6ee7b7' }}
              >
                {verdict.true_fcr.toFixed(2)}
              </div>
              <div className="metric-box__sub">Floor 1.15–1.55 (FCR &lt; 1.0 impossible)</div>
            </div>
            <div className="metric-box">
              <div className="metric-box__label">CAPEX Markup</div>
              <div
                className="metric-box__value"
                style={{ color: verdict.capex_markup_pct > 25 ? '#fca5a5' : '#6ee7b7' }}
              >
                {verdict.capex_markup_pct >= 0 ? '+' : ''}
                {verdict.capex_markup_pct.toFixed(1)}%
              </div>
              <div className="metric-box__sub">Ceiling +25.0% vs BOM benchmark</div>
            </div>
            <div className="metric-box">
              <div className="metric-box__label">Tank Volume &amp; Density</div>
              <div
                className="metric-box__value"
                style={{ color: harvestDensityKgM3 > 50 ? '#fca5a5' : '#ecc774' }}
              >
                {harvestDensityKgM3.toFixed(1)} kg/m³
              </div>
              <div className="metric-box__sub">
                {verdict.effective_water_volume_m3.toFixed(1)} m³ eff. (max 50 kg/m³)
              </div>
            </div>
            <div className="metric-box">
              <div className="metric-box__label">Realistic Net Yield</div>
              <div
                className="metric-box__value"
                style={{ color: verdict.realistic_net_yield_pct < 6 ? '#fca5a5' : '#6ee7b7' }}
              >
                {verdict.realistic_net_yield_pct.toFixed(2)}% p.a.
              </div>
              <div className="metric-box__sub">CWLS 6.0% · Nautera 18.02%</div>
            </div>
            <div className="metric-box">
              <div className="metric-box__label">Risk-Reward Ratio</div>
              <div
                className="metric-box__value"
                style={{ color: verdict.risk_reward_ratio > 0.5 ? '#fca5a5' : '#6ee7b7' }}
              >
                {verdict.risk_reward_ratio.toFixed(2)} : 1
              </div>
              <div className="metric-box__sub">Committee ceiling &lt;= 0.50 : 1</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
            <button type="button" className="btn btn--gold" onClick={handleCopyMarkdown}>
              {copiedReport ? <Check size={14} /> : <Copy size={14} />}
              {copiedReport ? 'Copied!' : t.copyReportBtn}
            </button>
            <button type="button" className="btn btn--ghost" onClick={handleDownloadVerdictJson}>
              <Download size={14} />
              {t.downloadVerdictBtn}
            </button>
          </div>
        </div>

        {/* Optional Raw JSON Editor */}
        {showRawJson && (
          <div style={{ marginBottom: 16 }}>
            <textarea
              aria-label={t.toggleJsonBtn}
              className="textarea-field"
              rows={10}
              value={rawJsonText}
              onChange={(e) => handleRawJsonChange(e.target.value)}
            />
            {rawJsonError && (
              <div className="callout callout--crimson" style={{ marginTop: 8 }}>
                <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                <span className="mono" style={{ fontSize: '0.76rem' }}>
                  {rawJsonError}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Two-Column Gate Controls */}
        <div className="grid-2">
          {/* Gate 1 Controls */}
          <div className="parchment-card">
            <div className="card-header">
              <h4 className="card-title">
                <Scale size={17} color="#108458" />
                {t.gate1Title}
              </h4>
            </div>

            <div className="control-group">
              <label className="control-label" htmlFor="cio-akad-select">
                <span>Akad Structure</span>
                <span className="mono">AAOIFI SS 60</span>
              </label>
              <select
                id="cio-akad-select"
                className="select-field"
                value={proposal.contract_waterfall.akad_type}
                onChange={(e) => updateContract('akad_type', e.target.value)}
              >
                <option value="ijarah_qardh_hybrid">ijarah_qardh_hybrid (Allowed)</option>
                <option value="cwls_sukuk">cwls_sukuk (Allowed)</option>
                <option value="back_to_back_po_murabahah">back_to_back_po_murabahah (Allowed)</option>
                <option value="mudharabah">mudharabah (Forbidden on Core Principal)</option>
                <option value="musyarakah">musyarakah (Forbidden on Core Principal)</option>
              </select>
            </div>

            <div className="form-grid-3">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-sf-input">
                  Sinking Fund %
                </label>
                <input
                  id="cio-sf-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.contract_waterfall.sinking_fund_pct}
                  onChange={(e) => updateContract('sinking_fund_pct', Number(e.target.value) || 0)}
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-ma-input">
                  Mauquf ‘Alaih %
                </label>
                <input
                  id="cio-ma-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.contract_waterfall.mauquf_alaih_pct}
                  onChange={(e) => updateContract('mauquf_alaih_pct', Number(e.target.value) || 0)}
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-nazhir-input">
                  Nazhir Total %
                </label>
                <input
                  id="cio-nazhir-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.contract_waterfall.nazhir_total_pct}
                  onChange={(e) => updateContract('nazhir_total_pct', Number(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-ext-nazhir-input">
                  Ext. Nazhir %
                </label>
                <input
                  id="cio-ext-nazhir-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.contract_waterfall.external_nazhir_fee_pct}
                  onChange={(e) =>
                    updateContract('external_nazhir_fee_pct', Number(e.target.value) || 0)
                  }
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-tenure-input">
                  Lease Tenure (yr)
                </label>
                <input
                  id="cio-tenure-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.land_legal.tenure_years}
                  onChange={(e) => updateLand('tenure_years', Number(e.target.value) || 0)}
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-upfront-capex-input">
                  Upfront CAPEX %
                </label>
                <input
                  id="cio-upfront-capex-input"
                  type="number"
                  step={5}
                  className="input-field mono"
                  value={proposal.contract_waterfall.upfront_capex_ratio_pct}
                  onChange={(e) =>
                    updateContract('upfront_capex_ratio_pct', Number(e.target.value) || 0)
                  }
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className={`toggle-chip ${
                  proposal.contract_waterfall.has_principal_guarantee ? 'active' : 'danger'
                }`}
                onClick={() =>
                  updateContract(
                    'has_principal_guarantee',
                    !proposal.contract_waterfall.has_principal_guarantee,
                  )
                }
              >
                Principal Guarantee:{' '}
                {proposal.contract_waterfall.has_principal_guarantee ? 'YES' : 'NO'}
              </button>
              <button
                type="button"
                className={`toggle-chip ${
                  proposal.contract_waterfall.asset_reverts_to_operator_at_end
                    ? 'danger'
                    : 'active'
                }`}
                onClick={() =>
                  updateContract(
                    'asset_reverts_to_operator_at_end',
                    !proposal.contract_waterfall.asset_reverts_to_operator_at_end,
                  )
                }
              >
                Asset Reverts to Operator:{' '}
                {proposal.contract_waterfall.asset_reverts_to_operator_at_end ? 'YES' : 'NO'}
              </button>
              <button
                type="button"
                className={`toggle-chip ${
                  proposal.contract_waterfall.double_nazhir_stacking ? 'danger' : 'active'
                }`}
                onClick={() =>
                  updateContract(
                    'double_nazhir_stacking',
                    !proposal.contract_waterfall.double_nazhir_stacking,
                  )
                }
              >
                Double Nazhir:{' '}
                {proposal.contract_waterfall.double_nazhir_stacking ? 'YES' : 'NO'}
              </button>
              <button
                type="button"
                className={`toggle-chip ${proposal.land_legal.has_aiw_certificate ? 'active' : ''}`}
                onClick={() =>
                  updateLand('has_aiw_certificate', !proposal.land_legal.has_aiw_certificate)
                }
              >
                AIW Cert: {proposal.land_legal.has_aiw_certificate ? 'YES' : 'NO'}
              </button>
              <button
                type="button"
                className={`toggle-chip ${proposal.land_legal.has_bpn_stw ? 'active' : ''}`}
                onClick={() => updateLand('has_bpn_stw', !proposal.land_legal.has_bpn_stw)}
              >
                BPN STW: {proposal.land_legal.has_bpn_stw ? 'YES' : 'NO'}
              </button>
              <button
                type="button"
                className={`toggle-chip ${
                  proposal.land_legal.is_leasehold_or_state_land ? 'danger' : 'active'
                }`}
                onClick={() =>
                  updateLand(
                    'is_leasehold_or_state_land',
                    !proposal.land_legal.is_leasehold_or_state_land,
                  )
                }
              >
                Leasehold/State: {proposal.land_legal.is_leasehold_or_state_land ? 'YES' : 'NO'}
              </button>
              <button
                type="button"
                className={`toggle-chip ${
                  proposal.land_legal.offtaker_entity_verified ? 'active' : 'danger'
                }`}
                onClick={() =>
                  updateLand(
                    'offtaker_entity_verified',
                    !proposal.land_legal.offtaker_entity_verified,
                  )
                }
              >
                Offtaker KYB: {proposal.land_legal.offtaker_entity_verified ? 'VERIFIED' : 'NO'}
              </button>
            </div>
          </div>

          {/* Gate 2 Controls */}
          <div className="parchment-card">
            <div className="card-header">
              <h4 className="card-title">
                <Activity size={17} color="#108458" />
                {t.gate2Title}
              </h4>
            </div>

            <div className="form-grid-2">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-sector-select">
                  Sector
                </label>
                <select
                  id="cio-sector-select"
                  className="select-field"
                  value={proposal.technical_agro.sector}
                  onChange={(e) => updateTech('sector', e.target.value)}
                >
                  <option value="vannamei">vannamei (Aquaculture)</option>
                  <option value="tilapia">tilapia (Aquaculture)</option>
                  <option value="aquaculture">aquaculture</option>
                  <option value="biofloc">biofloc</option>
                  <option value="agriculture">agriculture (Non-Aqua)</option>
                  <option value="clean_water">clean_water (Non-Aqua)</option>
                </select>
              </div>
              <div className="control-group" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className={`toggle-chip ${
                    proposal.technical_agro.has_thermal_control ? 'active' : ''
                  }`}
                  onClick={() =>
                    updateTech('has_thermal_control', !proposal.technical_agro.has_thermal_control)
                  }
                >
                  Thermal Control: {proposal.technical_agro.has_thermal_control ? 'YES' : 'NO'}
                </button>
              </div>
            </div>

            <div className="form-grid-3">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-feed-input">
                  Feed (kg/cycle)
                </label>
                <input
                  id="cio-feed-input"
                  type="number"
                  className="input-field mono"
                  value={proposal.technical_agro.claimed_feed_kg_per_cycle}
                  onChange={(e) =>
                    updateTech('claimed_feed_kg_per_cycle', Number(e.target.value) || 0)
                  }
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-harvest-input">
                  Harvest (kg/cycle)
                </label>
                <input
                  id="cio-harvest-input"
                  type="number"
                  className="input-field mono"
                  value={proposal.technical_agro.claimed_harvest_kg_per_cycle}
                  onChange={(e) =>
                    updateTech('claimed_harvest_kg_per_cycle', Number(e.target.value) || 0)
                  }
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-fcr-input">
                  Claimed FCR
                </label>
                <input
                  id="cio-fcr-input"
                  type="number"
                  step={0.05}
                  className="input-field mono"
                  value={proposal.technical_agro.claimed_fcr}
                  onChange={(e) => updateTech('claimed_fcr', Number(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-elev-input">
                  Elevation (mdpl)
                </label>
                <input
                  id="cio-elev-input"
                  type="number"
                  className="input-field mono"
                  value={proposal.technical_agro.elevation_mdpl}
                  onChange={(e) => updateTech('elevation_mdpl', Number(e.target.value) || 0)}
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-temp-input">
                  Min Temp (°C)
                </label>
                <input
                  id="cio-temp-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.technical_agro.ambient_temp_c_min}
                  onChange={(e) => updateTech('ambient_temp_c_min', Number(e.target.value) || 0)}
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-cycles-input">
                  Cycles / Year
                </label>
                <input
                  id="cio-cycles-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.technical_agro.claimed_cycles_per_year}
                  onChange={(e) =>
                    updateTech('claimed_cycles_per_year', Number(e.target.value) || 0)
                  }
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-diam-input">
                  Tank Diam (m)
                </label>
                <input
                  id="cio-diam-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.technical_agro.tank_diameter_m}
                  onChange={(e) => updateTech('tank_diameter_m', Number(e.target.value) || 0)}
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-height-input">
                  Tank Height (m)
                </label>
                <input
                  id="cio-height-input"
                  type="number"
                  step={0.1}
                  className="input-field mono"
                  value={proposal.technical_agro.tank_height_m}
                  onChange={(e) => updateTech('tank_height_m', Number(e.target.value) || 0)}
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-tanks-input">
                  Tank Count
                </label>
                <input
                  id="cio-tanks-input"
                  type="number"
                  className="input-field mono"
                  value={proposal.technical_agro.tank_count}
                  onChange={(e) => updateTech('tank_count', Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-capex-input">
                  CAPEX / Unit (IDR)
                </label>
                <input
                  id="cio-capex-input"
                  type="number"
                  step={500_000}
                  className="input-field mono"
                  value={proposal.technical_agro.capex_per_unit_idr}
                  onChange={(e) => updateTech('capex_per_unit_idr', Number(e.target.value) || 0)}
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-bench-capex-input">
                  Benchmark CAPEX (IDR)
                </label>
                <input
                  id="cio-bench-capex-input"
                  type="number"
                  step={500_000}
                  className="input-field mono"
                  value={proposal.technical_agro.benchmark_capex_per_unit_idr}
                  onChange={(e) =>
                    updateTech('benchmark_capex_per_unit_idr', Number(e.target.value) || 0)
                  }
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-yield-input">
                  Cash Yield %
                </label>
                <input
                  id="cio-yield-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.contract_waterfall.annual_cash_yield_pct}
                  onChange={(e) =>
                    updateContract('annual_cash_yield_pct', Number(e.target.value) || 0)
                  }
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-dep-input">
                  Depreciation %
                </label>
                <input
                  id="cio-dep-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.contract_waterfall.annual_depreciation_pct}
                  onChange={(e) =>
                    updateContract('annual_depreciation_pct', Number(e.target.value) || 0)
                  }
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-risk-input">
                  Capital at Risk %
                </label>
                <input
                  id="cio-risk-input"
                  type="number"
                  step={1}
                  className="input-field mono"
                  value={proposal.contract_waterfall.capital_at_risk_pct}
                  onChange={(e) =>
                    updateContract('capital_at_risk_pct', Number(e.target.value) || 0)
                  }
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="control-group">
                <label className="control-label" htmlFor="cio-yr1-input">
                  Yr-1 Net Cash %
                </label>
                <input
                  id="cio-yr1-input"
                  type="number"
                  step={0.5}
                  className="input-field mono"
                  value={proposal.contract_waterfall.expected_net_cash_year1_pct}
                  onChange={(e) =>
                    updateContract('expected_net_cash_year1_pct', Number(e.target.value) || 0)
                  }
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-rev-input">
                  Track Gross Rev
                </label>
                <input
                  id="cio-rev-input"
                  type="number"
                  step={10_000_000}
                  className="input-field mono"
                  value={proposal.contract_waterfall.claimed_gross_revenue_idr}
                  onChange={(e) =>
                    updateContract('claimed_gross_revenue_idr', Number(e.target.value) || 0)
                  }
                />
              </div>
              <div className="control-group">
                <label className="control-label" htmlFor="cio-profit-input">
                  Track Net Profit
                </label>
                <input
                  id="cio-profit-input"
                  type="number"
                  step={10_000_000}
                  className="input-field mono"
                  value={proposal.contract_waterfall.claimed_net_profit_idr}
                  onChange={(e) =>
                    updateContract('claimed_net_profit_idr', Number(e.target.value) || 0)
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Triggered Red Flags */}
        <div className="parchment-card" style={{ marginTop: 18 }}>
          <div className="card-header">
            <h4 className="card-title">
              <AlertOctagon size={17} color={verdict.red_flags.length > 0 ? '#c2333a' : '#108458'} />
              Triggered Forensic &amp; Shariah Flags ({visibleFlags.length} / {verdict.red_flags.length})
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  className={`btn ${flagFilter === sev ? 'btn--primary' : 'btn--ghost-light'}`}
                  style={{ padding: '5px 10px', fontSize: '0.73rem' }}
                  onClick={() => setFlagFilter(sev)}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          {verdict.red_flags.length === 0 ? (
            <div className="callout callout--emerald">
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
              <span>
                {lang === 'en'
                  ? 'Zero red flags triggered across Gate 1 (Shariah / UU 41/2004 / Land) and Gate 2 (9-Point Bio-Physics, CAPEX & RRR).'
                  : 'Nol bendera merah di Gerbang 1 (Syariah / UU 41/2004 / Lahan) maupun Gerbang 2 (9-Poin Bio-Fisika, CAPEX & RRR).'}
              </span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {visibleFlags.map((rf, idx) => (
                <div
                  key={`${rf.code}-${idx}`}
                  className={`callout ${
                    rf.severity === 'CRITICAL'
                      ? 'callout--crimson'
                      : rf.severity === 'HIGH'
                        ? 'callout--gold'
                        : 'callout--emerald'
                  }`}
                >
                  <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ width: '100%' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      <span
                        className={`badge ${
                          rf.severity === 'CRITICAL' ? 'badge--crimson' : 'badge--gold'
                        }`}
                      >
                        {rf.severity}
                      </span>
                      <span className="badge badge--emerald">{rf.gate}</span>
                      <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                        {rf.code}
                      </span>
                    </div>
                    <div style={{ fontWeight: 800, marginTop: 5 }}>{rf.title}</div>
                    <div style={{ fontSize: '0.82rem', marginTop: 2 }}>{rf.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Interactive Laya System-1 Pool Triage Sandbox */}
      <div className="parchment-card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <GitBranch size={18} color="#108458" />
              {t.triageTitle}
            </h3>
            <p className="card-subtitle">{t.triageSub}</p>
          </div>
        </div>

        <div className="grid-2">
          <div>
            <div className="control-group">
              <label className="control-label" htmlFor="laya-remark-input">
                {t.triageInputLabel}
              </label>
              <input
                id="laya-remark-input"
                type="text"
                className="input-field"
                value={remarkInput}
                onChange={(e) => setRemarkInput(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {TRIAGE_SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  className="btn btn--ghost-light"
                  style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                  onClick={() => setRemarkInput(s.remark)}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge--gold mono">
                Routed Pool: {triage.pool_code}
              </span>
              <span
                className={`badge ${
                  triage.abstain ? 'badge--crimson' : 'badge--emerald'
                } mono`}
              >
                Confidence: {(triage.confidence * 100).toFixed(1)}%
              </span>
              <span className={`badge ${triage.abstain ? 'badge--crimson' : 'badge--emerald'}`}>
                {triage.abstain ? 'ABSTAIN (Manual Review)' : 'AUTO-ROUTED'}
              </span>
              <span
                className={`badge ${
                  triage.zero_spill_violation ? 'badge--crimson' : 'badge--emerald'
                }`}
              >
                Zero-Spill: {triage.zero_spill_violation ? 'BLOCKED' : 'CLEAN'}
              </span>
            </div>

            {triage.spill_reason && (
              <div className="callout callout--crimson" style={{ marginTop: 12 }}>
                <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                <span>{triage.spill_reason}</span>
              </div>
            )}

            {triage.matched_signals.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#61746d', marginBottom: 6 }}>
                  Matched Weighted Lexicon Signals
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {triage.matched_signals.map((sig) => (
                    <span key={sig} className="badge badge--emerald mono" style={{ fontSize: '0.71rem' }}>
                      {sig}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="dark-panel">
            <div className="card-header" style={{ marginBottom: 10 }}>
              <span className="card-title" style={{ fontSize: '0.94rem' }}>
                5-Pool Score Breakdown (Laya System-1)
              </span>
              <span className="badge badge--gold-dark mono">
                Treasurer Review: {triage.needs_treasurer_review ? 'YES' : 'NO'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {VALID_POOLS.map((pool: PoolCode) => {
                const score = triage.pool_scores[pool] ?? 0;
                const widthPct = Math.min(100, (score / maxPoolScore) * 100);
                return (
                  <div key={pool}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.78rem',
                        marginBottom: 4,
                      }}
                    >
                      <span className="mono" style={{ fontWeight: 700, color: '#ecc774' }}>
                        {pool}
                      </span>
                      <span className="mono" style={{ color: '#e6eee9' }}>
                        {score.toFixed(2)} pts
                      </span>
                    </div>
                    <div className="score-bar-track">
                      <div className="score-bar-fill" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: Canonical Institutional Reference Cards & 9-Check Matrix */}
      <div className="grid-2">
        {/* Approved Benchmark */}
        <div className="parchment-card" style={{ borderColor: '#108458', borderWidth: 2 }}>
          <div className="card-header">
            <h3 className="card-title" style={{ color: '#0b6643' }}>
              <ShieldCheck size={20} color="#108458" />
              {t.approvedTitle}
            </h3>
            <span className="badge badge--emerald" style={{ fontSize: '0.82rem', padding: '5px 12px' }}>
              <CheckCircle2 size={14} />
              {t.approvedVerdict}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              padding: '12px 14px',
              borderRadius: 10,
              background: 'rgba(16, 132, 88, 0.1)',
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0b5d3e' }}>
              {t.riskScoreLabel}
            </span>
            <span className="mono" style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0b6643' }}>
              14 / 100
            </span>
          </div>

          <div style={{ fontSize: '0.84rem', color: '#3b4f48', lineHeight: 1.55 }}>
            {lang === 'en'
              ? 'Hybrid Ijarah (Rp 532.4M) + Qardh Hasan (Rp 300M) ring-fences waqf principal against biological failure while generating 18.02% p.a. audited net cash yield and 3.85× SROI.'
              : 'Struktur Hibrida Ijarah (Rp 532,4 Jt) + Qardh Hasan (Rp 300 Jt) memagari pokok wakaf dari risiko biologis sambil menghasilkan imbal hasil kas bersih 18,02% p.a. dan SROI 3,85×.'}
          </div>
        </div>

        {/* Rejected External Biofloc Proposal */}
        <div className="parchment-card" style={{ borderColor: '#c2333a', borderWidth: 2 }}>
          <div className="card-header">
            <h3 className="card-title" style={{ color: '#9e1c22' }}>
              <ShieldAlert size={20} color="#c2333a" />
              {t.rejectedTitle}
            </h3>
            <span className="badge badge--crimson" style={{ fontSize: '0.82rem', padding: '5px 12px' }}>
              <AlertOctagon size={14} />
              {t.rejectedVerdict}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              padding: '12px 14px',
              borderRadius: 10,
              background: 'rgba(194, 51, 58, 0.12)',
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#8f1a20' }}>
              {t.riskScoreLabel}
            </span>
            <span className="mono" style={{ fontSize: '1.55rem', fontWeight: 800, color: '#9e1c22' }}>
              92 / 100
            </span>
          </div>

          <div style={{ fontSize: '0.84rem', color: '#3b4f48', lineHeight: 1.55 }}>
            {lang === 'en'
              ? 'Hard-rejected across 6 critical gates: 0.56 FCR impossibility, +83.6% CAPEX inflation, highland cold stress (<21°C), RRR 6.83:1 downside skew, uncertified land, and invalid Mudharabah risk transfer.'
              : 'Ditolak keras di 6 gerbang kritis: FCR mustahil 0,56, mark-up CAPEX +83,6%, stres dingin dataran tinggi (<21°C), asimetri RRR 6,83:1, lahan tanpa sertifikat, dan akad Mudharabah cacat.'}
          </div>
        </div>
      </div>

      {/* 9-Check Matrix */}
      <div className="parchment-card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Activity size={18} color="#108458" />
              {t.matrixTitle} ({visibleChecks.length} / {FORENSIC_9_CHECKS.length})
            </h3>
            <p className="card-subtitle">{t.matrixSub}</p>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn ${filterMode === 'ALL' ? 'btn--primary' : 'btn--ghost-light'}`}
              onClick={() => setFilterMode('ALL')}
            >
              <Filter size={13} />
              {lang === 'en' ? 'All 9 Checks' : 'Semua 9 Uji'}
            </button>
            <button
              type="button"
              className={`btn ${filterMode === 'CRITICAL' ? 'btn--danger' : 'btn--ghost-light'}`}
              onClick={() => setFilterMode('CRITICAL')}
            >
              <AlertOctagon size={13} />
              {lang === 'en' ? 'Critical Failures (6)' : 'Kegagalan Kritis (6)'}
            </button>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '22%' }}>{t.colDimension}</th>
                <th style={{ width: '16%' }}>{t.colRule}</th>
                <th style={{ width: '31%' }}>{t.colBenchmark}</th>
                <th style={{ width: '31%' }}>{t.colRejected}</th>
              </tr>
            </thead>
            <tbody>
              {visibleChecks.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: '#11221d' }}>{row.dimension[lang]}</div>
                    <div className="mono" style={{ fontSize: '0.72rem', color: '#61746d', marginTop: 4 }}>
                      Risk Weight: {row.weightPts} pts
                    </div>
                  </td>
                  <td>
                    <span className="badge badge--gold mono">{row.thresholdRule[lang]}</span>
                  </td>
                  <td>
                    <span className="badge badge--emerald" style={{ marginBottom: 6 }}>
                      PASS
                    </span>
                    <div style={{ fontSize: '0.82rem', color: '#11221d', lineHeight: 1.45 }}>
                      {row.benchmarkNautera[lang]}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge--crimson" style={{ marginBottom: 6 }}>
                      {row.bioflocStatus}
                    </span>
                    <div style={{ fontSize: '0.82rem', color: '#8f1a20', lineHeight: 1.45 }}>
                      {row.rejectedBiofloc[lang]}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
