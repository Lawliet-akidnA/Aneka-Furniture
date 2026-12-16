import { Link } from 'react-router';
import { Clock, MapPin, MessageCircle, Phone, Search } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Card } from '@/components/ui/card.jsx';
import { STORE_PROFILE } from '@/config/store-profile.js';
import { usePageTitle } from '@/lib/use-page-title.js';

const { contact } = STORE_PROFILE;

function buildWhatsappUrl(number) {
  return number ? `https://wa.me/${number}` : null;
}

function ContactRow({ icon: Icon, label, value }) {
  return (
    <li className="flex gap-3">
      <Icon aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-wood" />
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </li>
  );
}

export default function HomePage() {
  usePageTitle();
  const whatsappUrl = buildWhatsappUrl(contact.whatsappNumber);

  return (
    <>
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-bold tracking-[0.16em] text-wood">SELAMAT DATANG</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{STORE_PROFILE.name}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{STORE_PROFILE.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/progres"><Search aria-hidden="true" size={18} /> Lihat Progres Pesanan</Link>
            </Button>
            {whatsappUrl && (
              <Button asChild variant="secondary" size="lg">
                <a href={whatsappUrl} target="_blank" rel="noreferrer">
                  <MessageCircle aria-hidden="true" size={18} /> Hubungi via WhatsApp
                </a>
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section aria-labelledby="tentang">
          <h2 id="tentang" className="font-display text-xl font-bold">Tentang Kami</h2>
          <p className="mt-3 max-w-3xl leading-7 text-muted">{STORE_PROFILE.about}</p>
        </section>

        <section aria-labelledby="layanan">
          <h2 id="layanan" className="font-display text-xl font-bold">Keunggulan Kami</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {STORE_PROFILE.services.map((service) => (
              <li key={service.title}>
                <Card className="h-full p-5">
                  <h3 className="font-display font-bold">{service.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{service.description}</p>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="cara-pesan">
          <h2 id="cara-pesan" className="font-display text-xl font-bold">Cara Memesan</h2>
          <ol className="mt-4 space-y-3">
            {STORE_PROFILE.orderSteps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{index + 1}</span>
                <p className="pt-1">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="kontak">
          <h2 id="kontak" className="font-display text-xl font-bold">Hubungi &amp; Kunjungi Kami</h2>
          <Card className="mt-4 p-5">
            <ul className="space-y-4">
              <ContactRow icon={MapPin} label="Alamat" value={contact.address} />
              <ContactRow icon={Phone} label="Telepon" value={contact.phone} />
              <ContactRow icon={Clock} label="Jam buka" value={contact.openingHours} />
            </ul>
          </Card>
        </section>
      </div>
    </>
  );
}
