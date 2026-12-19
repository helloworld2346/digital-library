import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navbar } from './components/layout/Navbar';
import { TopHeaderBanner } from './components/layout/TopHeaderBanner';
import { Footer } from './components/layout/Footer';
import { AdminNoticeModal } from './components/layout/AdminNoticeModal';
import { GlobalAudioPlayer } from './components/layout/GlobalAudioPlayer';
import { ScrollToTopButton } from './components/common/ScrollToTopButton';
import { ConfirmModalHost } from './components/common/ConfirmModalHost';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ResourcePreviewPage } from './pages/ResourcePreviewPage';
import { BookReaderPage } from './pages/BookReaderPage';
import { AdminPage } from './pages/AdminPage';
import { QuizPage } from './pages/QuizPage';
import { useAuthStore } from './store/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppShell() {
  const location = useLocation();
  const hydrate = useAuthStore((s) => s.hydrate);
  const isReaderMode = location.pathname.startsWith('/read/');
  const isCmsMode = location.pathname.startsWith('/admin');

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname, location.search]);

  // Dedicated standalone CMS shell — completely isolated from public Navbar/Footer
  if (isCmsMode) {
    return (
      <>
        <Routes>
          <Route path="/admin/*" element={<AdminPage />} />
        </Routes>
        <ConfirmModalHost />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-apple-ink">
      {!isReaderMode && <TopHeaderBanner />}
      {!isReaderMode && <Navbar />}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/library/:section" element={<CatalogPage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/resource/:id" element={<ResourcePreviewPage />} />
          <Route path="/read/:id" element={<BookReaderPage />} />
        </Routes>
      </div>
      {!isReaderMode && <Footer />}
      <AdminNoticeModal />
      <GlobalAudioPlayer />
      {!isReaderMode && <ScrollToTopButton />}
      <ConfirmModalHost />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
