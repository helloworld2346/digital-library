import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { useAuthStore } from '../store/authStore';
import {
  deleteDemoCategory,
  deleteDemoResource,
  saveDemoChapters,
  upsertDemoCategory,
  upsertDemoResource,
} from '../data/demoStore';
import type {
  BookChapter,
  Category,
  Resource,
  Section,
  UploadMediaResponse,
} from '../types/api';

export interface CategoryPayload {
  id?: string;
  section: Section;
  parent_id?: string | null;
  name: string;
  slug?: string;
  description?: string;
  sort_order?: number;
}

export interface ResourcePayload {
  id?: string;
  section: Section;
  category_id?: string | null;
  title: string;
  slug?: string;
  summary?: string;
  content?: string;
  author?: string;
  publisher?: string;
  publish_year?: number | null;
  doc_number?: string;
  issued_date?: string | null;
  issuing_agency?: string;
  cover_url?: string;
  file_url?: string;
  audio_url?: string;
  video_url?: string;
  duration_seconds?: number;
  is_featured?: boolean;
}

export type MediaFolder = 'covers' | 'books' | 'documents' | 'audio' | 'videos';

export async function uploadMediaFile(folder: MediaFolder, file: File): Promise<UploadMediaResponse> {
  const isDemo = useAuthStore.getState().isDemoMode;
  if (isDemo) {
    // Offline demo preview fallback using local ObjectURL / DataURL
    const url = await new Promise<string>((resolve) => {
      if (folder === 'covers' && file.size < 2 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      } else {
        resolve(URL.createObjectURL(file));
      }
    });
    return {
      path: `${folder}/${file.name}`,
      url,
      size: file.size,
    };
  }

  const form = new FormData();
  form.append('folder', folder);
  form.append('file', file);
  const res = await apiClient.post<UploadMediaResponse>('/media/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export function useSaveCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CategoryPayload): Promise<Category> => {
      if (useAuthStore.getState().isDemoMode) {
        return upsertDemoCategory(payload);
      }
      if (payload.id) {
        const res = await apiClient.put<Category>(`/categories/${payload.id}`, payload);
        return res.data;
      }
      const res = await apiClient.post<Category>('/categories', payload);
      return res.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['categories', vars.section] });
      qc.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, section }: { id: string; section: Section }) => {
      if (useAuthStore.getState().isDemoMode) {
        deleteDemoCategory(section, id);
        return;
      }
      await apiClient.delete(`/categories/${id}`);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['categories', vars.section] });
      qc.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useSaveResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      payload,
      chapters,
    }: {
      payload: ResourcePayload;
      chapters?: BookChapter[];
    }): Promise<Resource> => {
      let saved: Resource;
      if (useAuthStore.getState().isDemoMode) {
        saved = upsertDemoResource(payload);
        if (payload.section === 'books' && chapters) {
          saveDemoChapters(saved.id, chapters);
        }
        return saved;
      }

      if (payload.id) {
        const res = await apiClient.put<Resource>(`/resources/${payload.id}`, payload);
        saved = res.data;
      } else {
        const res = await apiClient.post<Resource>('/resources', payload);
        saved = res.data;
      }

      if (payload.section === 'books' && chapters) {
        await apiClient.put(`/resources/${saved.id}/chapters`, {
          chapters: chapters.map((ch, idx) => ({
            chapter_number: idx + 1,
            title: ch.title,
            content: ch.content,
            sort_order: idx + 1,
          })),
        });
      }

      return saved;
    },
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ['resources'] });
      qc.invalidateQueries({ queryKey: ['resources-paginated'] });
      qc.invalidateQueries({ queryKey: ['resource-detail', saved.id] });
      qc.invalidateQueries({ queryKey: ['book-pages', saved.id] });
    },
  });
}

export function useDeleteResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (useAuthStore.getState().isDemoMode) {
        deleteDemoResource(id);
        return;
      }
      await apiClient.delete(`/resources/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resources'] });
      qc.invalidateQueries({ queryKey: ['resources-paginated'] });
    },
  });
}
