import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navbar } from './components/layout/Navbar';
import { SidebarDrawer } from './components/layout/SidebarDrawer';
import { Footer } from './components/layout/Footer';
import { AdminNoticeModal } from './components/layout/AdminNoticeModal';
import { GlobalAudioPlayer } from './components/layout/GlobalAudioPlayer';
import { ScrollToTopButton } from './components/common/ScrollToTopButton';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ResourcePreviewPage } from './pages/ResourcePreviewPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-white text-apple-ink">
          <Navbar />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/library/:section" element={<CatalogPage />} />
              <Route path="/resource/:id" element={<ResourcePreviewPage />} />
            </Routes>
          </div>
          <Footer />
          <SidebarDrawer />
          <AdminNoticeModal />
          <GlobalAudioPlayer />
          <ScrollToTopButton />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
