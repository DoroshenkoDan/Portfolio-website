import useMediaQuery from '@/hooks/useMediaQuery';
import DeviceModel from './DeviceModel';
import {laptop, phone} from './deviceConfig';

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = '(max-width: 767.98px)';

// a phone on phone-sized screens, a laptop everywhere else; only the one shown gets loaded
export default function ProjectDevice() {
  const mobile = useMediaQuery(MOBILE_QUERY);
  const device = mobile ? phone : laptop;
  return <DeviceModel key={device.file} device={device}/>;
}
