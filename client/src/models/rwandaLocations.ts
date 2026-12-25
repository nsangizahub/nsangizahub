export interface RwandaProvinceDistricts {
  province: string;
  districts: readonly string[];
}

/**
 * All 30 official districts of Rwanda, grouped by province.
 */
export const RWANDA_DISTRICTS_BY_PROVINCE: readonly RwandaProvinceDistricts[] = [
  {
    province: 'City of Kigali',
    districts: ['Gasabo', 'Kicukiro', 'Nyarugenge'],
  },
  {
    province: 'Eastern Province',
    districts: [
      'Bugesera',
      'Gatsibo',
      'Kayonza',
      'Kirehe',
      'Ngoma',
      'Nyagatare',
      'Rwamagana',
    ],
  },
  {
    province: 'Northern Province',
    districts: ['Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo'],
  },
  {
    province: 'Southern Province',
    districts: [
      'Gisagara',
      'Huye',
      'Kamonyi',
      'Muhanga',
      'Nyamagabe',
      'Nyanza',
      'Nyaruguru',
      'Ruhango',
    ],
  },
  {
    province: 'Western Province',
    districts: [
      'Karongi',
      'Ngororero',
      'Nyabihu',
      'Nyamasheke',
      'Rubavu',
      'Rusizi',
      'Rutsiro',
    ],
  },
] as const;

export const ALL_RWANDA_DISTRICTS: readonly string[] =
  RWANDA_DISTRICTS_BY_PROVINCE.flatMap((group) => group.districts);

export const DEFAULT_RWANDA_DISTRICT = 'Gasabo';
