import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useAudioStore } from '../../store/audioStore';

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);
  const isPlayerVisible = useAudioStore((s) => s.isPlayerVisible);
  const isMinimized = useAudioStore((s) => s.isMinimized);

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > 360);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const shiftUp = isPlayerVisible && !isMinimized;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Cuộn lên đầu trang"
      title="Lên đầu trang"
      className={`fixed right-5 z-40 flex h-11 w-11 items-center justify-center rounded-xl border border-black/[0.1] bg-white/92 text-apple-ink shadow-apple-lg backdrop-blur-md transition-all duration-300 ease-apple hover:-translate-y-0.5 hover:border-ruby-700/35 hover:bg-ruby-700 hover:text-white ${
        shiftUp ? 'bottom-24' : 'bottom-6'
      } ${
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <ArrowUp className="h-4.5 w-4.5" strokeWidth={2.2} />
    </button>
  );
}
