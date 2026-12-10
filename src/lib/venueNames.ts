import type { Venue } from '../data/venues';

/** Dataset names are Latin; original local names remain available for Korean and search. */
export function venueDisplayName(venue: Pick<Venue, 'name' | 'localName'>, lang: 'en' | 'ko'): string {
  return lang === 'ko' ? venue.localName || venue.name : venue.name;
}