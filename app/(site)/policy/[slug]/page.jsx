import { notFound } from 'next/navigation';
import { POLICIES, POLICIES_REVIEWED } from '@/lib/data/policies';

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(POLICIES).map((slug) => ({ slug }));
export async function generateMetadata({ params }) {
  const p = POLICIES[(await params).slug];
  return p ? { title: p.title, robots: { index: true, follow: true } } : {};
}

export default async function PolicyPage({ params }) {
  const slug = (await params).slug;
  const p = POLICIES[slug];
  if (!p) notFound();
  return (
    <main>
      <div className="pagehead"><h1 style={{ fontSize: 'clamp(36px,6vw,64px)' }}>{p.title}</h1></div>
      <div className="prose pagehead">
        {!POLICIES_REVIEWED && <p className="draft">Draft text. The owner must read this and confirm the days and windows before launch (set POLICIES_REVIEWED to true in lib/policies.js to hide this note).</p>}
        {p.body.map(([h, t]) => (<section key={h}><h2>{h}</h2><p>{t}</p></section>))}
        <p><a href="/policy/shipping">Shipping</a> · <a href="/policy/refunds">Refunds</a> · <a href="/policy/privacy">Privacy</a> · <a href="/policy/terms">Terms</a></p>
      </div>
    </main>
  );
}
