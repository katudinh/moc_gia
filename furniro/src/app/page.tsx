import { Hero } from '@/components/home/Hero';
import { BrowseRange } from '@/components/home/BrowseRange';
import { OurProducts } from '@/components/home/OurProducts';
import { Rooms } from '@/components/home/Rooms';
import { Gallery } from '@/components/home/Gallery';
import { fetchServerProducts } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const items = await fetchServerProducts();
  return (
    <>
      <Hero />
      <BrowseRange />
      <OurProducts items={items} />
      <Rooms />
      <Gallery />
    </>
  );
}
