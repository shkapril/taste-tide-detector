import { menuVenues, type Venue } from '../venues';
import { importedVenues } from '../importedVenues';
import { seoulExemplaryVenues } from '../seoulExemplaryVenues';
import { seoulLicenceVenues } from '../seoulLicenceVenues';

const seoul: Venue[] = [...[...menuVenues, ...importedVenues].filter(v => v.city === 'Seoul'), ...seoulExemplaryVenues, ...seoulLicenceVenues];
export default seoul;
