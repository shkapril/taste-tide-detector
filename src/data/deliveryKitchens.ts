/**
 * Delivery-only kitchens are excluded on evidence, never on a guess: multiple brands, long names,
 * industrial addresses or the word "delivery" alone do not prove absence of seating or a counter.
 * Evidence accepted: (1) the registered name itself says dark/ghost/cloud/virtual/delivery kitchen,
 * Deliveroo Editions, or is Deliveroo's own site; (2) the registered address is inside a facility whose
 * operator or planning record describes it as delivery-only. Add a site only with such a source.
 */
const namePattern = /\b(?:dark|ghosts?|cloud|virtual|delivery)[\s-]+kitchens?\b|\bdeliveroo[\s-]+editions\b|^deliveroo\b/i;

/** [postcode, address pattern, operator, source checked 2026-12-10] */
export const deliveryOnlySites: [string, RegExp, string, string][] = [
  ['N7 8XH', /\bUNIT 4 ROMAN WAY INDUSTRIAL ESTATE/, 'Deliveroo Editions', 'https://democracy.islington.gov.uk/mgAi.aspx?ID=40408'],
  ['SE23 1AG', /3-4 DULWICH BUSINESS CENTRE/, 'Deliveroo Editions', 'https://www.standard.co.uk/business/deliveroo-open-dark-kitchens-london-areas-acton-dulwich-brent-cross-b973340.html'],
  ['W3 7QE', /33 ACTON PARK ESTATE/, 'Deliveroo Editions', 'https://www.standard.co.uk/business/deliveroo-open-dark-kitchens-london-areas-acton-dulwich-brent-cross-b973340.html'],
  ['NW2 7LN', /2 PHOENIX INDUSTRIAL ESTATE/, 'Deliveroo Editions', 'https://www.standard.co.uk/business/deliveroo-open-dark-kitchens-london-areas-acton-dulwich-brent-cross-b973340.html'],
  ['SE14 5RS', /\b9,? BRITISH WHARF/, 'Deliveroo Editions', 'http://transpont.blogspot.com/search/label/dark%20kitchens'],
  ['W10 6AU', /UNIT 8, MITRE BRIDGE INDUSTRIAL PARK/, 'Deliveroo Editions', 'https://ratings.food.gov.uk/business/1810238/deliveroo-editions-mitre-way/online-ratings'],
  ['SW18 5JS', /UNIT 4 271 MERTON ROAD/, 'Deliveroo Editions', 'https://deliveroo.co.uk/menu/london/wandsworth-editions/dishoom-editions-wnw'],
  ['SW11 5BA', /UNIT 15A PARKFIELD INDUSTRIAL ESTATE/, 'Deliveroo Editions', 'https://ratings.food.gov.uk/business/1703045/deliveroo-editions-battersea-2-london'],
  ['SW8 4DE', /76 - 82 STEWARTS ROAD/, 'Deliveroo Editions / Encore Kitchens', 'https://www.bleecker.co.uk/locations/battersea/'],
  ['NW9 8XG', /KNIGHTSBRIDGE HOUSE/, 'Encore Kitchens', 'https://www.encorekitchens.co.uk/dark-kitchens'],
  ['NW5 3EW', /JML/, 'Encore Kitchens', 'https://www.encorekitchens.co.uk/dark-kitchens'],
  ['N15 4QF', /110-118 MARKFIELD ROAD/, 'Encore Kitchens', 'https://www.encorekitchens.co.uk/dark-kitchens'],
  ['SE15 1TF', /107-109, ORMSIDE STREET/, 'Encore Kitchens', 'https://foodstarsuk.com/locations/peckham/'],
  ['W3 8DU', /\b6A GREENOCK ROAD/, 'Encore Kitchens', 'https://www.encorekitchens.co.uk/dark-kitchens'],
  ['SW18 4LT', /\b29 LYDDEN ROAD/, 'Encore Kitchens', 'https://www.encorekitchens.co.uk/ghost-kitchens'],
  ['UB8 2RT', /ESKDALE ROAD/, 'Cloud iX Kitchens', 'https://go-kitchens.com/'],
];

export function isDeliveryKitchen(name: string, address = ''): boolean {
  if (namePattern.test(name.trim())) return true;
  const a = address.toUpperCase().replace(/\s+/g, ' ');
  return deliveryOnlySites.some(([postcode, pattern]) => a.includes(postcode) && pattern.test(a));
}
