import { SITE_URL } from '@/lib/config/site';
import { POLICIES } from '@/lib/data/policies';
export default function sitemap() {
  const now = new Date();
  return [{ url: SITE_URL + '/', lastModified: now, priority: 1 }, ...Object.keys(POLICIES).map((s) => ({ url: SITE_URL + '/policy/' + s, lastModified: now, priority: 0.3 }))];
}
