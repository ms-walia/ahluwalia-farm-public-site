import RetailNotify from './RetailNotify';
import { PHONE_DISPLAY, WA_NUMBER, FSSAI } from '@/lib/config/site';

export default function RetailFooter() {
  return (
    <footer className="rt-foot">
      <div className="rt-foot__in">
        <div><b>Ahluwalia Farm</b><p>Raw honey and cage-free eggs. Amritsar, Punjab.</p></div>
        <div><b>Talk to us</b><p><a href={'https://wa.me/' + WA_NUMBER} target="_blank" rel="noopener">WhatsApp {PHONE_DISPLAY}</a></p><RetailNotify /></div>
        <div><b>Licence</b><p>FSSAI {FSSAI}</p></div>
      </div>
      <p className="rt-foot__fine">This page is for our retail partners. <a href="/">Go to the main site</a></p>
    </footer>
  );
}
