package store

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"digital-library/backend/internal/models"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrNotFound = errors.New("record not found")

type UserStore interface {
	GetByUsername(ctx context.Context, username string) (*models.User, error)
	GetByID(ctx context.Context, id string) (*models.User, error)
}

type CategoryStore interface {
	List(ctx context.Context, section string) ([]models.Category, error)
	GetByID(ctx context.Context, id string) (*models.Category, error)
	Create(ctx context.Context, c *models.Category) error
	Update(ctx context.Context, c *models.Category) error
	Delete(ctx context.Context, id string) error
}

type ResourceStore interface {
	List(ctx context.Context, f models.ResourceFilter) ([]models.Resource, int, error)
	GetByID(ctx context.Context, id string) (*models.Resource, error)
	Create(ctx context.Context, r *models.Resource) error
	Update(ctx context.Context, r *models.Resource) error
	Delete(ctx context.Context, id string) error
	IncrementViewCount(ctx context.Context, id string) error
	ListChapters(ctx context.Context, resourceID string) ([]models.BookChapter, error)
	ReplaceChapters(ctx context.Context, resourceID string, chapters []models.BookChapter) error
	ListPages(ctx context.Context, resourceID string) ([]models.BookPage, error)
	CountPages(ctx context.Context, resourceID string) (int, error)
	ReplacePages(ctx context.Context, resourceID string, pages []models.BookPage) error
	ListRelated(ctx context.Context, r *models.Resource, limit int) (sameCat, suggested, newest []models.Resource, err error)
}

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

// --- Users ---

func (s *PostgresStore) GetByUsername(ctx context.Context, username string) (*models.User, error) {
	var u models.User
	err := s.pool.QueryRow(ctx,
		`SELECT id, username, password_hash, full_name, role, created_at, updated_at FROM users WHERE username = $1`,
		username,
	).Scan(&u.ID, &u.Username, &u.PasswordHash, &u.FullName, &u.Role, &u.CreatedAt, &u.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	return &u, err
}

func (s *PostgresStore) GetByID(ctx context.Context, id string) (*models.User, error) {
	var u models.User
	err := s.pool.QueryRow(ctx,
		`SELECT id, username, password_hash, full_name, role, created_at, updated_at FROM users WHERE id = $1`,
		id,
	).Scan(&u.ID, &u.Username, &u.PasswordHash, &u.FullName, &u.Role, &u.CreatedAt, &u.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	return &u, err
}

// --- Categories ---

func (s *PostgresStore) List(ctx context.Context, section string) ([]models.Category, error) {
	query := `SELECT id, section, parent_id, name, slug, description, sort_order, created_at, updated_at FROM categories`
	var args []any
	if section != "" {
		query += ` WHERE section = $1`
		args = append(args, section)
	}
	query += ` ORDER BY section ASC, sort_order ASC, name ASC`

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []models.Category
	for rows.Next() {
		var c models.Category
		if err := rows.Scan(&c.ID, &c.Section, &c.ParentID, &c.Name, &c.Slug, &c.Description, &c.SortOrder, &c.CreatedAt, &c.UpdatedAt); err != nil {
			return nil, err
		}
		list = append(list, c)
	}
	return list, rows.Err()
}

func (s *PostgresStore) GetCategoryByID(ctx context.Context, id string) (*models.Category, error) {
	var c models.Category
	err := s.pool.QueryRow(ctx,
		`SELECT id, section, parent_id, name, slug, description, sort_order, created_at, updated_at FROM categories WHERE id = $1`,
		id,
	).Scan(&c.ID, &c.Section, &c.ParentID, &c.Name, &c.Slug, &c.Description, &c.SortOrder, &c.CreatedAt, &c.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	return &c, err
}

// CategoryStore adapter methods on PostgresStore (avoiding name collision with UserStore.GetByID)
type CategoryRepo struct{ *PostgresStore }

func (r CategoryRepo) GetByID(ctx context.Context, id string) (*models.Category, error) {
	return r.PostgresStore.GetCategoryByID(ctx, id)
}

func (r CategoryRepo) Create(ctx context.Context, c *models.Category) error {
	return r.pool.QueryRow(ctx,
		`INSERT INTO categories (section, parent_id, name, slug, description, sort_order)
		 VALUES ($1, $2, $3, $4, $5, $6)
		 RETURNING id, created_at, updated_at`,
		c.Section, c.ParentID, c.Name, c.Slug, c.Description, c.SortOrder,
	).Scan(&c.ID, &c.CreatedAt, &c.UpdatedAt)
}

func (r CategoryRepo) Update(ctx context.Context, c *models.Category) error {
	err := r.pool.QueryRow(ctx,
		`UPDATE categories
		 SET section = $1, parent_id = $2, name = $3, slug = $4, description = $5, sort_order = $6, updated_at = NOW()
		 WHERE id = $7
		 RETURNING updated_at`,
		c.Section, c.ParentID, c.Name, c.Slug, c.Description, c.SortOrder, c.ID,
	).Scan(&c.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

func (r CategoryRepo) Delete(ctx context.Context, id string) error {
	tag, err := r.pool.Exec(ctx, `DELETE FROM categories WHERE id = $1`, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// BuildCategoryTree nests flat categories by parent_id.
func BuildCategoryTree(flat []models.Category) []*models.Category {
	byID := make(map[string]*models.Category, len(flat))
	nodes := make([]*models.Category, len(flat))
	for i := range flat {
		c := flat[i]
		nodes[i] = &c
		byID[c.ID] = nodes[i]
	}

	var roots []*models.Category
	for _, n := range nodes {
		if n.ParentID != nil {
			if parent, ok := byID[*n.ParentID]; ok {
				parent.Children = append(parent.Children, n)
				continue
			}
		}
		roots = append(roots, n)
	}
	return roots
}

// --- Resources ---

type ResourceRepo struct{ *PostgresStore }

const resourceSelectCols = `
	r.id, r.section, r.category_id, COALESCE(c.name, ''), r.title, r.slug, r.summary, r.content,
	r.author, r.publisher, r.publish_year, r.doc_number,
	CASE WHEN r.issued_date IS NOT NULL THEN to_char(r.issued_date, 'YYYY-MM-DD') ELSE NULL END,
	r.issuing_agency, r.cover_url, r.file_url, r.audio_url, r.video_url,
	r.duration_seconds, r.is_featured, r.view_count, r.published_at, r.created_by, r.created_at, r.updated_at
`

func scanResource(row pgx.Row) (models.Resource, error) {
	var r models.Resource
	err := row.Scan(
		&r.ID, &r.Section, &r.CategoryID, &r.CategoryName, &r.Title, &r.Slug, &r.Summary, &r.Content,
		&r.Author, &r.Publisher, &r.PublishYear, &r.DocNumber, &r.IssuedDate,
		&r.IssuingAgency, &r.CoverURL, &r.FileURL, &r.AudioURL, &r.VideoURL,
		&r.DurationSeconds, &r.IsFeatured, &r.ViewCount, &r.PublishedAt, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt,
	)
	return r, err
}

func (repo ResourceRepo) List(ctx context.Context, f models.ResourceFilter) ([]models.Resource, int, error) {
	var where []string
	var args []any
	argIdx := 1

	if f.Section != "" {
		where = append(where, fmt.Sprintf("r.section = $%d", argIdx))
		args = append(args, f.Section)
		argIdx++
	}
	if f.CategoryID != "" {
		where = append(where, fmt.Sprintf("r.category_id = $%d", argIdx))
		args = append(args, f.CategoryID)
		argIdx++
	}
	if f.Featured != nil {
		where = append(where, fmt.Sprintf("r.is_featured = $%d", argIdx))
		args = append(args, *f.Featured)
		argIdx++
	}
	if q := strings.TrimSpace(f.Query); q != "" {
		like := "%" + q + "%"
		where = append(where, fmt.Sprintf("(r.title ILIKE $%d OR r.author ILIKE $%d OR r.summary ILIKE $%d OR r.doc_number ILIKE $%d)", argIdx, argIdx, argIdx, argIdx))
		args = append(args, like)
		argIdx++
	}

	whereClause := ""
	if len(where) > 0 {
		whereClause = " WHERE " + strings.Join(where, " AND ")
	}

	var total int
	if err := repo.pool.QueryRow(ctx, "SELECT COUNT(*) FROM resources r"+whereClause, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	limit := f.Limit
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	offset := f.Offset
	if offset < 0 {
		offset = 0
	}

	query := fmt.Sprintf(
		"SELECT %s FROM resources r LEFT JOIN categories c ON c.id = r.category_id%s ORDER BY r.published_at DESC, r.created_at DESC LIMIT $%d OFFSET $%d",
		resourceSelectCols, whereClause, argIdx, argIdx+1,
	)
	args = append(args, limit, offset)

	rows, err := repo.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var items []models.Resource
	for rows.Next() {
		item, err := scanResource(rows)
		if err != nil {
			return nil, 0, err
		}
		items = append(items, item)
	}
	return items, total, rows.Err()
}

func (repo ResourceRepo) GetByID(ctx context.Context, id string) (*models.Resource, error) {
	query := fmt.Sprintf("SELECT %s FROM resources r LEFT JOIN categories c ON c.id = r.category_id WHERE r.id = $1", resourceSelectCols)
	item, err := scanResource(repo.pool.QueryRow(ctx, query, id))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &item, nil
}

func (repo ResourceRepo) Create(ctx context.Context, r *models.Resource) error {
	if r.PublishedAt.IsZero() {
		r.PublishedAt = time.Now()
	}
	return repo.pool.QueryRow(ctx,
		`INSERT INTO resources (
			section, category_id, title, slug, summary, content,
			author, publisher, publish_year, doc_number, issued_date, issuing_agency,
			cover_url, file_url, audio_url, video_url, duration_seconds,
			is_featured, published_at, created_by
		) VALUES (
			$1, $2, $3, $4, $5, $6,
			$7, $8, $9, $10, $11, $12,
			$13, $14, $15, $16, $17,
			$18, $19, $20
		) RETURNING id, created_at, updated_at`,
		r.Section, r.CategoryID, r.Title, r.Slug, r.Summary, r.Content,
		r.Author, r.Publisher, r.PublishYear, r.DocNumber, r.IssuedDate, r.IssuingAgency,
		r.CoverURL, r.FileURL, r.AudioURL, r.VideoURL, r.DurationSeconds,
		r.IsFeatured, r.PublishedAt, r.CreatedBy,
	).Scan(&r.ID, &r.CreatedAt, &r.UpdatedAt)
}

func (repo ResourceRepo) Update(ctx context.Context, r *models.Resource) error {
	err := repo.pool.QueryRow(ctx,
		`UPDATE resources SET
			section = $1, category_id = $2, title = $3, slug = $4, summary = $5, content = $6,
			author = $7, publisher = $8, publish_year = $9, doc_number = $10, issued_date = $11, issuing_agency = $12,
			cover_url = $13, file_url = $14, audio_url = $15, video_url = $16, duration_seconds = $17,
			is_featured = $18, published_at = $19, updated_at = NOW()
		 WHERE id = $20
		 RETURNING updated_at`,
		r.Section, r.CategoryID, r.Title, r.Slug, r.Summary, r.Content,
		r.Author, r.Publisher, r.PublishYear, r.DocNumber, r.IssuedDate, r.IssuingAgency,
		r.CoverURL, r.FileURL, r.AudioURL, r.VideoURL, r.DurationSeconds,
		r.IsFeatured, r.PublishedAt, r.ID,
	).Scan(&r.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

func (repo ResourceRepo) Delete(ctx context.Context, id string) error {
	tag, err := repo.pool.Exec(ctx, `DELETE FROM resources WHERE id = $1`, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (repo ResourceRepo) IncrementViewCount(ctx context.Context, id string) error {
	_, err := repo.pool.Exec(ctx, `UPDATE resources SET view_count = view_count + 1 WHERE id = $1`, id)
	return err
}

func (repo ResourceRepo) ListChapters(ctx context.Context, resourceID string) ([]models.BookChapter, error) {
	rows, err := repo.pool.Query(ctx,
		`SELECT id, resource_id, chapter_number, title, content, sort_order, created_at, updated_at
		 FROM book_chapters WHERE resource_id = $1 ORDER BY sort_order ASC, chapter_number ASC`,
		resourceID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var chapters []models.BookChapter
	for rows.Next() {
		var ch models.BookChapter
		if err := rows.Scan(&ch.ID, &ch.ResourceID, &ch.ChapterNumber, &ch.Title, &ch.Content, &ch.SortOrder, &ch.CreatedAt, &ch.UpdatedAt); err != nil {
			return nil, err
		}
		chapters = append(chapters, ch)
	}
	return chapters, rows.Err()
}

func (repo ResourceRepo) ReplaceChapters(ctx context.Context, resourceID string, chapters []models.BookChapter) error {
	tx, err := repo.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	if _, err := tx.Exec(ctx, `DELETE FROM book_chapters WHERE resource_id = $1`, resourceID); err != nil {
		return err
	}
	for i, ch := range chapters {
		num := ch.ChapterNumber
		if num <= 0 {
			num = i + 1
		}
		if _, err := tx.Exec(ctx,
			`INSERT INTO book_chapters (resource_id, chapter_number, title, content, sort_order) VALUES ($1, $2, $3, $4, $5)`,
			resourceID, num, ch.Title, ch.Content, ch.SortOrder,
		); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

func (repo ResourceRepo) ListPages(ctx context.Context, resourceID string) ([]models.BookPage, error) {
	rows, err := repo.pool.Query(ctx,
		`SELECT id, resource_id, chapter_id, page_number, content, created_at, updated_at
		 FROM book_pages WHERE resource_id = $1 ORDER BY page_number ASC`,
		resourceID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var pages []models.BookPage
	for rows.Next() {
		var p models.BookPage
		if err := rows.Scan(&p.ID, &p.ResourceID, &p.ChapterID, &p.PageNumber, &p.Content, &p.CreatedAt, &p.UpdatedAt); err != nil {
			return nil, err
		}
		pages = append(pages, p)
	}
	return pages, rows.Err()
}

func (repo ResourceRepo) CountPages(ctx context.Context, resourceID string) (int, error) {
	var count int
	err := repo.pool.QueryRow(ctx, `SELECT COUNT(*) FROM book_pages WHERE resource_id = $1`, resourceID).Scan(&count)
	return count, err
}

func (repo ResourceRepo) ReplacePages(ctx context.Context, resourceID string, pages []models.BookPage) error {
	tx, err := repo.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	if _, err := tx.Exec(ctx, `DELETE FROM book_pages WHERE resource_id = $1`, resourceID); err != nil {
		return err
	}
	for i, p := range pages {
		num := p.PageNumber
		if num <= 0 {
			num = i + 1
		}
		if _, err := tx.Exec(ctx,
			`INSERT INTO book_pages (resource_id, chapter_id, page_number, content) VALUES ($1, $2, $3, $4)`,
			resourceID, p.ChapterID, num, p.Content,
		); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

func (repo ResourceRepo) ListRelated(ctx context.Context, r *models.Resource, limit int) (sameCat, suggested, newest []models.Resource, err error) {
	if limit <= 0 {
		limit = 6
	}

	if r.CategoryID != nil {
		sameCat, err = repo.queryResourceList(ctx,
			fmt.Sprintf("SELECT %s FROM resources r LEFT JOIN categories c ON c.id = r.category_id WHERE r.section = $1 AND r.category_id = $2 AND r.id <> $3 ORDER BY r.published_at DESC LIMIT $4", resourceSelectCols),
			r.Section, *r.CategoryID, r.ID, limit,
		)
		if err != nil {
			return nil, nil, nil, err
		}
	}

	suggested, err = repo.queryResourceList(ctx,
		fmt.Sprintf("SELECT %s FROM resources r LEFT JOIN categories c ON c.id = r.category_id WHERE r.section = $1 AND r.id <> $2 ORDER BY r.is_featured DESC, r.view_count DESC LIMIT $3", resourceSelectCols),
		r.Section, r.ID, limit,
	)
	if err != nil {
		return nil, nil, nil, err
	}

	newest, err = repo.queryResourceList(ctx,
		fmt.Sprintf("SELECT %s FROM resources r LEFT JOIN categories c ON c.id = r.category_id WHERE r.section = $1 AND r.id <> $2 ORDER BY r.published_at DESC, r.created_at DESC LIMIT $3", resourceSelectCols),
		r.Section, r.ID, limit,
	)
	return sameCat, suggested, newest, err
}

func (repo ResourceRepo) queryResourceList(ctx context.Context, query string, args ...any) ([]models.Resource, error) {
	rows, err := repo.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []models.Resource
	for rows.Next() {
		item, err := scanResource(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, item)
	}
	return list, rows.Err()
}
