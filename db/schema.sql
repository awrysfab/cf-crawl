-- Main table for storing circle data
CREATE TABLE IF NOT EXISTS circle_data (
    id INTEGER PRIMARY KEY,
    user_id UUID,
    circle_code VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    circle_cut TEXT,
    sells_commission BOOLEAN DEFAULT FALSE,
    sells_comic BOOLEAN DEFAULT FALSE,
    sells_artbook BOOLEAN DEFAULT FALSE,
    sells_photobook_general BOOLEAN DEFAULT FALSE,
    sells_novel BOOLEAN DEFAULT FALSE,
    sells_game BOOLEAN DEFAULT FALSE,
    sells_music BOOLEAN DEFAULT FALSE,
    sells_goods BOOLEAN DEFAULT FALSE,
    sells_handmade_crafts BOOLEAN DEFAULT FALSE,
    sells_magazine BOOLEAN DEFAULT FALSE,
    sells_photobook_cosplay BOOLEAN DEFAULT FALSE,
    circle_facebook TEXT,
    circle_instagram TEXT,
    circle_twitter TEXT,
    circle_other_socials TEXT,
    marketplace_link TEXT,
    fandoms TEXT[],
    rating VARCHAR(10),
    sampleworks_images JSONB,
    day VARCHAR(50),
    circle_type VARCHAR(100),
    fetched_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_circle_data_fandoms ON circle_data USING GIN (fandoms);
CREATE INDEX IF NOT EXISTS idx_circle_data_rating ON circle_data(rating);
CREATE INDEX IF NOT EXISTS idx_circle_data_day ON circle_data(day);
CREATE INDEX IF NOT EXISTS idx_circle_data_name ON circle_data USING GIN (to_tsvector('english', name));
CREATE INDEX IF NOT EXISTS idx_circle_data_fetched_at ON circle_data(fetched_at);

-- Table for tracking crawl history
CREATE TABLE IF NOT EXISTS crawl_logs (
    id SERIAL PRIMARY KEY,
    start_id INTEGER NOT NULL,
    end_id INTEGER NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    total_fetched INTEGER DEFAULT 0,
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- View for analytics: sells category counts
CREATE OR REPLACE VIEW analytics_sells AS
SELECT
    COUNT(*) as total_circles,
    SUM(CASE WHEN sells_comic THEN 1 ELSE 0 END) as sells_comic,
    SUM(CASE WHEN sells_artbook THEN 1 ELSE 0 END) as sells_artbook,
    SUM(CASE WHEN sells_novel THEN 1 ELSE 0 END) as sells_novel,
    SUM(CASE WHEN sells_game THEN 1 ELSE 0 END) as sells_game,
    SUM(CASE WHEN sells_music THEN 1 ELSE 0 END) as sells_music,
    SUM(CASE WHEN sells_goods THEN 1 ELSE 0 END) as sells_goods,
    SUM(CASE WHEN sells_handmade_crafts THEN 1 ELSE 0 END) as sells_handmade_crafts,
    SUM(CASE WHEN sells_magazine THEN 1 ELSE 0 END) as sells_magazine
FROM circle_data;

-- View for fandom distribution (unnest array for individual counts)
CREATE OR REPLACE VIEW analytics_fandom AS
SELECT fandom, COUNT(*) as count
FROM circle_data, unnest(fandoms) as fandom
WHERE fandoms IS NOT NULL
GROUP BY fandom
ORDER BY count DESC;
