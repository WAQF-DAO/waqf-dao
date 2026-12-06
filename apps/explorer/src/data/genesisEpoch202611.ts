import type { BilingualText } from './genesisData.ts';

export type GenesisLeafType =
  | 'waqf.psak412_summary'
  | 'waqf.pledge'
  | 'waqf.asset'
  | 'waqf.distribution'
  | 'waqf.sroi_cluster';

export interface GenesisAuditLeaf {
  index: number;
  leafType: GenesisLeafType;
  poolCode: 'ALL' | 'WPUD' | 'WPUM' | 'WPAIR' | 'WPPAL' | 'WPMAS';
  erpReference: string;
  odooModel: string;
  hasUupdpCommitment: boolean;
  title: BilingualText;
  payload: Record<string, unknown>;
  canonicalJson: string;
  leafHash: string;
  proof: string[];
}

export interface GenesisEpochManifest {
  schema: string;
  epochCode: string;
  epochId: string;
  snapshotDate: string;
  institutionName: string;
  merkleRoot: string;
  leafCount: number;
  metadataHash: string;
  psak412Metrics: {
    totalAssetsIdr: number;
    tempWaqfLiabilitiesIdr: number;
    netAssetsIdr: number;
    reconciliationDiffIdr: number;
    nazhirCashFeeRatio: number;
    mauqufAlaihRatio: number;
    sroiRatioBps: number;
  };
  poolAllocationsIdr: Record<'WPUD' | 'WPUM' | 'WPAIR' | 'WPPAL' | 'WPMAS', number>;
  notarizationPayload: {
    epochId: string;
    chainId: number;
    registryAddress: string;
    contractMethod: string;
    metadataHash: string;
    abiArguments: {
      periodCode: string;
      merkleRoot: string;
      totalAssetsIdr: number;
      tempWaqfLiabilitiesIdr: number;
      netAssetsIdr: number;
      sroiRatioBps: number;
      odooDbHash: string;
    };
    abiEncodedArgsHex: string;
    castArgs: string[];
  };
  leaves: GenesisAuditLeaf[];
}

export interface BaseSepoliaDeploymentStatus {
  network: string;
  chainId: number;
  rpcUrl: string;
  blockscoutUrl: string;
  basescanUrl: string;
  explorerUrl: string;
  status: string;
  deployerAddress: string;
  registryAddress: string;
  estimatedDeployGas: number;
  estimatedEthRequired: string;
  genesisEpoch: {
    epochLabel: string;
    merkleRoot: string;
    leafCount: number;
    notarized: boolean;
    txHash: string | null;
  };
}

export const BASE_SEPOLIA_DEPLOYMENT: BaseSepoliaDeploymentStatus = {
  network: 'Base Sepolia',
  chainId: 84532,
  rpcUrl: 'https://sepolia.base.org',
  blockscoutUrl: 'https://base-sepolia.blockscout.com',
  basescanUrl: 'https://sepolia.basescan.org',
  explorerUrl: 'https://waqf-dao-explorer.pages.dev',
  status: 'awaiting_testnet_eth',
  deployerAddress: '0x4d95C86b6D5619D8097BE64ae3EEbdCbdF28E365',
  registryAddress: '0x0000000000000000000000000000000000000000',
  estimatedDeployGas: 16387596,
  estimatedEthRequired: '0.000180263556',
  genesisEpoch: {
    epochLabel: '2026-11',
    merkleRoot: '0x8847ae1a98d62b44dbbfe44900cce0620b7e13914d9bd509d3d694f8fb3921cc',
    leafCount: 10,
    notarized: false,
    txHash: null,
  },
};

export const GENESIS_EPOCH_2026_11: GenesisEpochManifest = {
  schema: 'waqf-dao.genesis-fixture.v1',
  epochCode: '2026-11',
  epochId: '0x97f57482efa4661d8a8c29bdd2b46e62b371e1e5c858eb863623b2b14507b626',
  snapshotDate: '2026-11-18',
  institutionName: 'Yayasan Amal Produktif Indonesia (STBPN BWI 3.3.00386)',
  merkleRoot: '0x8847ae1a98d62b44dbbfe44900cce0620b7e13914d9bd509d3d694f8fb3921cc',
  leafCount: 10,
  metadataHash: '0x3c2e57688df33a7b3722edc808a0e52838b1bdd0d8b5119803aa2a4601d55868',
  psak412Metrics: {
    totalAssetsIdr: 1404880000,
    tempWaqfLiabilitiesIdr: 63000000,
    netAssetsIdr: 1341880000,
    reconciliationDiffIdr: 0,
    nazhirCashFeeRatio: 0.085,
    mauqufAlaihRatio: 0.825,
    sroiRatioBps: 41100,
  },
  poolAllocationsIdr: {
    WPUD: 450000000,
    WPUM: 310000000,
    WPAIR: 284880000,
    WPPAL: 210000000,
    WPMAS: 150000000,
  },
  notarizationPayload: {
    epochId: '0x97f57482efa4661d8a8c29bdd2b46e62b371e1e5c858eb863623b2b14507b626',
    chainId: 84532,
    registryAddress: '0x0000000000000000000000000000000000000000',
    contractMethod: 'notarizeEpoch(string,bytes32,uint256,uint256,uint256,uint256,bytes32)',
    metadataHash: '0x3c2e57688df33a7b3722edc808a0e52838b1bdd0d8b5119803aa2a4601d55868',
    abiArguments: {
      periodCode: '2026-11',
      merkleRoot: '0x8847ae1a98d62b44dbbfe44900cce0620b7e13914d9bd509d3d694f8fb3921cc',
      totalAssetsIdr: 1404880000,
      tempWaqfLiabilitiesIdr: 63000000,
      netAssetsIdr: 1341880000,
      sroiRatioBps: 41100,
      odooDbHash: '0x3c2e57688df33a7b3722edc808a0e52838b1bdd0d8b5119803aa2a4601d55868',
    },
    abiEncodedArgsHex:
      '0x00000000000000000000000000000000000000000000000000000000000000e08847ae1a98d62b44dbbfe44900cce0620b7e13914d9bd509d3d694f8fb3921cc0000000000000000000000000000000000000000000000000000000053bcc4800000000000000000000000000000000000000000000000000000000003c14dc0000000000000000000000000000000000000000000000000000000004ffb76c0000000000000000000000000000000000000000000000000000000000000a08c3c2e57688df33a7b3722edc808a0e52838b1bdd0d8b5119803aa2a4601d558680000000000000000000000000000000000000000000000000000000000000007323032362d313100000000000000000000000000000000000000000000000000',
    castArgs: [
      '2026-11',
      '0x8847ae1a98d62b44dbbfe44900cce0620b7e13914d9bd509d3d694f8fb3921cc',
      '1404880000',
      '63000000',
      '1341880000',
      '41100',
      '0x3c2e57688df33a7b3722edc808a0e52838b1bdd0d8b5119803aa2a4601d55868',
    ],
  },
  leaves: [
    {
      index: 0,
      leafType: 'waqf.psak412_summary',
      poolCode: 'ALL',
      erpReference: 'ODOO-20/PSAK412-SUMMARY-2026-11',
      odooModel: 'waqf.dao.notarization',
      hasUupdpCommitment: false,
      title: {
        en: 'PSAK 412 5-Component Balance Sheet & Activity Summary',
        id: 'Ringkasan Neraca & Aktivitas 5 Komponen PSAK 412',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.psak412_summary',
        sequence: 0,
        snapshot_date: '2026-11-18',
        institution_name: 'Yayasan Amal Produktif Indonesia (STBPN BWI 3.3.00386)',
        total_assets_idr: 1404880000,
        temp_waqf_liabilities_idr: 63000000,
        net_assets_idr: 1341880000,
        reconciliation_diff_idr: 0,
        nazhir_cash_fee_bps: 850,
        mauquf_alaih_bps: 8250,
        sroi_ratio_bps: 41100,
        pool_allocations_idr: {
          WPAIR: 284880000,
          WPMAS: 150000000,
          WPPAL: 210000000,
          WPUD: 450000000,
          WPUM: 310000000,
        },
        components: {
          statement_of_financial_position: {
            total_assets_idr: 1404880000,
            temp_waqf_liabilities_idr: 63000000,
            net_assets_idr: 1341880000,
            reconciliation_diff_idr: 0,
          },
          statement_of_activity: {
            waqf_receipts_idr: 797880000,
            mauquf_alaih_disbursement_idr: 83500000,
            nazhir_cash_fee_ratio_bps: 850,
            mauquf_alaih_ratio_bps: 8250,
          },
          statement_of_cash_flows: {
            operating_inflow_idr: 797880000,
            productive_investing_idr: 644880000,
            distribution_outflow_idr: 83500000,
            closing_cash_idr: 760000000,
          },
          statement_of_managed_assets: {
            WPAIR: 284880000,
            WPMAS: 150000000,
            WPPAL: 210000000,
            WPUD: 450000000,
            WPUM: 310000000,
          },
          notes_and_sroi_disclosure: {
            sroi_ratio_bps: 41100,
            shariah_standard: 'AAOIFI SS-60 / PSAK 412 / UU 41-2004',
            framework: "WAQF Framework (Wijhah - 'Azam - Qiyam - Fahs)",
            institutional_anchor: 'Yayasan Amal Produktif Indonesia (STBPN BWI 3.3.00386)',
            ecosystem_anchors: [
              'PT Produktif Indonesia Berdaya (PT PIB)',
              'Forum Wakaf Produktif (FWP)',
              'Asosiasi Nazhir Indonesia (ANI)',
            ],
          },
        },
      },
      canonicalJson:
        '{"components":{"notes_and_sroi_disclosure":{"ecosystem_anchors":["PT Produktif Indonesia Berdaya (PT PIB)","Forum Wakaf Produktif (FWP)","Asosiasi Nazhir Indonesia (ANI)"],"framework":"WAQF Framework (Wijhah - \'Azam - Qiyam - Fahs)","institutional_anchor":"Yayasan Amal Produktif Indonesia (STBPN BWI 3.3.00386)","shariah_standard":"AAOIFI SS-60 / PSAK 412 / UU 41-2004","sroi_ratio_bps":41100},"statement_of_activity":{"mauquf_alaih_disbursement_idr":83500000,"mauquf_alaih_ratio_bps":8250,"nazhir_cash_fee_ratio_bps":850,"waqf_receipts_idr":797880000},"statement_of_cash_flows":{"closing_cash_idr":760000000,"distribution_outflow_idr":83500000,"operating_inflow_idr":797880000,"productive_investing_idr":644880000},"statement_of_financial_position":{"net_assets_idr":1341880000,"reconciliation_diff_idr":0,"temp_waqf_liabilities_idr":63000000,"total_assets_idr":1404880000},"statement_of_managed_assets":{"WPAIR":284880000,"WPMAS":150000000,"WPPAL":210000000,"WPUD":450000000,"WPUM":310000000}},"epoch":"2026-11","institution_name":"Yayasan Amal Produktif Indonesia (STBPN BWI 3.3.00386)","leaf_type":"waqf.psak412_summary","mauquf_alaih_bps":8250,"nazhir_cash_fee_bps":850,"net_assets_idr":1341880000,"pool_allocations_idr":{"WPAIR":284880000,"WPMAS":150000000,"WPPAL":210000000,"WPUD":450000000,"WPUM":310000000},"reconciliation_diff_idr":0,"schema":"waqf-dao.psak412.leaf.v1","sequence":0,"snapshot_date":"2026-11-18","sroi_ratio_bps":41100,"temp_waqf_liabilities_idr":63000000,"total_assets_idr":1404880000}',
      leafHash: '0x2b0dfc67c8e76aa2796375e367393518f53b964e61d28e45eedc116691e37b5f',
      proof: [
        '0x31b8e40571b877fdb8d902feddc412bbbea742ad343886066e2a05569176d2c5',
        '0xfc52f2089df873ca0e7b51bf63bbdfb6fcd59aab7b63614af70ce97beb9d1ba6',
        '0xd8e94d30358a9f8584056c61a8860939f80f772056beb5ef8fbd221682e10035',
        '0x96dfb361062508c7641d790dbe7c2ec80607db0780497e304ff058f79e283cb8',
      ],
    },
    {
      index: 1,
      leafType: 'waqf.pledge',
      poolCode: 'WPUD',
      erpReference: 'AIW-YAPI-2026-0001',
      odooModel: 'waqf.pledge',
      hasUupdpCommitment: true,
      title: {
        en: 'AIW Perpetual Pledge — WPUD Nautera (Rp 450.0M)',
        id: 'Ikrar Wakaf Abadi AIW — WPUD Nautera (Rp 450,0 Jt)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.pledge',
        sequence: 1,
        aiw_number: 'AIW-YAPI-2026-0001',
        pledge_type: 'AIW',
        pool_code: 'WPUD',
        amount_idr: 450000000,
        dated_at: '2026-11-01',
        waqf_tenure: 'permanent',
        wakif_commitment: '0xf434c783c62beadae68a90362dc262cfe1fba2d9af8a086bbe8c9b1d25669e7f',
      },
      canonicalJson:
        '{"aiw_number":"AIW-YAPI-2026-0001","amount_idr":450000000,"dated_at":"2026-11-01","epoch":"2026-11","leaf_type":"waqf.pledge","pledge_type":"AIW","pool_code":"WPUD","schema":"waqf-dao.psak412.leaf.v1","sequence":1,"wakif_commitment":"0xf434c783c62beadae68a90362dc262cfe1fba2d9af8a086bbe8c9b1d25669e7f","waqf_tenure":"permanent"}',
      leafHash: '0x31b8e40571b877fdb8d902feddc412bbbea742ad343886066e2a05569176d2c5',
      proof: [
        '0x2b0dfc67c8e76aa2796375e367393518f53b964e61d28e45eedc116691e37b5f',
        '0xfc52f2089df873ca0e7b51bf63bbdfb6fcd59aab7b63614af70ce97beb9d1ba6',
        '0xd8e94d30358a9f8584056c61a8860939f80f772056beb5ef8fbd221682e10035',
        '0x96dfb361062508c7641d790dbe7c2ec80607db0780497e304ff058f79e283cb8',
      ],
    },
    {
      index: 2,
      leafType: 'waqf.pledge',
      poolCode: 'WPAIR',
      erpReference: 'APAIW-YAPI-2026-0002',
      odooModel: 'waqf.pledge',
      hasUupdpCommitment: true,
      title: {
        en: 'APAIW Perpetual Pledge — WPAIR Clean Water (Rp 284.88M)',
        id: 'Akta Pengganti AIW Abadi — WPAIR Air Bersih (Rp 284,88 Jt)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.pledge',
        sequence: 2,
        aiw_number: 'APAIW-YAPI-2026-0002',
        pledge_type: 'APAIW',
        pool_code: 'WPAIR',
        amount_idr: 284880000,
        dated_at: '2026-11-05',
        waqf_tenure: 'permanent',
        wakif_commitment: '0x0460b947f03f32ca1f8575666dff4cad425c61dfb95a17cd43068a3c008ea312',
      },
      canonicalJson:
        '{"aiw_number":"APAIW-YAPI-2026-0002","amount_idr":284880000,"dated_at":"2026-11-05","epoch":"2026-11","leaf_type":"waqf.pledge","pledge_type":"APAIW","pool_code":"WPAIR","schema":"waqf-dao.psak412.leaf.v1","sequence":2,"wakif_commitment":"0x0460b947f03f32ca1f8575666dff4cad425c61dfb95a17cd43068a3c008ea312","waqf_tenure":"permanent"}',
      leafHash: '0x54b600761b00b187dfc1a8393f95b86d57abffca0167fdc70d4c413f96eebe0b',
      proof: [
        '0xfc491b6c055790b0cb5cf03038c2925acfc9d9bc0c7d52f500b8c2960b2b926d',
        '0x3ef7fdcd9c391f5b6f0d61893564dbbd26236c4fb90ee9d0a61c992fce363a4b',
        '0xd8e94d30358a9f8584056c61a8860939f80f772056beb5ef8fbd221682e10035',
        '0x96dfb361062508c7641d790dbe7c2ec80607db0780497e304ff058f79e283cb8',
      ],
    },
    {
      index: 3,
      leafType: 'waqf.pledge',
      poolCode: 'WPUM',
      erpReference: 'APAIW-YAPI-2026-0003',
      odooModel: 'waqf.pledge',
      hasUupdpCommitment: true,
      title: {
        en: 'APAIW Temporary Mu’aqqat Pledge — WPUM (Rp 63.0M)',
        id: 'Akta Wakaf Temporer Mu’aqqat — WPUM (Rp 63,0 Jt)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.pledge',
        sequence: 3,
        aiw_number: 'APAIW-YAPI-2026-0003',
        pledge_type: 'APAIW',
        pool_code: 'WPUM',
        amount_idr: 63000000,
        dated_at: '2026-11-08',
        waqf_tenure: 'temporary',
        wakif_commitment: '0x7c46f677683a1afec0c33a58a39e556ecb6a5912d402b42bd43c12828fcb8f4b',
      },
      canonicalJson:
        '{"aiw_number":"APAIW-YAPI-2026-0003","amount_idr":63000000,"dated_at":"2026-11-08","epoch":"2026-11","leaf_type":"waqf.pledge","pledge_type":"APAIW","pool_code":"WPUM","schema":"waqf-dao.psak412.leaf.v1","sequence":3,"wakif_commitment":"0x7c46f677683a1afec0c33a58a39e556ecb6a5912d402b42bd43c12828fcb8f4b","waqf_tenure":"temporary"}',
      leafHash: '0xfc491b6c055790b0cb5cf03038c2925acfc9d9bc0c7d52f500b8c2960b2b926d',
      proof: [
        '0x54b600761b00b187dfc1a8393f95b86d57abffca0167fdc70d4c413f96eebe0b',
        '0x3ef7fdcd9c391f5b6f0d61893564dbbd26236c4fb90ee9d0a61c992fce363a4b',
        '0xd8e94d30358a9f8584056c61a8860939f80f772056beb5ef8fbd221682e10035',
        '0x96dfb361062508c7641d790dbe7c2ec80607db0780497e304ff058f79e283cb8',
      ],
    },
    {
      index: 4,
      leafType: 'waqf.asset',
      poolCode: 'WPAIR',
      erpReference: 'ASSET-BPN-WPAIR-001',
      odooModel: 'waqf.asset',
      hasUupdpCommitment: false,
      title: {
        en: 'BPN SHW Clean Water Infrastructure Asset (Rp 284.88M)',
        id: 'Aset Infrastruktur Air Bersih BPN SHW (Rp 284,88 Jt)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.asset',
        sequence: 4,
        asset_code: 'ASSET-BPN-WPAIR-001',
        asset_class: 'CLEAN_WATER_INFRASTRUCTURE',
        certificate_ref: 'BPN-SHW-2026-0411',
        pool_code: 'WPAIR',
        book_value_idr: 284880000,
        valuation_basis: 'PSAK_412_FAIR_VALUE',
      },
      canonicalJson:
        '{"asset_class":"CLEAN_WATER_INFRASTRUCTURE","asset_code":"ASSET-BPN-WPAIR-001","book_value_idr":284880000,"certificate_ref":"BPN-SHW-2026-0411","epoch":"2026-11","leaf_type":"waqf.asset","pool_code":"WPAIR","schema":"waqf-dao.psak412.leaf.v1","sequence":4,"valuation_basis":"PSAK_412_FAIR_VALUE"}',
      leafHash: '0x1dfa8535ee9d18abfad160af5bf9e117941819952986be676a3954c0997acea4',
      proof: [
        '0x74909a541a6f4a5c51fc693f537954132c2a2567c832bcbb4130cc225005d060',
        '0x3c38f5d013d9e264c1b54b010565396dffb182863aa23ed97019137b9a987b87',
        '0xbd042b41118fc4d86fcd023eda60f8f0c5f8ec732d88473f40ee6f52320a52b3',
        '0x96dfb361062508c7641d790dbe7c2ec80607db0780497e304ff058f79e283cb8',
      ],
    },
    {
      index: 5,
      leafType: 'waqf.asset',
      poolCode: 'WPPAL',
      erpReference: 'ASSET-BPN-WPPAL-002',
      odooModel: 'waqf.asset',
      hasUupdpCommitment: false,
      title: {
        en: 'BPN SHW Productive Land & Humanitarian Endowment (Rp 210.0M)',
        id: 'Aset Lahan Produktif & Kemanusiaan BPN SHW (Rp 210,0 Jt)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.asset',
        sequence: 5,
        asset_code: 'ASSET-BPN-WPPAL-002',
        asset_class: 'PRODUCTIVE_AGRICULTURE_LAND',
        certificate_ref: 'BPN-SHW-2026-0412',
        pool_code: 'WPPAL',
        book_value_idr: 210000000,
        valuation_basis: 'PSAK_412_FAIR_VALUE',
      },
      canonicalJson:
        '{"asset_class":"PRODUCTIVE_AGRICULTURE_LAND","asset_code":"ASSET-BPN-WPPAL-002","book_value_idr":210000000,"certificate_ref":"BPN-SHW-2026-0412","epoch":"2026-11","leaf_type":"waqf.asset","pool_code":"WPPAL","schema":"waqf-dao.psak412.leaf.v1","sequence":5,"valuation_basis":"PSAK_412_FAIR_VALUE"}',
      leafHash: '0x74909a541a6f4a5c51fc693f537954132c2a2567c832bcbb4130cc225005d060',
      proof: [
        '0x1dfa8535ee9d18abfad160af5bf9e117941819952986be676a3954c0997acea4',
        '0x3c38f5d013d9e264c1b54b010565396dffb182863aa23ed97019137b9a987b87',
        '0xbd042b41118fc4d86fcd023eda60f8f0c5f8ec732d88473f40ee6f52320a52b3',
        '0x96dfb361062508c7641d790dbe7c2ec80607db0780497e304ff058f79e283cb8',
      ],
    },
    {
      index: 6,
      leafType: 'waqf.asset',
      poolCode: 'WPMAS',
      erpReference: 'ASSET-PROD-WPMAS-003',
      odooModel: 'waqf.asset',
      hasUupdpCommitment: false,
      title: {
        en: 'WPMAS Mosque Solar Microgrid & Education Asset (Rp 150.0M)',
        id: 'Aset Mikrogrid Surya Masjid & Madrasah WPMAS (Rp 150,0 Jt)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.asset',
        sequence: 6,
        asset_code: 'ASSET-PROD-WPMAS-003',
        asset_class: 'MOSQUE_EDUCATION_SOLAR_ASSET',
        certificate_ref: 'AIW-INV-2026-0413',
        pool_code: 'WPMAS',
        book_value_idr: 150000000,
        valuation_basis: 'PSAK_412_FAIR_VALUE',
      },
      canonicalJson:
        '{"asset_class":"MOSQUE_EDUCATION_SOLAR_ASSET","asset_code":"ASSET-PROD-WPMAS-003","book_value_idr":150000000,"certificate_ref":"AIW-INV-2026-0413","epoch":"2026-11","leaf_type":"waqf.asset","pool_code":"WPMAS","schema":"waqf-dao.psak412.leaf.v1","sequence":6,"valuation_basis":"PSAK_412_FAIR_VALUE"}',
      leafHash: '0xcf751d3877b6a9ccf5b5e1c28aafc5adcf0877f904f70356ca17c25f8adbc29b',
      proof: [
        '0x1e7bb1754c6b451bd924a9b1b7afeb1c0e858de312d87ff03471dace8f94d806',
        '0x86061d659bc3dfcca4795e21e3c6b9f658218e9e7641382c0762f3587cb49a1c',
        '0xbd042b41118fc4d86fcd023eda60f8f0c5f8ec732d88473f40ee6f52320a52b3',
        '0x96dfb361062508c7641d790dbe7c2ec80607db0780497e304ff058f79e283cb8',
      ],
    },
    {
      index: 7,
      leafType: 'waqf.distribution',
      poolCode: 'WPAIR',
      erpReference: 'BAST-2026-11-001',
      odooModel: 'waqf.distribution',
      hasUupdpCommitment: false,
      title: {
        en: 'BAST Clean Water Beneficiary Disbursement (1,250 Beneficiaries)',
        id: 'Penyaluran BAST Air Bersih Mauquf ‘Alaih (1.250 Penerima)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.distribution',
        sequence: 7,
        bast_number: 'BAST-2026-11-001',
        pool_code: 'WPAIR',
        mauquf_alaih_category: 'CLEAN_WATER_ACCESS',
        amount_idr: 48500000,
        disbursed_at: '2026-11-12',
        beneficiaries_count: 1250,
      },
      canonicalJson:
        '{"amount_idr":48500000,"bast_number":"BAST-2026-11-001","beneficiaries_count":1250,"disbursed_at":"2026-11-12","epoch":"2026-11","leaf_type":"waqf.distribution","mauquf_alaih_category":"CLEAN_WATER_ACCESS","pool_code":"WPAIR","schema":"waqf-dao.psak412.leaf.v1","sequence":7}',
      leafHash: '0x1e7bb1754c6b451bd924a9b1b7afeb1c0e858de312d87ff03471dace8f94d806',
      proof: [
        '0xcf751d3877b6a9ccf5b5e1c28aafc5adcf0877f904f70356ca17c25f8adbc29b',
        '0x86061d659bc3dfcca4795e21e3c6b9f658218e9e7641382c0762f3587cb49a1c',
        '0xbd042b41118fc4d86fcd023eda60f8f0c5f8ec732d88473f40ee6f52320a52b3',
        '0x96dfb361062508c7641d790dbe7c2ec80607db0780497e304ff058f79e283cb8',
      ],
    },
    {
      index: 8,
      leafType: 'waqf.distribution',
      poolCode: 'WPUM',
      erpReference: 'BAST-2026-11-002',
      odooModel: 'waqf.distribution',
      hasUupdpCommitment: false,
      title: {
        en: 'BAST Micro-Enterprise Qardh Hasan Disbursement (140 Beneficiaries)',
        id: 'Penyaluran BAST Qardh Hasan UMKM (140 Penerima)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.distribution',
        sequence: 8,
        bast_number: 'BAST-2026-11-002',
        pool_code: 'WPUM',
        mauquf_alaih_category: 'MICRO_ENTERPRISE_QARD_HASAN',
        amount_idr: 35000000,
        disbursed_at: '2026-11-15',
        beneficiaries_count: 140,
      },
      canonicalJson:
        '{"amount_idr":35000000,"bast_number":"BAST-2026-11-002","beneficiaries_count":140,"disbursed_at":"2026-11-15","epoch":"2026-11","leaf_type":"waqf.distribution","mauquf_alaih_category":"MICRO_ENTERPRISE_QARD_HASAN","pool_code":"WPUM","schema":"waqf-dao.psak412.leaf.v1","sequence":8}',
      leafHash: '0x819c7d350768b83ababfa823dcf1ba2998071305a7ae18963fef04a9b690ea1a',
      proof: [
        '0xd16a15a4e1a9559cdb7388e9bc2b6703cdfcf2e036509c7b657f999e11b05aba',
        '0xab649bccd46d11b71468c50b4e4ce1ef4631152481ffa3e652b905a98f553dc1',
      ],
    },
    {
      index: 9,
      leafType: 'waqf.sroi_cluster',
      poolCode: 'WPAIR',
      erpReference: 'SROI-CLEAN-WATER-01',
      odooModel: 'waqf.sroi.cluster',
      hasUupdpCommitment: false,
      title: {
        en: 'WPAIR Clean Water SROI Cluster Disclosure (4.11:1)',
        id: 'Pengungkapan Klaster SROI Air Bersih WPAIR (4,11:1)',
      },
      payload: {
        schema: 'waqf-dao.psak412.leaf.v1',
        epoch: '2026-11',
        leaf_type: 'waqf.sroi_cluster',
        sequence: 9,
        cluster_code: 'SROI-CLEAN-WATER-01',
        cluster_name: 'Clean Water Waqf Infrastructure (4.11:1)',
        pool_code: 'WPAIR',
        beneficiaries_count: 1250,
        sroi_ratio_bps: 41100,
        audit_methodology: "WAQF Framework (Wijhah - 'Azam - Qiyam - Fahs)",
      },
      canonicalJson:
        '{"audit_methodology":"WAQF Framework (Wijhah - \'Azam - Qiyam - Fahs)","beneficiaries_count":1250,"cluster_code":"SROI-CLEAN-WATER-01","cluster_name":"Clean Water Waqf Infrastructure (4.11:1)","epoch":"2026-11","leaf_type":"waqf.sroi_cluster","pool_code":"WPAIR","schema":"waqf-dao.psak412.leaf.v1","sequence":9,"sroi_ratio_bps":41100}',
      leafHash: '0xd16a15a4e1a9559cdb7388e9bc2b6703cdfcf2e036509c7b657f999e11b05aba',
      proof: [
        '0x819c7d350768b83ababfa823dcf1ba2998071305a7ae18963fef04a9b690ea1a',
        '0xab649bccd46d11b71468c50b4e4ce1ef4631152481ffa3e652b905a98f553dc1',
      ],
    },
  ],
};
