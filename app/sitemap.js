import { SITE_URL } from '@/lib/config/site';
import { POLICIES } from '@/lib/data/policies';
export default function sitemap() {
  const now = new Date('2026-12-25');
  return [{ url: SITE_URL + '/', lastModified: now, priority: 1 }, { url: SITE_URL + '/gulkand', lastModified: now, priority: 0.8 }, { url: SITE_URL + '/eggs', lastModified: now, priority: 0.8 }, { url: SITE_URL + '/products', lastModified: now, priority: 0.8 }, ...Object.keys(POLICIES).map((s) => ({ url: SITE_URL + '/policy/' + s, lastModified: now, priority: 0.3 }))];
}
