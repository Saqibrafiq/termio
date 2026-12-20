/** "Hauptstraße 41, 91054 Erlangen" + "Erlangen" → "Hauptstraße 41, Erlangen". */
export function getShortAddress(address: string, city: string): string {
  const street = address.split(',')[0]?.trim() ?? address;
  return street === address ? address : `${street}, ${city}`;
}
