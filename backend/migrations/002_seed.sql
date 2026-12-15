-- Default dynamic categories for each Navbar section (idempotent)

INSERT INTO categories (section, name, slug, sort_order) VALUES
    -- Sách
    ('books', 'Văn học', 'van-hoc', 1),
    ('books', 'Lịch sử', 'lich-su', 2),
    ('books', 'Kỹ năng', 'ky-nang', 3),
    ('books', 'Chính trị - Pháp luật', 'chinh-tri-phap-luat', 4),
    -- Tài liệu (Văn bản điều hành)
    ('documents', 'Nghị quyết', 'nghi-quyet', 1),
    ('documents', 'Chỉ thị', 'chi-thi', 2),
    ('documents', 'Công văn', 'cong-van', 3),
    ('documents', 'Kế hoạch', 'ke-hoach', 4),
    -- Videos
    ('videos', 'Phim tài liệu', 'phim-tai-lieu', 1),
    ('videos', 'Chuyên đề học tập', 'chuyen-de-hoc-tap', 2),
    -- Phòng Audio
    ('audio', 'Sách nói lịch sử', 'sach-noi-lich-su', 1),
    ('audio', 'Sách nói kỹ năng', 'sach-noi-ky-nang', 2),
    -- Phong trào
    ('movements', 'Hoạt động văn hóa', 'hoat-dong-van-hoa', 1),
    ('movements', 'Thi đua - Khen thưởng', 'thi-dua-khen-thuong', 2)
ON CONFLICT (section, slug) DO NOTHING;
