const FIRST_NAMES = [
  'Jonas',
  'Mia',
  'Lukas',
  'Emma',
  'Leon',
  'Hannah',
  'Elias',
  'Sofia',
  'Noah',
  'Lina',
  'Paul',
  'Clara',
  'Ben',
  'Lea',
  'Finn',
  'Marie',
  'Emir',
  'Zeynep',
  'Mateo',
  'Amira',
];

const LAST_NAMES = [
  'Weber',
  'Krüger',
  'Schmitt',
  'Lorenz',
  'Bauer',
  'Keller',
  'Hahn',
  'Brandt',
  'Vogel',
  'Kraus',
  'Seidel',
  'Winter',
  'Sommer',
  'Fuchs',
  'Peters',
  'Arslan',
  'Nowak',
  'Popescu',
];

/** Picks an index in [0, length). Injected so tests are deterministic. */
export type PickIndex = (length: number) => number;

const UINT32_RANGE = 2 ** 32;

/** Scales a random 32-bit value to [0, length), so every name is equally likely (no modulo bias). */
export const pickRandomIndex: PickIndex = (length) => {
  const [value = 0] = crypto.getRandomValues(new Uint32Array(1));
  return Math.floor((value / UINT32_RANGE) * length);
};

/** A realistic, clearly fictional patient name, for example "Jonas Weber (Demo)". */
export function createDemoPatientName(pickIndex: PickIndex = pickRandomIndex): string {
  const firstName = FIRST_NAMES[pickIndex(FIRST_NAMES.length)] ?? 'Jonas';
  const lastName = LAST_NAMES[pickIndex(LAST_NAMES.length)] ?? 'Weber';
  return `${firstName} ${lastName} (Demo)`;
}
