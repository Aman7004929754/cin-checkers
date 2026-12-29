import type { NicLookupResult } from '../types';

/**
 * NIC (National Industrial Classification) 2-digit divisions.
 *
 * Important MCA nuance:
 * A company's CIN preserves the NIC code assigned at incorporation and is
 * not retroactively renumbered. Older companies carry NIC-2004 (or earlier)
 * codes, while post-2008 registrations increasingly follow NIC-2008.
 * Where division numbers changed meaning between editions (e.g., 17, 22, 62, 72),
 * we surface the edition context explicitly rather than guessing blindly.
 */
const NIC_2008_DIVISIONS: Record<string, string> = {
  '01': 'Crop and animal production, hunting and related services',
  '02': 'Forestry and logging',
  '03': 'Fishing and aquaculture',
  '05': 'Mining of coal and lignite',
  '06': 'Extraction of crude petroleum and natural gas',
  '07': 'Mining of metal ores',
  '08': 'Other mining and quarrying',
  '09': 'Mining support service activities',
  '10': 'Manufacture of food products',
  '11': 'Manufacture of beverages',
  '12': 'Manufacture of tobacco products',
  '13': 'Manufacture of textiles',
  '14': 'Manufacture of wearing apparel',
  '15': 'Manufacture of leather and related products',
  '16': 'Manufacture of wood and cork products',
  '17': 'Manufacture of paper and paper products',
  '18': 'Printing and reproduction of recorded media',
  '19': 'Manufacture of coke and refined petroleum products',
  '20': 'Manufacture of chemicals and chemical products',
  '21': 'Manufacture of pharmaceuticals and botanical products',
  '22': 'Manufacture of rubber and plastics products',
  '23': 'Manufacture of other non-metallic mineral products',
  '24': 'Manufacture of basic metals',
  '25': 'Manufacture of fabricated metal products',
  '26': 'Manufacture of computer, electronic and optical products',
  '27': 'Manufacture of electrical equipment',
  '28': 'Manufacture of machinery and equipment n.e.c.',
  '29': 'Manufacture of motor vehicles, trailers and semi-trailers',
  '30': 'Manufacture of other transport equipment',
  '31': 'Manufacture of furniture',
  '32': 'Other manufacturing',
  '33': 'Repair and installation of machinery and equipment',
  '35': 'Electricity, gas, steam and air conditioning supply',
  '36': 'Water collection, treatment and supply',
  '37': 'Sewerage',
  '38': 'Waste collection, treatment, disposal and recovery',
  '39': 'Remediation activities and waste management',
  '41': 'Construction of buildings',
  '42': 'Civil engineering',
  '43': 'Specialized construction activities',
  '45': 'Wholesale and retail trade of motor vehicles',
  '46': 'Wholesale trade (except motor vehicles)',
  '47': 'Retail trade (except motor vehicles)',
  '49': 'Land transport and transport via pipelines',
  '50': 'Water transport',
  '51': 'Air transport',
  '52': 'Warehousing and support activities for transportation',
  '53': 'Postal and courier activities',
  '55': 'Accommodation',
  '56': 'Food and beverage service activities',
  '58': 'Publishing activities',
  '59': 'Motion picture, video, TV, sound recording and music',
  '60': 'Programming and broadcasting activities',
  '61': 'Telecommunications',
  '62': 'Computer programming, consultancy and related activities',
  '63': 'Information service activities',
  '64': 'Financial service activities (except insurance and pension)',
  '65': 'Insurance, reinsurance and pension funding',
  '66': 'Activities auxiliary to financial services and insurance',
  '68': 'Real estate activities',
  '69': 'Legal and accounting activities',
  '70': 'Activities of head offices; management consultancy',
  '71': 'Architectural and engineering activities; testing',
  '72': 'Scientific research and development',
  '73': 'Advertising and market research',
  '74': 'Other professional, scientific and technical activities',
  '75': 'Veterinary activities',
  '77': 'Rental and leasing activities',
  '78': 'Employment activities',
  '79': 'Travel agency, tour operator and reservation services',
  '80': 'Security and investigation activities',
  '81': 'Services to buildings and landscape activities',
  '82': 'Office administrative, support and business activities',
  '84': 'Public administration and defence; social security',
  '85': 'Education',
  '86': 'Human health activities',
  '87': 'Residential care activities',
  '88': 'Social work activities without accommodation',
  '90': 'Creative, arts and entertainment activities',
  '91': 'Libraries, archives, museums and cultural activities',
  '92': 'Gambling and betting activities',
  '93': 'Sports, amusement and recreation activities',
  '94': 'Activities of membership organizations',
  '95': 'Repair of computers and personal/household goods',
  '96': 'Other personal service activities',
  '97': 'Activities of households as employers',
  '99': 'Activities of extraterritorial organizations',
};

const NIC_2004_DIVISIONS: Record<string, string> = {
  '01': 'Agriculture, hunting and related activities',
  '02': 'Forestry, logging and related activities',
  '05': 'Fishing and fish hatcheries',
  '10': 'Mining of coal and lignite; extraction of peat',
  '11': 'Extraction of crude petroleum and natural gas',
  '12': 'Mining of uranium and thorium ores',
  '13': 'Mining of metal ores',
  '14': 'Other mining and quarrying',
  '15': 'Manufacture of food products and beverages',
  '16': 'Manufacture of tobacco products',
  '17': 'Manufacture of textiles',
  '18': 'Manufacture of wearing apparel; dressing of fur',
  '19': 'Tanning and dressing of leather; footwear',
  '20': 'Manufacture of wood and cork products',
  '21': 'Manufacture of paper and paper products',
  '22': 'Publishing, printing and reproduction of recorded media',
  '23': 'Manufacture of coke, refined petroleum and nuclear fuel',
  '24': 'Manufacture of chemicals and chemical products',
  '25': 'Manufacture of rubber and plastics products',
  '26': 'Manufacture of other non-metallic mineral products',
  '27': 'Manufacture of basic metals',
  '28': 'Manufacture of fabricated metal products',
  '29': 'Manufacture of machinery and equipment n.e.c.',
  '30': 'Manufacture of office, accounting and computing machinery',
  '31': 'Manufacture of electrical machinery and apparatus',
  '32': 'Manufacture of radio, TV and communication equipment',
  '33': 'Manufacture of medical, precision and optical instruments',
  '34': 'Manufacture of motor vehicles, trailers and semi-trailers',
  '35': 'Manufacture of other transport equipment',
  '36': 'Manufacture of furniture; manufacturing n.e.c.',
  '37': 'Recycling',
  '40': 'Electricity, gas, steam and hot water supply',
  '41': 'Collection, purification and distribution of water',
  '45': 'Construction',
  '50': 'Sale, maintenance and repair of motor vehicles',
  '51': 'Wholesale trade and commission trade',
  '52': 'Retail trade; repair of personal and household goods',
  '55': 'Hotels and restaurants',
  '60': 'Land transport; transport via pipelines',
  '61': 'Water transport',
  '62': 'Air transport',
  '63': 'Supporting and auxiliary transport activities; travel agencies',
  '64': 'Post and telecommunications',
  '65': 'Financial intermediation (except insurance and pension)',
  '66': 'Insurance and pension funding',
  '67': 'Activities auxiliary to financial intermediation',
  '70': 'Real estate activities',
  '71': 'Renting of machinery and equipment',
  '72': 'Computer and related activities',
  '73': 'Research and development',
  '74': 'Other business activities',
  '75': 'Public administration and defence; social security',
  '80': 'Education',
  '85': 'Health and social work',
  '90': 'Sewage and refuse disposal, sanitation',
  '91': 'Activities of membership organizations n.e.c.',
  '92': 'Recreational, cultural and sporting activities',
  '93': 'Other service activities',
  '95': 'Activities of private households as employers',
  '99': 'Extra-territorial organizations and bodies',
};

/** Exact well-known 5-digit overrides for iconic sample precision */
const NIC_5_DIGIT_OVERRIDES: Record<string, { label: string; edition: 'NIC-2004' | 'NIC-2008' }> = {
  '62013': { label: 'Computer software support & consultancy', edition: 'NIC-2008' },
  '17110': { label: 'Preparation & spinning of textile fibres', edition: 'NIC-2004' },
  '22210': { label: 'Printing / legacy IT registry class', edition: 'NIC-2004' },
  '85110': { label: 'Hospital / legacy registry class', edition: 'NIC-2004' },
  '40101': { label: 'Generation & transmission of electric energy', edition: 'NIC-2004' },
  '74899': { label: 'Other business activities n.e.c.', edition: 'NIC-2004' },
};

/**
 * Looks up a 5-digit NIC code using incorporation year to pick the
 * most likely MoSPI NIC edition (NIC-2004 for legacy/pre-2010, NIC-2008 for newer).
 */
export function lookupNicCode(nic5: string, year: number | null): NicLookupResult {
  const division = nic5.slice(0, 2);

  if (nic5 === '99999') {
    return {
      code: nic5,
      division,
      description: 'Legacy / unspecified activity code',
      edition: 'Legacy',
      ambiguousNote: 'MCA often assigns 99999 to very old companies incorporated before standardized NIC adoption.',
    };
  }

  const prefer2004 = year !== null && year <= 2008;
  const primaryMap = prefer2004 ? NIC_2004_DIVISIONS : NIC_2008_DIVISIONS;
  const secondaryMap = prefer2004 ? NIC_2008_DIVISIONS : NIC_2004_DIVISIONS;
  const primaryEdition = prefer2004 ? 'NIC-2004' : 'NIC-2008';
  const secondaryEdition = prefer2004 ? 'NIC-2008' : 'NIC-2004';

  const exact = NIC_5_DIGIT_OVERRIDES[nic5];
  if (exact && (prefer2004 ? exact.edition === 'NIC-2004' : exact.edition === 'NIC-2008')) {
    return {
      code: nic5,
      division,
      description: exact.label,
      edition: exact.edition,
    };
  }

  const primary = primaryMap[division];
  const secondary = secondaryMap[division];

  if (primary) {
    const ambiguousNote =
      secondary && secondary.toLowerCase() !== primary.toLowerCase()
        ? `Under ${secondaryEdition}, division ${division} maps to "${secondary}". MCA retains legacy NIC codes unless updated.`
        : undefined;

    return {
      code: nic5,
      division,
      description: primary,
      edition: primaryEdition,
      ambiguousNote,
    };
  }

  if (secondary) {
    return {
      code: nic5,
      division,
      description: secondary,
      edition: secondaryEdition,
      ambiguousNote: `Matched under ${secondaryEdition} (not a standard division in ${primaryEdition}).`,
    };
  }

  return {
    code: nic5,
    division,
    description: `Unmapped industry division (${division})`,
    edition: 'Unknown',
    ambiguousNote: `Division ${division} is not a standard NIC-2004 or NIC-2008 division code.`,
  };
}
