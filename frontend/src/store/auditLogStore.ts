import { create } from 'zustand';
import { useAuthStore } from './authStore';

export type AuditActionType =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'TOGGLE'
  | 'RESET'
  | 'SETTINGS';

export type AuditTargetType =
  | 'resource'
  | 'category'
  | 'nav_tab'
  | 'home_section'
  | 'settings';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: AuditActionType;
  targetType: AuditTargetType;
  targetName: string;
  details: string;
}

const STORAGE_KEY = 'dl_audit_logs_v1';
const MAX_LOGS = 200;

function loadLogs(): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistLogs(logs: AuditLogEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // ignore storage errors
  }
}

interface AuditLogState {
  logs: AuditLogEntry[];
  addLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actor'> & { actor?: string }) => void;
  clearLogs: () => void;
}

export const useAuditLogStore = create<AuditLogState>((set, get) => ({
  logs: loadLogs(),

  addLog: (entry) => {
    const user = useAuthStore.getState().user;
    const actor = entry.actor || user?.full_name || user?.username || 'Quản trị viên';
    const nextEntry: AuditLogEntry = {
      id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actor,
      action: entry.action,
      targetType: entry.targetType,
      targetName: entry.targetName,
      details: entry.details,
    };
    const next = [nextEntry, ...get().logs].slice(0, MAX_LOGS);
    persistLogs(next);
    set({ logs: next });
  },

  clearLogs: () => {
    persistLogs([]);
    set({ logs: [] });
  },
}));

export function recordAuditLog(
  action: AuditActionType,
  targetType: AuditTargetType,
  targetName: string,
  details: string
) {
  useAuditLogStore.getState().addLog({
    action,
    targetType,
    targetName,
    details,
  });
}
