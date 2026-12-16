import type {
  BookChapter,
  BookPage,
  Category,
  Resource,
  ResourceDetailResponse,
  Section,
} from '../types/api';
import { FALLBACK_CATEGORIES, FALLBACK_RESOURCES } from './mockLibrary';

const CATS_KEY = 'dl_demo_categories_v1';
const RES_KEY = 'dl_demo_resources_v1';
const CHAPS_KEY = 'dl_demo_chapters_v1';

function cloneCategories(src: Record<Section, Category[]>): Record<Section, Category[]> {
  return JSON.parse(JSON.stringify(src)) as Record<Section, Category[]>;
}

function loadDemoCategories(): Record<Section, Category[]> {
  try {
    const raw = localStorage.getItem(CATS_KEY);
    if (raw) return JSON.parse(raw) as Record<Section, Category[]>;
  } catch {
    // ignore storage errors
  }
  return cloneCategories(FALLBACK_CATEGORIES);
}

function saveDemoCategories(data: Record<Section, Category[]>) {
  try {
    localStorage.setItem(CATS_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function loadDemoResources(): Resource[] {
  try {
    const raw = localStorage.getItem(RES_KEY);
    if (raw) return JSON.parse(raw) as Resource[];
  } catch {
    // ignore storage errors
  }
  return [...FALLBACK_RESOURCES];
}

function saveDemoResources(data: Resource[]) {
  try {
    localStorage.setItem(RES_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function loadDemoChaptersMap(): Record<string, BookChapter[]> {
  try {
    const raw = localStorage.getItem(CHAPS_KEY);
    if (raw) return JSON.parse(raw) as Record<string, BookChapter[]>;
  } catch {
    // ignore storage errors
  }
  return {};
}

function saveDemoChaptersMap(map: Record<string, BookChapter[]>) {
  try {
    localStorage.setItem(CHAPS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function flattenCategories(tree: Category[]): Category[] {
  const result: Category[] = [];
  const walk = (nodes: Category[]) => {
    for (const node of nodes) {
      result.push(node);
      if (node.children && node.children.length > 0) {
        walk(node.children);
      }
    }
  };
  walk(tree);
  return result;
}

export function buildCategoryTreeFromFlat(items: Category[]): Category[] {
  const map = new Map<string, Category>();
  for (const item of items) {
    map.set(item.id, { ...item, children: [] });
  }
  const roots: Category[] = [];
  for (const item of map.values()) {
    if (item.parent_id && map.has(item.parent_id)) {
      map.get(item.parent_id)!.children!.push(item);
    } else {
      roots.push(item);
    }
  }
  const sortNodes = (list: Category[]) => {
    list.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'vi'));
    for (const n of list) {
      if (n.children && n.children.length > 0) {
        sortNodes(n.children);
      }
    }
  };
  sortNodes(roots);
  return roots;
}

export function getDemoCategories(section: Section): Category[] {
  const all = loadDemoCategories();
  return all[section] ?? [];
}

export function getDemoResources(): Resource[] {
  return loadDemoResources();
}

export function upsertDemoCategory(
  input: {
    id?: string;
    section: Section;
    parent_id?: string | null;
    name: string;
    description?: string;
    sort_order?: number;
  }
): Category {
  const all = loadDemoCategories();
  const flat = flattenCategories(all[input.section] ?? []);
  const slug = input.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'chuyen-muc';

  if (input.id) {
    const idx = flat.findIndex((c) => c.id === input.id);
    if (idx >= 0) {
      const updated: Category = {
        ...flat[idx],
        section: input.section,
        parent_id: input.parent_id || null,
        name: input.name.trim(),
        slug,
        description: (input.description ?? '').trim(),
        sort_order: input.sort_order ?? flat[idx].sort_order,
        children: undefined,
      };
      flat[idx] = updated;
      all[input.section] = buildCategoryTreeFromFlat(flat);
      saveDemoCategories(all);
      return updated;
    }
  }

  const created: Category = {
    id: `cat-${input.section}-${Date.now()}`,
    section: input.section,
    parent_id: input.parent_id || null,
    name: input.name.trim(),
    slug,
    description: (input.description ?? '').trim(),
    sort_order: input.sort_order ?? flat.length + 1,
  };
  flat.push(created);
  all[input.section] = buildCategoryTreeFromFlat(flat);
  saveDemoCategories(all);
  return created;
}

export function deleteDemoCategory(section: Section, id: string): void {
  const all = loadDemoCategories();
  const flat = flattenCategories(all[section] ?? []).filter(
    (c) => c.id !== id && c.parent_id !== id
  );
  all[section] = buildCategoryTreeFromFlat(flat);
  saveDemoCategories(all);
}

export function upsertDemoResource(
  input: Partial<Resource> & { section: Section; title: string }
): Resource {
  const list = loadDemoResources();
  const cats = flattenCategories(getDemoCategories(input.section));
  const matchedCat = input.category_id ? cats.find((c) => c.id === input.category_id) : undefined;

  if (input.id) {
    const idx = list.findIndex((r) => r.id === input.id);
    if (idx >= 0) {
      const updated: Resource = {
        ...list[idx],
        ...input,
        category_name: matchedCat?.name ?? input.category_name ?? list[idx].category_name,
      };
      list[idx] = updated;
      saveDemoResources(list);
      return updated;
    }
  }

  const slug =
    input.slug ||
    input.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
      '-' +
      String(Date.now()).slice(-4);

  const created: Resource = {
    id: `demo-${input.section}-${Date.now()}`,
    section: input.section,
    category_id: input.category_id || null,
    category_name: matchedCat?.name ?? input.category_name ?? '',
    title: input.title.trim(),
    slug,
    summary: (input.summary ?? '').trim(),
    content: input.content ?? '',
    author: (input.author ?? '').trim() || 'Ban Biên tập Sư đoàn 5',
    publisher: input.publisher ?? '',
    publish_year: input.publish_year ?? new Date().getFullYear(),
    doc_number: input.doc_number ?? '',
    issued_date: input.issued_date ?? null,
    issuing_agency: input.issuing_agency ?? '',
    cover_url: input.cover_url ?? '',
    file_url: input.file_url ?? '',
    audio_url: input.audio_url ?? '',
    video_url: input.video_url ?? '',
    duration_seconds: input.duration_seconds ?? 0,
    is_featured: Boolean(input.is_featured),
    view_count: input.view_count ?? 1,
    published_at: input.published_at || new Date().toISOString(),
  };
  list.unshift(created);
  saveDemoResources(list);
  return created;
}

export function deleteDemoResource(id: string): void {
  const list = loadDemoResources().filter((r) => r.id !== id);
  saveDemoResources(list);
}

export function saveDemoChapters(resourceId: string, chapters: BookChapter[]): void {
  const map = loadDemoChaptersMap();
  map[resourceId] = chapters.map((ch, idx) => ({
    ...ch,
    id: ch.id || `ch-${resourceId}-${idx + 1}`,
    resource_id: resourceId,
    chapter_number: ch.chapter_number || idx + 1,
    sort_order: idx + 1,
  }));
  saveDemoChaptersMap(map);
}

export function getDemoChapters(resource: Resource): BookChapter[] {
  const customMap = loadDemoChaptersMap();
  if (customMap[resource.id] && customMap[resource.id].length > 0) {
    return customMap[resource.id];
  }

  if (resource.section !== 'books') {
    return [];
  }

  const baseTitle = resource.title;
  const author = resource.author || 'Ban Biên tập';
  const summary = resource.summary || '';

  return [
    {
      id: `${resource.id}-ch-1`,
      resource_id: resource.id,
      chapter_number: 1,
      title: 'Lời mở đầu & Bối cảnh biên soạn',
      sort_order: 1,
      content: `${summary}\n\nẤn phẩm "${baseTitle}" do ${author} biên soạn được đưa vào kho lưu trữ của Cổng Thư viện Số điện tử Sư đoàn 5 - Quân khu 7 nhằm phục vụ nhu cầu tự học, nghiên cứu và nâng cao tri thức của cán bộ, chiến sĩ trong toàn đơn vị.\n\nTrong bối cảnh đẩy mạnh chuyển đổi số, việc tiếp cận nguồn học liệu chính thống trên mạng nội bộ khép kín không chỉ rút ngắn thời gian tra cứu mà còn bảo đảm tính chính xác, an toàn và bền vững cho công tác giáo dục truyền thống.\n\nMỗi trang sách được trình bày theo quy chuẩn thư viện điện tử hiện đại, giúp người đọc duy trì sự tập trung sâu, dễ dàng ghi nhớ những luận điểm trọng tâm và liên hệ trực tiếp vào thực tiễn công tác hàng ngày.`,
    },
    {
      id: `${resource.id}-ch-2`,
      resource_id: resource.id,
      chapter_number: 2,
      title: 'Giá trị cốt lõi và nền tảng lý luận',
      sort_order: 2,
      content: `Khi tiếp cận chủ đề "${baseTitle}", yếu tố đầu tiên cần nắm vững là sự kế thừa giữa truyền thống tốt đẹp và phương pháp tổ chức khoa học hiện đại.\n\nLịch sử xây dựng và trưởng thành của các đơn vị anh hùng cho thấy: sức mạnh tập thể luôn bắt nguồn từ nhận thức đúng đắn, kỷ luật tự giác và tinh thần tự lực tự cường. Việc đọc sách có hệ thống tạo nên nền tảng tư duy vững vàng trước mọi yêu cầu nhiệm vụ mới.\n\nCác phân tích trong chương này hệ thống hóa ba nhóm nguyên tắc thực hành:\n\n1. Chủ động chuẩn bị kiến thức nền trước khi triển khai nhiệm vụ chuyên môn.\n\n2. Kết hợp đối chiếu lý luận với kinh nghiệm thực tế tại đơn vị cơ sở.\n\n3. Duy trì thói quen trao đổi, thảo luận nhóm sau mỗi chuyên đề để lan tỏa văn hóa đọc sâu rộng.\n\nNhờ cách tiếp cận bài bản đó, mỗi cuốn sách không còn nằm yên trên giá mà trở thành người bạn đồng hành thiết thực trong công tác huấn luyện, sẵn sàng chiến đấu và xây dựng đơn vị vững mạnh toàn diện.`,
    },
    {
      id: `${resource.id}-ch-3`,
      resource_id: resource.id,
      chapter_number: 3,
      title: 'Phương pháp triển khai & Bài học thực tiễn',
      sort_order: 3,
      content: `Từ những cơ sở đã phân tích ở các phần trước, chương này đi sâu vào phương pháp vận dụng thực tiễn tại cơ quan và đơn vị cơ sở.\n\nMột mô hình khai thác tri thức hiệu quả đòi hỏi sự đồng bộ giữa hạ tầng công nghệ nội bộ, quy trình biên mục khoa học và ý thức tự giác của từng bạn đọc. Việc gắn mã QR định danh cho từng đầu sách tại phòng đọc truyền thống giúp kết nối liền mạch giữa bản in giấy và phiên bản sách điện tử hoặc sách nói.\n\nKhi cán bộ, chiến sĩ có thể vừa đọc trực tuyến qua trình lật trang 3D, vừa nghe sách nói trong giờ nghỉ giải lao, hiệu quả tiếp thu tri thức tăng lên rõ rệt. Những sáng kiến nhỏ nhưng thiết thực tại từng chi đoàn, phòng ban chính là động lực để phong trào đọc sách phát triển bền vững.\n\nThực tế kiểm nghiệm cho thấy: đơn vị nào duy trì đều đặn sinh hoạt giới thiệu sách hàng tuần, đơn vị đó có bầu không khí học tập sôi nổi, tinh thần đoàn kết cao và chất lượng hoàn thành nhiệm vụ nổi trội.`,
    },
    {
      id: `${resource.id}-ch-4`,
      resource_id: resource.id,
      chapter_number: 4,
      title: 'Tổng kết & Định hướng nghiên cứu mở rộng',
      sort_order: 4,
      content: `Khép lại cuốn sách "${baseTitle}", điều đọng lại sâu sắc nhất là giá trị bền bỉ của tri thức và tinh thần ham học hỏi không ngừng.\n\nNhư lời căn dặn của Chủ tịch Hồ Chí Minh: "Bất luận làm công việc gì cũng cần phải đọc sách. Siêng xem sách và xem được nhiều sách là một việc đáng quý." Lời dạy giản dị ấy vẫn vẹn nguyên giá trị trong thời đại số hóa hôm nay.\n\nBạn đọc có thể tiếp tục khám phá các ấn phẩm cùng chuyên mục, tài liệu chỉ đạo điều hành hoặc phiên bản sách nói tương ứng ngay trong hệ thống Thư viện Số Sư đoàn 5 - Quân khu 7 để mở rộng thêm góc nhìn đa chiều.\n\nChúc các đồng chí có những giờ đọc sách bổ ích, thiết thực và vận dụng sáng tạo vào công việc hàng ngày.`,
    },
  ];
}

export function buildDemoPagesFromChapters(resource: Resource, chapters: BookChapter[]): BookPage[] {
  const pages: BookPage[] = [];
  let pageNumber = 1;
  for (const ch of chapters) {
    const paragraphs = ch.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    // Group roughly 2 paragraphs per page for clean initial page breakdown
    for (let i = 0; i < paragraphs.length; i += 2) {
      const chunk = paragraphs.slice(i, i + 2).join('\n\n');
      const header = i === 0 ? `CHƯƠNG ${ch.chapter_number}: ${ch.title}\n\n` : '';
      pages.push({
        id: `${resource.id}-p-${pageNumber}`,
        resource_id: resource.id,
        chapter_id: ch.id,
        page_number: pageNumber,
        content: header + chunk,
      });
      pageNumber++;
    }
  }
  return pages;
}

export function getDemoResourceDetail(id: string): ResourceDetailResponse | null {
  const all = loadDemoResources();
  const resource = all.find((r) => r.id === id);
  if (!resource) return null;

  const chapters = getDemoChapters(resource);
  const pages = buildDemoPagesFromChapters(resource, chapters);

  const peers = all.filter((r) => r.section === resource.section && r.id !== resource.id);
  const same_category = peers
    .filter((r) => r.category_id && r.category_id === resource.category_id)
    .slice(0, 6);

  const sameIds = new Set(same_category.map((r) => r.id));
  const suggested = [...peers]
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || b.view_count - a.view_count)
    .filter((r) => !sameIds.has(r.id))
    .slice(0, 6);

  const newest = [...peers]
    .sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''))
    .slice(0, 6);

  return {
    resource,
    chapters,
    page_count: pages.length,
    same_category: same_category.length > 0 ? same_category : peers.slice(0, 4),
    suggested: suggested.length > 0 ? suggested : peers.slice(0, 4),
    newest,
  };
}
