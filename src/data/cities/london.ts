import { menuVenues, type Venue } from '../venues';
import { importedVenues } from '../importedVenues';
import { londonFsaVenues } from '../londonFsaVenues';

const london: Venue[] = [...[...menuVenues, ...importedVenues].filter(v => v.city === 'London'), ...londonFsaVenues];
export default london;
