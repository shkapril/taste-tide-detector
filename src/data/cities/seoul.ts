import { menuVenues, type Venue } from '../venues';
import { importedVenues } from '../importedVenues';

const seoul: Venue[] = [...menuVenues, ...importedVenues].filter(v => v.city === 'Seoul');
export default seoul;
