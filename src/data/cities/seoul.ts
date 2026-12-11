import { menuVenues, type Venue } from '../venues';
import { importedVenues } from '../importedVenues';
import { seoulExemplaryVenues } from '../seoulExemplaryVenues';

const seoul: Venue[] = [...[...menuVenues, ...importedVenues].filter(v => v.city === 'Seoul'), ...seoulExemplaryVenues];
export default seoul;
