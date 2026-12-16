export type Section = 'books' | 'documents' | 'videos' | 'audio' | 'movements';

export interface SectionMeta {
  key: Section;
  label: string;
  shortDesc: string;
}

export const SECTIONS: SectionMeta[] = [
  { key: 'books', label: 'Sách', shortDesc: 'Tủ sách điện tử & ấn phẩm chọn lọc' },
  { key: 'documents', label: 'Tài liệu', shortDesc: 'Nghị quyết, Chỉ thị, Công văn & Kế hoạch' },
  { key: 'videos', label: 'Videos', shortDesc: 'Phim tư liệu, bài giảng & phóng sự' },
  { key: 'audio', label: 'Phòng Audio', shortDesc: 'Sách nói & phát thanh nội bộ' },
  { key: 'movements', label: 'Phong trào', shortDesc: 'Tin hoạt động, thi đua & gương điển hình' },
];

export interface User {
  id: string;
  username: string;
  full_name: string;
  role: 'admin' | 'reader';
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  section: Section;
  parent_id?: string | null;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  children?: Category[];
  created_at?: string;
  updated_at?: string;
}

export interface Resource {
  id: string;
  section: Section;
  category_id?: string | null;
  category_name?: string;
  title: string;
  slug: string;
  summary: string;
  content?: string;
  author: string;
  publisher?: string;
  publish_year?: number | null;
  doc_number?: string;
  issued_date?: string | null;
  issuing_agency?: string;
  cover_url: string;
  file_url?: string;
  audio_url?: string;
  video_url?: string;
  duration_seconds: number;
  is_featured: boolean;
  view_count: number;
  published_at: string;
}

export interface ResourceListResponse {
  items: Resource[];
  total: number;
  limit: number;
  offset: number;
}

export interface CategoryListResponse {
  items: Category[];
}

export interface BookChapter {
  id: string;
  resource_id: string;
  chapter_number: number;
  title: string;
  content: string;
  sort_order: number;
}

export interface BookPage {
  id: string;
  resource_id: string;
  chapter_id?: string | null;
  page_number: number;
  content: string;
}

export interface ResourceDetailResponse {
  resource: Resource;
  chapters: BookChapter[];
  page_count: number;
  same_category: Resource[];
  suggested: Resource[];
  newest: Resource[];
}

export interface BookPageListResponse {
  items: BookPage[];
}

export interface AuthLoginResponse {
  token: string;
  user: User;
}

export interface UploadMediaResponse {
  path: string;
  url: string;
  size: number;
}
