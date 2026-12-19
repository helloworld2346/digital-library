import { create } from 'zustand';

export type ConfirmTone = 'primary' | 'danger';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (accepted: boolean) => void;
}

interface ConfirmState {
  pending: PendingConfirm | null;
  ask: (options: ConfirmOptions) => Promise<boolean>;
  respond: (accepted: boolean) => void;
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  pending: null,

  ask: (options) =>
    new Promise<boolean>((resolve) => {
      const prev = get().pending;
      if (prev) {
        prev.resolve(false);
      }
      set({
        pending: {
          confirmLabel: options.tone === 'danger' ? 'Xác nhận xóa' : 'Xác nhận',
          cancelLabel: 'Hủy bỏ',
          tone: 'primary',
          ...options,
          resolve,
        },
      });
    }),

  respond: (accepted) => {
    const current = get().pending;
    if (current) {
      current.resolve(accepted);
      set({ pending: null });
    }
  },
}));

export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return useConfirmStore.getState().ask(options);
}
