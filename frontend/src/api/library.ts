import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import {
  buildDemoPagesFromChapters,
  getDemoCategories,
  getDemoChapters,
  getDemoResourceDetail,
  getDemoResources,
} from '../data/demoStore';
import type {
  BookPage,
  BookPageListResponse,
  Category,
  CategoryListResponse,
  Resource,
  ResourceDetailResponse,
  ResourceListResponse,
  Section,
} from '../types/api';

export type ResourceSort = 'newest' | 'views' | 'title';

export interface PaginatedResourcesResult {
  items: Resource[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function sortResources(list: Resource[], sort: ResourceSort): Resource[] {
  const copy = [...list];
  if (sort === 'views') {
    copy.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
  } else if (sort === 'title') {
    copy.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
  } else {
    copy.sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
  }
  return copy;
}

function filterFallbackResources(params: {
  section?: Section;
  categoryId?: string | null;
  q?: string;
  featured?: boolean;
  sort?: ResourceSort;
  limit?: number;
  offset?: number;
}): { items: Resource[]; total: number } {
  let list = [...getDemoResources()];
  if (params.section) {
    list = list.filter((r) => r.section === params.section);
  }
  if (params.categoryId) {
    list = list.filter((r) => r.category_id === params.categoryId);
  }
  if (params.featured) {
    list = list.filter((r) => r.is_featured);
  }
  if (params.q && params.q.trim() !== '') {
    const needle = params.q.trim().toLowerCase();
    list = list.filter(
      (r) =>
        r.title.toLowerCase().includes(needle) ||
        r.author.toLowerCase().includes(needle) ||
        (r.doc_number && r.doc_number.toLowerCase().includes(needle)) ||
        (r.category_name && r.category_name.toLowerCase().includes(needle)) ||
        r.summary.toLowerCase().includes(needle)
    );
  }
  if (params.sort) {
    list = sortResources(list, params.sort);
  }
  const total = list.length;
  const start = params.offset && params.offset > 0 ? params.offset : 0;
  const end = params.limit && params.limit > 0 ? start + params.limit : undefined;
  return { items: list.slice(start, end), total };
}

export function useCategories(section: Section | null) {
  return useQuery<Category[]>({
    queryKey: ['categories', section],
    enabled: Boolean(section),
    staleTime: 30_000,
    queryFn: async () => {
      if (!section) return [];
      try {
        const res = await apiClient.get<CategoryListResponse>('/categories', {
          params: { section, tree: 'true' },
        });
        if (res.data.items && res.data.items.length > 0) {
          return res.data.items;
        }
        return getDemoCategories(section);
      } catch {
        return getDemoCategories(section);
      }
    },
  });
}

export function useResources(params: {
  section?: Section;
  categoryId?: string | null;
  q?: string;
  featured?: boolean;
  limit?: number;
  enabled?: boolean;
}) {
  const { section, categoryId, q, featured, limit = 20, enabled = true } = params;

  return useQuery<Resource[]>({
    queryKey: ['resources', section ?? 'all', categoryId ?? '', q ?? '', featured ?? false, limit],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      try {
        const res = await apiClient.get<ResourceListResponse>('/resources', {
          params: {
            section: section || undefined,
            category_id: categoryId || undefined,
            q: q?.trim() || undefined,
            featured: featured ? 'true' : undefined,
            limit,
          },
        });
        if (res.data.items && res.data.items.length > 0) {
          return res.data.items;
        }
        return filterFallbackResources({ section, categoryId, q, featured, limit }).items;
      } catch {
        return filterFallbackResources({ section, categoryId, q, featured, limit }).items;
      }
    },
  });
}

export function usePaginatedResources(params: {
  section?: Section;
  categoryId?: string | null;
  q?: string;
  sort?: ResourceSort;
  page: number;
  pageSize: number;
  enabled?: boolean;
}) {
  const {
    section,
    categoryId,
    q,
    sort = 'newest',
    page,
    pageSize,
    enabled = true,
  } = params;

  const safePage = Math.max(1, page);
  const offset = (safePage - 1) * pageSize;

  return useQuery<PaginatedResourcesResult>({
    queryKey: [
      'resources-paginated',
      section ?? 'all',
      categoryId ?? '',
      q ?? '',
      sort,
      safePage,
      pageSize,
    ],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      try {
        const res = await apiClient.get<ResourceListResponse>('/resources', {
          params: {
            section: section || undefined,
            category_id: categoryId || undefined,
            q: q?.trim() || undefined,
            limit: pageSize,
            offset,
          },
        });
        if (res.data.items && (res.data.items.length > 0 || res.data.total > 0)) {
          const sorted = sort === 'newest' ? res.data.items : sortResources(res.data.items, sort);
          const total = res.data.total || sorted.length;
          return {
            items: sorted,
            total,
            page: safePage,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
          };
        }
        const fb = filterFallbackResources({
          section,
          categoryId,
          q,
          sort,
          limit: pageSize,
          offset,
        });
        return {
          items: fb.items,
          total: fb.total,
          page: safePage,
          pageSize,
          totalPages: Math.max(1, Math.ceil(fb.total / pageSize)),
        };
      } catch {
        const fb = filterFallbackResources({
          section,
          categoryId,
          q,
          sort,
          limit: pageSize,
          offset,
        });
        return {
          items: fb.items,
          total: fb.total,
          page: safePage,
          pageSize,
          totalPages: Math.max(1, Math.ceil(fb.total / pageSize)),
        };
      }
    },
  });
}

export function useResourceDetail(id: string | undefined) {
  return useQuery<ResourceDetailResponse | null>({
    queryKey: ['resource-detail', id],
    enabled: Boolean(id),
    staleTime: 20_000,
    queryFn: async () => {
      if (!id) return null;
      try {
        const res = await apiClient.get<ResourceDetailResponse>(`/resources/${id}`);
        if (res.data && res.data.resource) {
          return res.data;
        }
        return getDemoResourceDetail(id);
      } catch {
        return getDemoResourceDetail(id);
      }
    },
  });
}

export function useBookPages(id: string | undefined) {
  return useQuery<BookPage[]>({
    queryKey: ['book-pages', id],
    enabled: Boolean(id),
    staleTime: 30_000,
    queryFn: async () => {
      if (!id) return [];
      try {
        const res = await apiClient.get<BookPageListResponse>(`/resources/${id}/pages`);
        if (res.data.items && res.data.items.length > 0) {
          return res.data.items;
        }
      } catch {
        // fallback to demo pages below
      }
      const detail = getDemoResourceDetail(id);
      if (!detail) return [];
      const chapters = getDemoChapters(detail.resource);
      return buildDemoPagesFromChapters(detail.resource, chapters);
    },
  });
}
