import express from 'express';
import cors from 'cors';
import {
  getCircles,
  getCircleById,
  getCount,
  getAnalyticsSells,
  getAnalyticsFandom,
  getAnalyticsRating,
  getAnalyticsDay,
  getCrawlLogs,
  closePool
} from './db.js';
import { config } from './config.js';

const app = express();
app.use(cors());
app.use(express.json());

// Get all circles with pagination
app.get('/api/circles', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;
    const circles = await getCircles(limit, offset);
    const total = await getCount();
    res.json({ circles, total, limit, offset });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single circle by ID
app.get('/api/circles/:id', async (req, res) => {
  try {
    const circle = await getCircleById(parseInt(req.params.id));
    if (!circle) {
      return res.status(404).json({ error: 'Circle not found' });
    }
    res.json(circle);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get total count
app.get('/api/count', async (req, res) => {
  try {
    const count = await getCount();
    res.json({ count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Analytics endpoints
app.get('/api/analytics/sells', async (req, res) => {
  try {
    const data = await getAnalyticsSells();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/analytics/fandom', async (req, res) => {
  try {
    const data = await getAnalyticsFandom();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/analytics/rating', async (req, res) => {
  try {
    const data = await getAnalyticsRating();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/analytics/day', async (req, res) => {
  try {
    const data = await getAnalyticsDay();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Crawl logs
app.get('/api/crawl-logs', async (req, res) => {
  try {
    const logs = await getCrawlLogs();
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

const server = app.listen(config.server.port, () => {
  console.log(`Server running on port ${config.server.port}`);
  console.log(`API available at http://localhost:${config.server.port}/api`);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down...');
  await closePool();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
