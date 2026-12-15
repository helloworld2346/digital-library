import { create } from 'zustand';
import type { Section, User } from '../types/api';

interface UIState {
  activeDrawerSection: Section | null;
  selectedCategoryId: string | null;
  searchQuery: string;
  isAdminPanelOpen: boolean;
  user: User | null;
  openDrawer: (section: Section, categoryId?: string | null) => void;
  closeDrawer: () => void;
  setSelectedCategoryId: (id: string | null) => void;
  setSearchQuery: (q: string) => void;
  setAdminPanelOpen: (open: boolean) => void;
  setUser: (user: User | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeDrawerSection: null,
  selectedCategoryId: null,
  searchQuery: '',
  isAdminPanelOpen: false,
  user: null,
  openDrawer: (section, categoryId = null) =>
    set((state) => ({
      activeDrawerSection:
        state.activeDrawerSection === section && categoryId === null ? null : section,
      selectedCategoryId: categoryId,
    })),
  closeDrawer: () => set({ activeDrawerSection: null, selectedCategoryId: null }),
  setSelectedCategoryId: (id) => set({ selectedCategoryId: id }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setAdminPanelOpen: (open) => set({ isAdminPanelOpen: open }),
  setUser: (user) => set({ user }),
}));
