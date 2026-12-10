import { menuVenues, type Venue } from '../venues';
import { importedVenues } from '../importedVenues';
import { londonFsaVenues } from '../londonFsaVenues';
import { isDeliveryKitchen } from '../deliveryKitchens';

const london: Venue[] = [...[...menuVenues, ...importedVenues].filter(v => v.city === 'London'), ...londonFsaVenues]
  .filter(v => !isDeliveryKitchen(v.name, v.address));
export default london;
