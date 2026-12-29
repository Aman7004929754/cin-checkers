export interface SamplePack {
  id: string;
  label: string;
  description: string;
  lines: string[];
}

export const SAMPLE_PACKS: SamplePack[] = [
  {
    id: 'real-mix',
    label: 'Real Indian mix',
    description: 'Verified companies (Listed, Private, GOI, OPC, 1863 legacy) + LLPINs',
    lines: [
      'L17110MH1973PLC019786', // Reliance Industries Ltd
      'U62013MH2023PTC411571', // Filesure India Pvt Ltd
      'L74899DL1993GOI054155', // ONGC Ltd (Central Govt)
      'L40101DL1975GOI007966', // NTPC Ltd (Central Govt)
      'L99999MH1863PLC000002', // Bombay Burmah Trading Corp (1863!)
      'U46306DL2026OPC465462', // One Person Company (2026)
      'AAA-1234',              // Standard LLPIN
      'AAB-4821',              // Standard LLPIN
    ],
  },
  {
    id: 'tricky-errors',
    label: 'Tricky edge cases',
    description: 'OCR typos, missing hyphens, legal inconsistencies & legacy state codes',
    lines: [
      'l17110mh1973plc019786', // Lowercase valid CIN
      'L1711OMH1973PLC019786', // Letter O instead of 0
      'AAA1234',               // LLPIN missing hyphen
      'AAA–1234',              // LLPIN with en-dash
      'U62013MH2010OPC123456', // OPC before Companies Act 2013 (effective 2014)
      'L62013MH2022OPC123456', // Listed OPC (impossible)
      'U62013OR2009PTC012345', // Legacy Odisha code OR -> OD
      'X62013ZZ2099PVT000000', // Multiple errors in one CIN
      'L17110 MH 1973 PLC 019786', // Internal spaces
      '27AAFCF6518C1ZT',       // GSTIN pasted by mistake
      'F00123',                // Foreign Company Reg No (FCRN)
      'U62013MH2023PTC411571', // Duplicate check pair
      'U62013MH2023PTC411571', // Duplicate!
    ],
  },
  {
    id: 'stress-1000',
    label: 'Bulk test (1,000 rows)',
    description: 'Test pagination, filtering, and instant export on a large list',
    lines: Array.from({ length: 1000 }, (_, i) => {
      const serial = String(i + 1).padStart(6, '0');
      const states = ['MH', 'DL', 'KA', 'TN', 'GJ', 'WB', 'TG', 'UP', 'HR', 'RJ'];
      const types = ['PTC', 'PLC', 'OPC', 'NPL', 'GOI', 'SGC', 'FTC'];
      if (i % 7 === 0) {
        return `AAB-${String(1000 + (i % 8999)).padStart(4, '0')}`;
      }
      if (i % 19 === 0) {
        return `U62013XX2099PVT${serial}`;
      }
      if (i % 29 === 0) {
        return `AAC${String(1000 + (i % 8999)).padStart(4, '0')}`;
      }
      const st = states[i % states.length];
      const ty = types[i % types.length];
      const year = ty === 'OPC' ? 2015 + (i % 12) : 1990 + (i % 37);
      const listing = ty === 'PLC' || ty === 'GOI' ? (i % 2 === 0 ? 'L' : 'U') : 'U';
      const nics = ['62013', '72900', '17110', '65990', '45200', '85110', '24100', '74999'];
      const nic = nics[i % nics.length];
      return `${listing}${nic}${st}${year}${ty}${serial}`;
    }),
  },
];
