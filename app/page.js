import { getSettings, getGallery, DEFAULT_SETTINGS } from '@/lib/db';
import Site from './Site';

export const dynamic = 'force-dynamic';

export default async function Home() {
  let settings = DEFAULT_SETTINGS;
  let gallery = [];
  try {
    [settings, gallery] = await Promise.all([getSettings(), getGallery()]);
  } catch (e) {
    console.error(e.message);
  }

  const hero = gallery.find((p) => p.id === settings.heroId) || gallery[0] || null;

  const publicSettings = {
    phone: settings.phone,
    deposit: settings.deposit,
    bank: settings.bank,
    buffer: settings.buffer,
    services: settings.services,
  };

  return <Site settings={publicSettings} gallery={gallery} hero={hero} />;
}
