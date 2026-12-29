import type { CompanyTypeInfo } from '../types';

/**
 * Official MCA 3-letter Company Class / Ownership Type codes
 * appearing in positions 13–15 of a 21-character Indian CIN.
 */
export const COMPANY_TYPES: Record<string, CompanyTypeInfo> = {
  PTC: {
    code: 'PTC',
    label: 'Private Limited Company',
    shortLabel: 'Private Ltd',
    category: 'private',
    description: 'Company limited by shares with restricted share transfer and up to 200 members.',
  },
  PLC: {
    code: 'PLC',
    label: 'Public Limited Company',
    shortLabel: 'Public Ltd',
    category: 'public',
    description: 'Company limited by shares permitted to offer shares to the public.',
  },
  OPC: {
    code: 'OPC',
    label: 'One Person Company',
    shortLabel: 'OPC',
    category: 'opc',
    minYear: 2014,
    description: 'Private company with a single member/shareholder, introduced under the Companies Act, 2013.',
  },
  GOI: {
    code: 'GOI',
    label: 'Government of India Company',
    shortLabel: 'Central Govt',
    category: 'government',
    description: 'Central Public Sector Enterprise where the Union Government holds at least 51% paid-up capital.',
  },
  SGC: {
    code: 'SGC',
    label: 'State Government Company',
    shortLabel: 'State Govt',
    category: 'government',
    description: 'Company where one or more State Governments hold at least 51% paid-up capital.',
  },
  NPL: {
    code: 'NPL',
    label: 'Not-for-Profit Company (Section 8)',
    shortLabel: 'Section 8 / NPO',
    category: 'nonprofit',
    description: 'Licensed under Section 8 (formerly Section 25) for charitable, educational, or non-profit objects.',
  },
  FTC: {
    code: 'FTC',
    label: 'Subsidiary of a Foreign Company',
    shortLabel: 'Foreign Subsidiary',
    category: 'foreign',
    description: 'Indian subsidiary incorporated by a parent company registered outside India.',
  },
  GAP: {
    code: 'GAP',
    label: 'General Association — Public',
    shortLabel: 'Assoc. (Public)',
    category: 'association',
    description: 'Public company limited by guarantee or formed as an association/chamber.',
  },
  GAT: {
    code: 'GAT',
    label: 'General Association — Private',
    shortLabel: 'Assoc. (Private)',
    category: 'association',
    description: 'Private company limited by guarantee or formed as an association.',
  },
  ULL: {
    code: 'ULL',
    label: 'Public Company with Unlimited Liability',
    shortLabel: 'Unlimited (Public)',
    category: 'unlimited',
    description: 'Public company where members carry unlimited liability for company debts.',
  },
  ULT: {
    code: 'ULT',
    label: 'Private Company with Unlimited Liability',
    shortLabel: 'Unlimited (Private)',
    category: 'unlimited',
    description: 'Private company where members carry unlimited liability for company debts.',
  },
  FLC: {
    code: 'FLC',
    label: 'Financial Lease Company',
    shortLabel: 'Financial Lease',
    category: 'financial',
    description: 'Public company registered specifically for financial leasing activities.',
  },
  NPN: {
    code: 'NPN',
    label: 'Non-Profit Company (Legacy Code)',
    shortLabel: 'Non-Profit (Legacy)',
    category: 'nonprofit',
    description: 'Alternate/older MCA code for non-profit entities alongside NPL.',
    note: 'Standard MCA filings generally use NPL for Section 8 / Not-for-Profit companies.',
  },
};

/** Common mistakes people type instead of official 3-letter MCA codes. */
export const COMPANY_TYPE_SUGGESTIONS: Record<string, { suggested: string; reason: string }> = {
  PVT: { suggested: 'PTC', reason: 'MCA uses PTC (not PVT) for Private Limited companies.' },
  PRV: { suggested: 'PTC', reason: 'MCA uses PTC for Private Limited companies.' },
  PUB: { suggested: 'PLC', reason: 'MCA uses PLC (not PUB) for Public Limited companies.' },
  LTD: { suggested: 'PLC', reason: 'MCA uses PLC for Public Limited or PTC for Private Limited companies.' },
  NPO: { suggested: 'NPL', reason: 'MCA uses NPL (Not-for-Profit License) rather than NPO for Section 8 companies.' },
  S8C: { suggested: 'NPL', reason: 'Section 8 companies use NPL in positions 13–15 of the CIN.' },
  SEC: { suggested: 'NPL', reason: 'Section 8 companies use NPL in positions 13–15 of the CIN.' },
  GOV: { suggested: 'GOI', reason: 'Central government companies use GOI; state government companies use SGC.' },
  PSU: { suggested: 'GOI', reason: 'Central PSUs use GOI; state PSUs use SGC.' },
  FOR: { suggested: 'FTC', reason: 'Indian subsidiaries of foreign companies use FTC.' },
  OPO: { suggested: 'OPC', reason: 'One Person Companies use OPC.' },
  '0PC': { suggested: 'OPC', reason: 'Position 13 contains digit 0 instead of letter O.' },
  G0I: { suggested: 'GOI', reason: 'Position 14 contains digit 0 instead of letter O.' },
  G01: { suggested: 'GOI', reason: 'Contains digits 0/1 instead of letters O/I.' },
  LLP: { suggested: '', reason: 'LLPs do not have a 21-character CIN — they receive an 8-character LLPIN such as AAA-1234.' },
};

export const SORTED_COMPANY_TYPES: CompanyTypeInfo[] = Object.values(COMPANY_TYPES);
