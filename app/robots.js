import { SITE_URL } from '@/lib/config/site';

// Search engines and AI crawlers may read the public pages. Private pages (cart, orders, profile, retailer and admin areas) stay closed.
const PRIVATE = ['/api/', '/cart', '/order/', '/track', '/profile', '/retail/', '/ansh'];
const AI = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended'];

export default function robots() {
  return { rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE }, { userAgent: AI, allow: ['/', '/llms.txt'], disallow: PRIVATE }], sitemap: SITE_URL + '/sitemap.xml' };
}
