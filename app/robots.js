import { SITE_URL } from '@/lib/config/site';
export default function robots() {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/cart', '/order/', '/track'] }], sitemap: SITE_URL + '/sitemap.xml' };
}
