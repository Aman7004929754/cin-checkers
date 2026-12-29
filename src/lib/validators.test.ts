import { describe, expect, it } from 'vitest';
import { buildCsv } from './export';
import { parseIdentifierBatch } from './validators';

describe('CIN & LLPIN validation engine', () => {
  const CURRENT_YEAR = 2026;

  describe('valid Indian CINs', () => {
    it('decodes Reliance Industries CIN accurately (NIC-2004)', () => {
      const { results, summary } = parseIdentifierBatch('L17110MH1973PLC019786', {
        currentYear: CURRENT_YEAR,
      });
      expect(summary.valid).toBe(1);
      const r = results[0];
      expect(r.status).toBe('valid');
      expect(r.entityKind).toBe('CIN');
      expect(r.entityLabel).toBe('Company');
      expect(r.listingStatus).toBe('Listed');
      expect(r.stateCode).toBe('MH');
      expect(r.stateName).toBe('Maharashtra');
      expect(r.incorporationYear).toBe(1973);
      expect(r.companyTypeCode).toBe('PLC');
      expect(r.companyType).toBe('Public Limited Company');
      expect(r.registrationNumber).toBe('019786');
      expect(r.nicEdition).toBe('NIC-2004');
      expect(r.nicDescription?.toLowerCase()).toContain('textile');
    });

    it('decodes FileSure India Private Limited CIN accurately (NIC-2008)', () => {
      const { results } = parseIdentifierBatch('U62013MH2023PTC411571', {
        currentYear: CURRENT_YEAR,
      });
      const r = results[0];
      expect(r.status).toBe('valid');
      expect(r.listingStatus).toBe('Unlisted');
      expect(r.stateName).toBe('Maharashtra');
      expect(r.incorporationYear).toBe(2023);
      expect(r.companyTypeCode).toBe('PTC');
      expect(r.nicEdition).toBe('NIC-2008');
      expect(r.nicDescription?.toLowerCase()).toContain('software');
    });

    it('decodes Central Govt (GOI), State Govt (SGC), Section 8 (NPL), and OPC CINs', () => {
      const input = [
        'L74899DL1993GOI054155', // ONGC
        'U40100MH2005SGC153645', // State govt company pattern
        'U85100DL2019NPL350123', // Section 8 / Not-for-profit
        'U46306DL2026OPC465462', // 2026 OPC
      ].join('\n');
      const { results, summary } = parseIdentifierBatch(input, { currentYear: CURRENT_YEAR });
      expect(summary.valid).toBe(4);
      expect(results[0].companyTypeCode).toBe('GOI');
      expect(results[1].companyTypeCode).toBe('SGC');
      expect(results[2].companyTypeCode).toBe('NPL');
      expect(results[3].companyTypeCode).toBe('OPC');
    });

    it('handles lowercase, surrounding whitespace, commas, and invisible zero-width chars', () => {
      const dirty = '  "l17110mh1973plc019786"\u200B,  ';
      const { results } = parseIdentifierBatch(dirty, { currentYear: CURRENT_YEAR });
      const r = results[0];
      expect(r.status).toBe('valid');
      expect(r.normalized).toBe('L17110MH1973PLC019786');
      expect(r.wasNormalizedCase).toBe(true);
      expect(r.wasTrimmedNoise).toBe(true);
    });

    it('accepts historical 1863 company (BBTCL) with warning for legacy 99999 NIC code', () => {
      const { results } = parseIdentifierBatch('L99999MH1863PLC000002', {
        currentYear: CURRENT_YEAR,
      });
      const r = results[0];
      expect(r.status).toBe('warning');
      expect(r.incorporationYear).toBe(1863);
      expect(r.diagnostics.some((d) => d.code === 'NIC_LEGACY_99999')).toBe(true);
    });
  });

  describe('legacy states and alternate MCA codes', () => {
    it('flags legacy Odisha code OR with warning pointing to OD', () => {
      const { results } = parseIdentifierBatch('U62013OR2009PTC012345', {
        currentYear: CURRENT_YEAR,
      });
      expect(results[0].status).toBe('warning');
      expect(results[0].stateName).toBe('Odisha');
      expect(results[0].diagnostics.some((d) => d.code === 'LEGACY_STATE_CODE')).toBe(true);
    });

    it('recognizes both TS and TG for Telangana and UA/UR/UK/UT for Uttarakhand', () => {
      const { results } = parseIdentifierBatch(
        [
          'U62013TG2024PTC012345',
          'U62013TS2018PTC012345',
          'U62013UK2020PTC012345',
          'U62013UA2005PTC012345',
          'U62013UR2012PTC012345',
        ].join('\n'),
        { currentYear: CURRENT_YEAR }
      );
      expect(results[0].stateName).toBe('Telangana');
      expect(results[1].stateName).toBe('Telangana');
      expect(results[2].stateName).toBe('Uttarakhand');
      expect(results[3].stateName).toBe('Uttarakhand');
      expect(results[4].stateName).toBe('Uttarakhand');
      expect(results[0].status).toBe('valid');
      expect(results[3].status).toBe('warning');
    });
  });

  describe('tricky CIN errors & legal cross-field checks', () => {
    it('reports EVERY error in a multi-fault CIN simultaneously', () => {
      const { results } = parseIdentifierBatch('X62013ZZ2099PVT000000', {
        currentYear: CURRENT_YEAR,
      });
      const r = results[0];
      expect(r.status).toBe('invalid');
      const codes = r.diagnostics.map((d) => d.code);
      expect(codes).toContain('INVALID_LISTING_FLAG');
      expect(codes).toContain('UNKNOWN_STATE_CODE');
      expect(codes).toContain('FUTURE_YEAR');
      expect(codes).toContain('UNKNOWN_COMPANY_TYPE');
      expect(codes).toContain('ZERO_SERIAL');
      expect(r.diagnostics.find((d) => d.code === 'UNKNOWN_COMPANY_TYPE')?.hint).toContain('PTC');
    });

    it('detects OCR lookalike letter O in digit positions and suggests fix', () => {
      const { results } = parseIdentifierBatch('L1711OMH1973PLC019786', {
        currentYear: CURRENT_YEAR,
      });
      const r = results[0];
      expect(r.status).toBe('invalid');
      expect(r.suggestedFix).toBe('L17110MH1973PLC019786');
      expect(r.diagnostics.some((d) => d.code === 'INVALID_NIC_FORMAT')).toBe(true);
    });

    it('catches OPC incorporated before 2014 and Listed OPC', () => {
      const pre2014 = parseIdentifierBatch('U62013MH2010OPC123456', {
        currentYear: CURRENT_YEAR,
      }).results[0];
      expect(pre2014.status).toBe('invalid');
      expect(pre2014.diagnostics.some((d) => d.code === 'OPC_PRE_2014')).toBe(true);

      const listedOpc = parseIdentifierBatch('L62013MH2022OPC123456', {
        currentYear: CURRENT_YEAR,
      }).results[0];
      expect(listedOpc.status).toBe('invalid');
      expect(listedOpc.diagnostics.some((d) => d.code === 'LISTED_OPC')).toBe(true);
      expect(listedOpc.suggestedFix).toBe('U62013MH2022OPC123456');
    });

    it('warns (not invalidates) on Listed PTC (rare debt-listed private company)', () => {
      const r = parseIdentifierBatch('L62013MH2020PTC123456', {
        currentYear: CURRENT_YEAR,
      }).results[0];
      expect(r.status).toBe('warning');
      expect(r.diagnostics.some((d) => d.code === 'LISTED_PRIVATE_COMPANY')).toBe(true);
    });

    it('rejects NIC 00000 and pre-1850 year', () => {
      const r = parseIdentifierBatch('U00000MH1800PTC000001', {
        currentYear: CURRENT_YEAR,
      }).results[0];
      expect(r.status).toBe('invalid');
      expect(r.diagnostics.map((d) => d.code)).toContain('NIC_ALL_ZEROS');
      expect(r.diagnostics.map((d) => d.code)).toContain('YEAR_TOO_EARLY');
    });

    it('catches CIN pasted with internal spaces and offers clean fix', () => {
      const r = parseIdentifierBatch('L17110 MH 1973 PLC 019786', {
        currentYear: CURRENT_YEAR,
      }).results[0];
      expect(r.status).toBe('invalid');
      expect(r.diagnostics.some((d) => d.code === 'INTERNAL_SEPARATORS')).toBe(true);
      expect(r.suggestedFix).toBe('L17110MH1973PLC019786');
    });
  });

  describe('LLPIN validation', () => {
    it('validates standard LLPIN format AAA-1234', () => {
      const r = parseIdentifierBatch('AAA-1234').results[0];
      expect(r.status).toBe('valid');
      expect(r.entityKind).toBe('LLPIN');
      expect(r.entityLabel).toBe('LLP');
      expect(r.listingStatus).toBe('Not applicable');
      expect(r.stateName).toBeNull();
      expect(r.incorporationYear).toBeNull();
      expect(r.registrationNumber).toBe('1234');
    });

    it('normalizes lowercase LLPIN', () => {
      const r = parseIdentifierBatch('aab-4821').results[0];
      expect(r.status).toBe('valid');
      expect(r.normalized).toBe('AAB-4821');
      expect(r.wasNormalizedCase).toBe(true);
    });

    it('catches missing hyphen and en-dash separator with exact fix', () => {
      const missing = parseIdentifierBatch('AAA1234').results[0];
      expect(missing.status).toBe('invalid');
      expect(missing.diagnostics.some((d) => d.code === 'LLPIN_MISSING_HYPHEN')).toBe(true);
      expect(missing.suggestedFix).toBe('AAA-1234');

      const enDash = parseIdentifierBatch('AAA–1234').results[0];
      expect(enDash.status).toBe('invalid');
      expect(enDash.diagnostics.some((d) => d.code === 'LLPIN_BAD_SEPARATOR')).toBe(true);
      expect(enDash.suggestedFix).toBe('AAA-1234');
    });

    it('rejects 0000 serial and malformed lengths', () => {
      expect(parseIdentifierBatch('AAA-0000').results[0].status).toBe('invalid');
      expect(parseIdentifierBatch('AA-1234').results[0].status).toBe('invalid');
      expect(parseIdentifierBatch('AAA-12345').results[0].status).toBe('invalid');
    });
  });

  describe('wrong ID type detection & duplicates', () => {
    it('recognizes mistakenly pasted GSTIN, PAN, FCRN, and DIN', () => {
      const { results } = parseIdentifierBatch(
        ['27AAFCF6518C1ZT', 'AAFCF6518C', 'F00123', '09876543'].join('\n')
      );
      expect(results[0].diagnostics[0].code).toBe('LOOKS_LIKE_GSTIN');
      expect(results[1].diagnostics[0].code).toBe('LOOKS_LIKE_PAN');
      expect(results[2].diagnostics[0].code).toBe('LOOKS_LIKE_FCRN');
      expect(results[3].diagnostics[0].code).toBe('LOOKS_LIKE_DIN');
    });

    it('tracks duplicate entries preserving original line numbers', () => {
      const { results, summary } = parseIdentifierBatch(
        'L17110MH1973PLC019786\n\nAAA-1234\nl17110mh1973plc019786'
      );
      expect(summary.total).toBe(3);
      expect(summary.unique).toBe(2);
      expect(summary.duplicateLines).toBe(1);
      expect(results[2].lineNumber).toBe(4);
      expect(results[2].isDuplicate).toBe(true);
      expect(results[2].duplicateOfLine).toBe(1);
    });
  });

  describe('export safety & bulk performance', () => {
    it('escapes formula injection attempts in CSV output', () => {
      const { results } = parseIdentifierBatch('=cmd|"/C calc"!A0');
      const csv = buildCsv(results);
      expect(csv).toContain("'=cmd");
    });

    it('handles 5,000 rows quickly without errors', () => {
      const lines = Array.from({ length: 5000 }, (_, i) => {
        const serial = String(i + 1).padStart(6, '0');
        return `U62013MH2023PTC${serial}`;
      }).join('\n');
      const { summary } = parseIdentifierBatch(lines, { currentYear: CURRENT_YEAR });
      expect(summary.total).toBe(5000);
      expect(summary.valid).toBe(5000);
      expect(summary.elapsedMs).toBeLessThan(1000);
    });
  });
});
