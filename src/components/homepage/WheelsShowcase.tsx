import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import SsrCarousel from '@/components/elements/SsrCarousel';
import WheelCard from '@/components/elements/cards/WheelCard';
import { fetchWheelHome } from '@/libs/wheels';

/**
 * Homepage: short "Neu: Felgen" announcement + a few wheels.
 * Sits below the tyre sections so the tyre path stays first, and renders
 * nothing until wheels are live (no empty teaser).
 */
export default async function WheelsShowcase() {
  const { total, wheels } = await fetchWheelHome(8);
  if (!total || wheels.length < 2) return null;
  return (
    <section className="lg:pb-[70px] pb-14">
      <div className="custom-container">
        <div className="mb-6 flex flex-col gap-4 overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#12182B_0%,#1E3A8A_60%,#3A64F6_100%)] px-5 py-5 md:flex-row md:items-center md:justify-between md:px-7">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-semibold uppercase tracking-wide !text-mono-0">
              <Sparkles size={13} className="!text-mono-0" /> Neu bei Reifexa
            </p>
            <h2 className="mt-2 text-[24px] font-semibold leading-tight !text-mono-0 md:text-[30px]">Jetzt auch Felgen &amp; Kompletträder vergleichen</h2>
            <p className="mt-1 text-[15px] !text-white/80">
              {total.toLocaleString('de-DE')} Felgen im Preisvergleich – Suche nach Auto oder Größe, mit Live-Vorschau am Auto.
            </p>
          </div>
          <Link href="/felgen" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[12px] bg-mono-0 px-5 py-3 text-[15px] font-semibold text-[#16171A]">
            Alle Felgen ansehen <ArrowRight size={17} />
          </Link>
        </div>
        <SsrCarousel variant="products" autoplayMs={4200} ariaLabel="Neue Felgen">
          {wheels.map(w => (
            <WheelCard key={w._id} wheel={w} from="home-felgen" />
          ))}
        </SsrCarousel>
      </div>
    </section>
  );
}
