-- Newslan Lite - Cloudflare D1 (SQLite) Schema

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  username TEXT,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT DEFAULT 'admin',
  email TEXT UNIQUE,
  password_hash TEXT,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS advertisements (
  id TEXT PRIMARY KEY,
  title TEXT,
  type TEXT,
  image_url TEXT,
  link_url TEXT,
  html_content TEXT,
  placement TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  width INTEGER,
  height INTEGER
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  show_on_home INTEGER DEFAULT 1,
  display_order INTEGER DEFAULT 0,
  bg_color TEXT,
  sidebar_ad_id TEXT,
  sidebar_ad_2_id TEXT,
  sidebar_ad_3_id TEXT
);

CREATE TABLE IF NOT EXISTS banners (
  id TEXT PRIMARY KEY,
  title TEXT,
  image_url TEXT,
  link_url TEXT,
  display_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  content TEXT,
  excerpt TEXT,
  featured_image TEXT,
  category_id TEXT,
  author_id TEXT,
  is_premium INTEGER DEFAULT 0,
  is_published INTEGER DEFAULT 1,
  is_breaking INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  focus_keyword TEXT,
  source_url TEXT,
  product_placement TEXT
);

CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS navigation_links (
  id TEXT PRIMARY KEY,
  label TEXT,
  url TEXT,
  icon TEXT,
  display_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  location TEXT,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY,
  title TEXT,
  slug TEXT UNIQUE,
  content TEXT,
  is_published INTEGER DEFAULT 1,
  is_footer INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Indexes to keep D1 queries fast and rows_read minimal
CREATE INDEX IF NOT EXISTS idx_articles_published_created ON articles(is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category_published ON articles(category_id, is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_breaking ON articles(is_published, is_breaking, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_views ON articles(is_published, views_count DESC);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);
CREATE INDEX IF NOT EXISTS idx_categories_home_order ON categories(show_on_home, display_order);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_ads_placement_active ON advertisements(placement, is_active);
CREATE INDEX IF NOT EXISTS idx_banners_active_order ON banners(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_nav_active_order ON navigation_links(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_settings_key ON site_settings(setting_key);
