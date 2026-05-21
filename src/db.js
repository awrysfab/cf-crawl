import pg from 'pg';
import { config } from './config.js';

const { Pool } = pg;

const pool = new Pool({
  host: config.database.host,
  port: config.database.port,
  database: config.database.database,
  user: config.database.user,
  password: config.database.password,
});

export async function query(text, params) {
  const result = await pool.query(text, params);
  return result;
}

// Parse fandom and other_fandom into a single array
function parseFandoms(fandom, otherFandom) {
  const fandoms = [];

  if (fandom && fandom.trim()) {
    fandoms.push(fandom.trim());
  }

  if (otherFandom && otherFandom.trim()) {
    // Split by comma and clean up each fandom
    const others = otherFandom
      .split(',')
      .map(f => f.trim())
      .filter(f => f.length > 0);
    fandoms.push(...others);
  }

  return fandoms.length > 0 ? fandoms : null;
}

export async function insertCircle(data) {
  const fandoms = parseFandoms(data.fandom, data.other_fandom);

  const result = await query(
    `INSERT INTO circle_data (
      id, user_id, circle_code, name, circle_cut,
      sells_commission, sells_comic, sells_artbook, sells_photobook_general,
      sells_novel, sells_game, sells_music, sells_goods, sells_handmade_crafts,
      sells_magazine, sells_photobook_cosplay,
      circle_facebook, circle_instagram, circle_twitter, circle_other_socials,
      marketplace_link, fandoms, rating, sampleworks_images, day, circle_type, fetched_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, NOW())
    ON CONFLICT (id)
    DO UPDATE SET
      user_id = $2, circle_code = $3, name = $4, circle_cut = $5,
      sells_commission = $6, sells_comic = $7, sells_artbook = $8, sells_photobook_general = $9,
      sells_novel = $10, sells_game = $11, sells_music = $12, sells_goods = $13, sells_handmade_crafts = $14,
      sells_magazine = $15, sells_photobook_cosplay = $16,
      circle_facebook = $17, circle_instagram = $18, circle_twitter = $19, circle_other_socials = $20,
      marketplace_link = $21, fandoms = $22, rating = $23, sampleworks_images = $24,
      day = $25, circle_type = $26, fetched_at = NOW()
    RETURNING *`,
    [
      data.id, data.user_id, data.circle_code, data.name, data.circle_cut,
      data.SellsCommision ?? false, data.SellsComic ?? false, data.SellsArtbook ?? false,
      data.SellsPhotobookGeneral ?? false, data.SellsNovel ?? false, data.SellsGame ?? false,
      data.SellsMusic ?? false, data.SellsGoods ?? false, data.SellsHandmadeCrafts ?? false,
      data.SellsMagazine ?? false, data.SellsPhotobookCosplay ?? false,
      data.circle_facebook, data.circle_instagram, data.circle_twitter, data.circle_other_socials,
      data.marketplace_link, fandoms, data.rating,
      JSON.stringify(data.sampleworks_images), data.day, data.circle_type
    ]
  );
  return result.rows[0];
}

export async function insertBatch(dataItems) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const data of dataItems) {
      const fandoms = parseFandoms(data.fandom, data.other_fandom);

      await client.query(
        `INSERT INTO circle_data (
          id, user_id, circle_code, name, circle_cut,
          sells_commission, sells_comic, sells_artbook, sells_photobook_general,
          sells_novel, sells_game, sells_music, sells_goods, sells_handmade_crafts,
          sells_magazine, sells_photobook_cosplay,
          circle_facebook, circle_instagram, circle_twitter, circle_other_socials,
          marketplace_link, fandoms, rating, sampleworks_images, day, circle_type, fetched_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, NOW())
        ON CONFLICT (id)
        DO UPDATE SET
          user_id = $2, circle_code = $3, name = $4, circle_cut = $5,
          sells_commission = $6, sells_comic = $7, sells_artbook = $8, sells_photobook_general = $9,
          sells_novel = $10, sells_game = $11, sells_music = $12, sells_goods = $13, sells_handmade_crafts = $14,
          sells_magazine = $15, sells_photobook_cosplay = $16,
          circle_facebook = $17, circle_instagram = $18, circle_twitter = $19, circle_other_socials = $20,
          marketplace_link = $21, fandoms = $22, rating = $23, sampleworks_images = $24,
          day = $25, circle_type = $26, fetched_at = NOW()`,
        [
          data.id, data.user_id, data.circle_code, data.name, data.circle_cut,
          data.SellsCommision ?? false, data.SellsComic ?? false, data.SellsArtbook ?? false,
          data.SellsPhotobookGeneral ?? false, data.SellsNovel ?? false, data.SellsGame ?? false,
          data.SellsMusic ?? false, data.SellsGoods ?? false, data.SellsHandmadeCrafts ?? false,
          data.SellsMagazine ?? false, data.SellsPhotobookCosplay ?? false,
          data.circle_facebook, data.circle_instagram, data.circle_twitter, data.circle_other_socials,
          data.marketplace_link, fandoms, data.rating,
          JSON.stringify(data.sampleworks_images), data.day, data.circle_type
        ]
      );
    }
    await client.query('COMMIT');
    return dataItems.length;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getCircles(limit = 100, offset = 0) {
  const result = await query(
    'SELECT * FROM circle_data ORDER BY id LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  return result.rows;
}

export async function getCircleById(id) {
  const result = await query(
    'SELECT * FROM circle_data WHERE id = $1',
    [id]
  );
  return result.rows[0];
}

export async function getCount() {
  const result = await query('SELECT COUNT(*) as count FROM circle_data');
  return parseInt(result.rows[0].count);
}

export async function getAnalyticsSells() {
  const result = await query('SELECT * FROM analytics_sells');
  return result.rows[0];
}

export async function getAnalyticsFandom() {
  const result = await query('SELECT * FROM analytics_fandom');
  return result.rows;
}

export async function getAnalyticsRating() {
  const result = await query(
    'SELECT rating, COUNT(*) as count FROM circle_data WHERE rating IS NOT NULL GROUP BY rating ORDER BY count DESC'
  );
  return result.rows;
}

export async function getAnalyticsDay() {
  const result = await query(
    'SELECT day, COUNT(*) as count FROM circle_data WHERE day IS NOT NULL GROUP BY day ORDER BY count DESC'
  );
  return result.rows;
}

export async function createCrawlLog(startId, endId) {
  const result = await query(
    `INSERT INTO crawl_logs (start_id, end_id, status, started_at)
     VALUES ($1, $2, 'running', NOW())
     RETURNING *`,
    [startId, endId]
  );
  return result.rows[0];
}

export async function updateCrawlLog(logId, status, totalFetched, errorMessage = null) {
  const result = await query(
    `UPDATE crawl_logs
     SET status = $2, total_fetched = $3, error_message = $4, completed_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [logId, status, totalFetched, errorMessage]
  );
  return result.rows[0];
}

export async function getCrawlLogs(limit = 50) {
  const result = await query(
    'SELECT * FROM crawl_logs ORDER BY started_at DESC LIMIT $1',
    [limit]
  );
  return result.rows;
}

export async function closePool() {
  await pool.end();
}

export default {
  query,
  insertCircle,
  insertBatch,
  getCircles,
  getCircleById,
  getCount,
  getAnalyticsSells,
  getAnalyticsFandom,
  getAnalyticsRating,
  getAnalyticsDay,
  createCrawlLog,
  updateCrawlLog,
  getCrawlLogs,
  closePool,
};
