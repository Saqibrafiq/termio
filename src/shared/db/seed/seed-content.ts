/**
 * Fictional demo content. Every doctor, practice, phone number and patient is invented;
 * the first twelve doctors match the design screenshots.
 */

export const SPECIALTIES = [
  { slug: 'general-practice', name: 'General practice' },
  { slug: 'dentistry', name: 'Dentistry' },
  { slug: 'dermatology', name: 'Dermatology' },
  { slug: 'ophthalmology', name: 'Ophthalmology' },
  { slug: 'paediatrics', name: 'Paediatrics' },
  { slug: 'gynaecology', name: 'Gynaecology' },
  { slug: 'orthopaedics', name: 'Orthopaedics' },
  { slug: 'cardiology', name: 'Cardiology' },
  { slug: 'ent', name: 'ENT' },
  { slug: 'psychotherapy', name: 'Psychotherapy' },
  { slug: 'neurology', name: 'Neurology' },
] as const;

export type SpecialtySlug = (typeof SPECIALTIES)[number]['slug'];
export type City = 'Erlangen' | 'Nuremberg' | 'Munich';
export type Insurance = 'statutory' | 'private';

export type DoctorProfile = {
  firstName: string;
  lastName: string;
  specialty: SpecialtySlug;
  city: City;
  street: string;
  postalCode: string;
  languages: string[];
  insurance: Insurance[];
};

const both: Insurance[] = ['statutory', 'private'];

export const DOCTOR_PROFILES: DoctorProfile[] = [
  // From the design.
  {
    firstName: 'Lena',
    lastName: 'Hoffmann',
    specialty: 'general-practice',
    city: 'Erlangen',
    street: 'Hauptstraße 41',
    postalCode: '91054',
    languages: ['de', 'en', 'tr'],
    insurance: both,
  },
  {
    firstName: 'Mehmet',
    lastName: 'Yıldız',
    specialty: 'cardiology',
    city: 'Nuremberg',
    street: 'Königstraße 18',
    postalCode: '90402',
    languages: ['de', 'tr'],
    insurance: both,
  },
  {
    firstName: 'Sophie',
    lastName: 'Brandt',
    specialty: 'dermatology',
    city: 'Munich',
    street: 'Leopoldstraße 72',
    postalCode: '80802',
    languages: ['de', 'en', 'fr'],
    insurance: ['private'],
  },
  {
    firstName: 'Tobias',
    lastName: 'Schäfer',
    specialty: 'orthopaedics',
    city: 'Erlangen',
    street: 'Nürnberger Straße 9',
    postalCode: '91052',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Anna',
    lastName: 'Lehmann',
    specialty: 'paediatrics',
    city: 'Munich',
    street: 'Sendlinger Straße 27',
    postalCode: '80331',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Katarzyna',
    lastName: 'Nowak',
    specialty: 'gynaecology',
    city: 'Nuremberg',
    street: 'Fürther Straße 112',
    postalCode: '90429',
    languages: ['de', 'en', 'pl'],
    insurance: both,
  },
  {
    firstName: 'Felix',
    lastName: 'Wagner',
    specialty: 'ent',
    city: 'Erlangen',
    street: 'Goethestraße 3',
    postalCode: '91054',
    languages: ['de'],
    insurance: ['statutory'],
  },
  {
    firstName: 'Miriam',
    lastName: 'Schulz',
    specialty: 'psychotherapy',
    city: 'Munich',
    street: 'Maximilianstraße 15',
    postalCode: '80539',
    languages: ['de', 'en'],
    insurance: ['private'],
  },
  {
    firstName: 'Elif',
    lastName: 'Demir',
    specialty: 'general-practice',
    city: 'Nuremberg',
    street: 'Pirckheimerstraße 50',
    postalCode: '90408',
    languages: ['de', 'tr', 'en'],
    insurance: both,
  },
  {
    firstName: 'Paul',
    lastName: 'Neumann',
    specialty: 'ophthalmology',
    city: 'Munich',
    street: 'Rosenheimer Straße 88',
    postalCode: '81669',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Clara',
    lastName: 'Weiß',
    specialty: 'neurology',
    city: 'Erlangen',
    street: 'Schillerstraße 21',
    postalCode: '91054',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Lukas',
    lastName: 'Becker',
    specialty: 'dentistry',
    city: 'Nuremberg',
    street: 'Äußere Laufer Gasse 6',
    postalCode: '90403',
    languages: ['de', 'en'],
    insurance: both,
  },
  // Added to reach 36 doctors.
  {
    firstName: 'Hannah',
    lastName: 'Richter',
    specialty: 'dermatology',
    city: 'Erlangen',
    street: 'Bismarckstraße 14',
    postalCode: '91054',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Yusuf',
    lastName: 'Aydın',
    specialty: 'dentistry',
    city: 'Erlangen',
    street: 'Luitpoldstraße 30',
    postalCode: '91052',
    languages: ['de', 'tr', 'ar'],
    insurance: both,
  },
  {
    firstName: 'Olga',
    lastName: 'Petrova',
    specialty: 'general-practice',
    city: 'Munich',
    street: 'Schwanthalerstraße 44',
    postalCode: '80336',
    languages: ['de', 'ru', 'en'],
    insurance: both,
  },
  {
    firstName: 'Sebastian',
    lastName: 'Hofer',
    specialty: 'orthopaedics',
    city: 'Munich',
    street: 'Nymphenburger Straße 120',
    postalCode: '80636',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Leila',
    lastName: 'Haddad',
    specialty: 'gynaecology',
    city: 'Munich',
    street: 'Lindwurmstraße 63',
    postalCode: '80337',
    languages: ['de', 'ar', 'en'],
    insurance: both,
  },
  {
    firstName: 'Markus',
    lastName: 'Vogt',
    specialty: 'ent',
    city: 'Nuremberg',
    street: 'Allersberger Straße 25',
    postalCode: '90461',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Julia',
    lastName: 'Brenner',
    specialty: 'paediatrics',
    city: 'Nuremberg',
    street: 'Bucher Straße 81',
    postalCode: '90419',
    languages: ['de', 'en'],
    insurance: ['statutory'],
  },
  {
    firstName: 'Andrii',
    lastName: 'Kovalenko',
    specialty: 'general-practice',
    city: 'Nuremberg',
    street: 'Gostenhofer Hauptstraße 19',
    postalCode: '90443',
    languages: ['de', 'uk', 'ru'],
    insurance: both,
  },
  {
    firstName: 'Sarah',
    lastName: 'Lindner',
    specialty: 'psychotherapy',
    city: 'Erlangen',
    street: 'Werner-von-Siemens-Straße 7',
    postalCode: '91052',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Thomas',
    lastName: 'Albrecht',
    specialty: 'cardiology',
    city: 'Munich',
    street: 'Leopoldstraße 151',
    postalCode: '80804',
    languages: ['de', 'en'],
    insurance: ['private'],
  },
  {
    firstName: 'Nadia',
    lastName: 'Rahimi',
    specialty: 'ophthalmology',
    city: 'Nuremberg',
    street: 'Johannisstraße 58',
    postalCode: '90419',
    languages: ['de', 'ar', 'en'],
    insurance: both,
  },
  {
    firstName: 'Florian',
    lastName: 'Seidel',
    specialty: 'neurology',
    city: 'Munich',
    street: 'Dachauer Straße 92',
    postalCode: '80335',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Agnieszka',
    lastName: 'Wójcik',
    specialty: 'dentistry',
    city: 'Munich',
    street: 'Ungererstraße 36',
    postalCode: '80805',
    languages: ['de', 'pl', 'en'],
    insurance: both,
  },
  {
    firstName: 'Matthias',
    lastName: 'Engel',
    specialty: 'general-practice',
    city: 'Erlangen',
    street: 'Drausnickstraße 12',
    postalCode: '91052',
    languages: ['de'],
    insurance: ['statutory'],
  },
  {
    firstName: 'Laura',
    lastName: 'Kaiser',
    specialty: 'dermatology',
    city: 'Nuremberg',
    street: 'Karolinenstraße 40',
    postalCode: '90402',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Can',
    lastName: 'Özdemir',
    specialty: 'orthopaedics',
    city: 'Nuremberg',
    street: 'Wölckernstraße 11',
    postalCode: '90459',
    languages: ['de', 'tr'],
    insurance: both,
  },
  {
    firstName: 'Verena',
    lastName: 'Huber',
    specialty: 'paediatrics',
    city: 'Munich',
    street: 'Belgradstraße 9',
    postalCode: '80796',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Daniel',
    lastName: 'Graf',
    specialty: 'cardiology',
    city: 'Erlangen',
    street: 'Sieboldstraße 5',
    postalCode: '91052',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Irina',
    lastName: 'Sokolova',
    specialty: 'psychotherapy',
    city: 'Nuremberg',
    street: 'Maxplatz 22',
    postalCode: '90403',
    languages: ['de', 'ru', 'uk'],
    insurance: both,
  },
  {
    firstName: 'Stefan',
    lastName: 'Maier',
    specialty: 'ent',
    city: 'Munich',
    street: 'Tegernseer Landstraße 70',
    postalCode: '81541',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Fatima',
    lastName: 'Bakr',
    specialty: 'general-practice',
    city: 'Munich',
    street: 'Landsberger Straße 104',
    postalCode: '80339',
    languages: ['de', 'ar'],
    insurance: ['statutory'],
  },
  {
    firstName: 'Johannes',
    lastName: 'Ziegler',
    specialty: 'ophthalmology',
    city: 'Erlangen',
    street: 'Henkestraße 26',
    postalCode: '91054',
    languages: ['de', 'en'],
    insurance: both,
  },
  {
    firstName: 'Marta',
    lastName: 'Kowalczyk',
    specialty: 'gynaecology',
    city: 'Erlangen',
    street: 'Sedanstraße 2',
    postalCode: '91052',
    languages: ['de', 'pl'],
    insurance: both,
  },
  {
    firstName: 'Benedikt',
    lastName: 'Arnold',
    specialty: 'neurology',
    city: 'Nuremberg',
    street: 'Bahnhofstraße 13',
    postalCode: '90402',
    languages: ['de', 'en'],
    insurance: both,
  },
];

/** Weekly hours: index 0 = Monday … 6 = Sunday; each day is a list of `HH:MM` ranges. */
export type WeeklyHours = [string, string][][];

/** Dr. Hoffmann's hours exactly as the design's "Opening hours" card shows them. */
export const DEMO_DOCTOR_HOURS: WeeklyHours = [
  [
    ['08:00', '12:00'],
    ['14:00', '18:00'],
  ],
  [
    ['08:00', '12:00'],
    ['14:00', '18:00'],
  ],
  [['08:00', '12:00']],
  [
    ['08:00', '12:00'],
    ['14:00', '19:00'],
  ],
  [['08:00', '13:00']],
  [],
  [],
];

export const HOURS_TEMPLATES: WeeklyHours[] = [
  // Full days with a lunch break.
  [
    [
      ['08:00', '12:00'],
      ['14:00', '17:00'],
    ],
    [
      ['08:00', '12:00'],
      ['14:00', '17:00'],
    ],
    [
      ['08:00', '12:00'],
      ['14:00', '17:00'],
    ],
    [
      ['08:00', '12:00'],
      ['14:00', '17:00'],
    ],
    [['08:00', '12:00']],
    [],
    [],
  ],
  // Half days, alternating mornings and afternoons.
  [
    [['08:00', '13:00']],
    [['13:00', '19:00']],
    [['08:00', '13:00']],
    [['13:00', '19:00']],
    [['08:00', '13:00']],
    [],
    [],
  ],
  // Compact days with a short lunch.
  [
    [
      ['09:00', '12:30'],
      ['13:30', '16:00'],
    ],
    [
      ['09:00', '12:30'],
      ['13:30', '16:00'],
    ],
    [
      ['09:00', '12:30'],
      ['13:30', '16:00'],
    ],
    [
      ['09:00', '12:30'],
      ['13:30', '16:00'],
    ],
    [['09:00', '12:00']],
    [],
    [],
  ],
  // Late opening and a Saturday morning.
  [
    [
      ['10:00', '14:00'],
      ['15:00', '19:00'],
    ],
    [
      ['10:00', '14:00'],
      ['15:00', '19:00'],
    ],
    [['08:00', '12:00']],
    [
      ['10:00', '14:00'],
      ['15:00', '19:00'],
    ],
    [],
    [['09:00', '12:00']],
    [],
  ],
];

export const DEMO_DOCTOR_BIO =
  'Dr. Lena Hoffmann has run her family practice in Erlangen’s old town since 2016. She looks after adults and teenagers, from check-ups and vaccinations to long-term care for diabetes and high blood pressure. Appointments are 20 minutes, so there is time to talk.';

export const FOCUS_TAGS: Record<SpecialtySlug, string[]> = {
  'general-practice': [
    'Check-ups',
    'Vaccinations',
    'Diabetes care',
    'Blood pressure',
    'Travel medicine',
  ],
  dentistry: ['Check-ups', 'Cleaning', 'Fillings', 'Implants'],
  dermatology: ['Skin checks', 'Acne', 'Allergies', 'Eczema'],
  ophthalmology: ['Eye tests', 'Glasses', 'Glaucoma', 'Cataracts'],
  paediatrics: ['Check-ups', 'Vaccinations', 'Child development', 'Teenagers'],
  gynaecology: ['Check-ups', 'Pregnancy care', 'Contraception', 'Menopause'],
  orthopaedics: ['Back pain', 'Sports injuries', 'Joints', 'Physiotherapy plans'],
  cardiology: ['ECG', 'Blood pressure', 'Heart rhythm', 'Prevention'],
  ent: ['Hearing tests', 'Sinuses', 'Allergies', 'Voice'],
  psychotherapy: ['First consultation', 'Anxiety', 'Stress', 'Couples'],
  neurology: ['Headaches', 'Sleep', 'Nerve conduction', 'Memory'],
};

export const ACCESS_NOTES = [
  'Ground floor, step-free access',
  '1st floor, lift available',
  '2nd floor, lift available',
  '3rd floor, no lift',
];

export const CITY_AREA_CODES: Record<City, string> = {
  Erlangen: '09131',
  Nuremberg: '0911',
  Munich: '089',
};

/** Fictional patients for the demo doctor's calendar (surnames match the design's week view). */
export const SEED_PATIENT_NAMES = [
  'Sabine Krause',
  'Aylin Kaya',
  'Julia Fischer',
  'Lukas Meyer',
  'Martin Schmidt',
  'Johanna Weber',
  'Thomas Richter',
  'Fatma Öztürk',
  'Helga Wolf',
  'Karl Braun',
  'Eva Hartmann',
  'Peter Lang',
  'Nesrin Yilmaz',
  'Carla Vogel',
  'Daniel Koch',
  'Ralf Becker',
  'Ines Schulz',
  'Miriam Roth',
  'Bernd Frank',
  'Omar Arslan',
];

/** Short, non-medical reasons (the form asks people not to enter health information). */
export const VISIT_REASONS = [
  'Check-up',
  'Follow-up',
  'Vaccination',
  'Prescription renewal',
  'Test results',
];

export const TIME_OFF_REASONS = ['Conference', 'Holiday', 'Training'];
