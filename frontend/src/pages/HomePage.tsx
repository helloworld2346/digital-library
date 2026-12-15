import { HeroBanner } from '../components/home/HeroBanner';
import { MostReadBooks } from '../components/home/MostReadBooks';
import { BookCarousel } from '../components/home/BookCarousel';
import { HomeSections } from '../components/home/HomeSections';

export function HomePage() {
  return (
    <main>
      <HeroBanner />
      <MostReadBooks />
      <BookCarousel />
      <HomeSections />
    </main>
  );
}
