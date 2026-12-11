import { menuVenues, type Venue } from '../venues';
import { importedVenues } from '../importedVenues';
import { londonFsaVenues } from '../londonFsaVenues';
import { isDeliveryKitchen } from '../deliveryKitchens';
import { brandOf } from '../../lib/brands';

// These approved worldwide mega chains are excluded everywhere, including older curated FSA rows.
// Chipotle, Five Guys and other smaller foreign chains remain available as Global chains.
const EXCLUDED_CHAINS = new Set([
  'Starbucks', 'The Coffee Bean & Tea Leaf', "Dunkin'", 'Baskin Robbins', 'Krispy Kreme',
  'Caffe Pascucci', 'Gong Cha', "McDonald's", 'Burger King', 'Subway', 'KFC',
]);

const london: Venue[] = [...[...menuVenues, ...importedVenues].filter(v => v.city === 'London'), ...londonFsaVenues]
  .filter(v => !EXCLUDED_CHAINS.has(brandOf(v)?.name ?? ''))
  .filter(v => !isDeliveryKitchen(v.name, v.address));
export default london;
