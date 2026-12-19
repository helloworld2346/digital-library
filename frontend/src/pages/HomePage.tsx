import { useEffect } from 'react';
import { HomeTopSection } from '../components/home/HomeTopSection';
import { HomeSections } from '../components/home/HomeSections';
import { useUIStore } from '../store/uiStore';

export function HomePage() {
  const setActiveHomeSection = useUIStore((s) => s.setActiveHomeSection);

  useEffect(() => {
    setActiveHomeSection('books');
  }, [setActiveHomeSection]);

  return (
    <main>
      <HomeTopSection />
      <HomeSections />
    </main>
  );
}
