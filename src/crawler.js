import axios from 'axios';
import { config } from './config.js';

// Debug: show loaded config (mask API key)
console.log('Loaded API config:');
console.log('  Base URL:', config.api.baseUrl);
console.log('  API Key:', config.api.apiKey ? `${config.api.apiKey.substring(0, 10)}...` : 'NOT SET');

// Extract base URL and table name
const baseUrl = config.api.baseUrl;
const tableName = 'circle_data';

const api = axios.create({
  headers: {
    'Apikey': config.api.apiKey,
    'Authorization': `Bearer ${config.api.apiKey}`,
    'Content-Type': 'application/json',
  },
});

let delayMs = config.api.delayMs;

export function setDelay(ms) {
  delayMs = ms;
}

export function getDelay() {
  return delayMs;
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchWithRetry(id, maxRetries = 3) {
  const url = `${baseUrl}?select=*&id=eq.${id}`;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await api.get(url);
      if (response.data && response.data.length > 0) {
        return response.data[0];
      }
      return null;
    } catch (error) {
      const status = error.response?.status;

      // Rate limited - wait longer and retry
      if (status === 429) {
        const waitTime = delayMs * attempt * 2;
        console.log(`\nRate limited, waiting ${waitTime}ms before retry ${attempt}/${maxRetries}`);
        await sleep(waitTime);
        continue;
      }

      // Not found - not an error
      if (status === 404) {
        return null;
      }

      // Server error - retry
      if (status >= 500 && attempt < maxRetries) {
        await sleep(delayMs * attempt);
        continue;
      }

      throw error;
    }
  }
  return null;
}

export async function fetchById(id) {
  return fetchWithRetry(id);
}

export async function fetchRange(startId, endId, onProgress = null) {
  const results = [];
  const total = endId - startId + 1;
  let fetched = 0;

  for (let id = startId; id <= endId; id++) {
    try {
      const data = await fetchWithRetry(id);
      if (data) {
        results.push(data);
      }
      fetched++;

      if (onProgress && fetched % 10 === 0) {
        onProgress(fetched, total, results.length);
      }

      // Delay between requests to avoid rate limiting
      if (id < endId) {
        await sleep(delayMs);
      }
    } catch (error) {
      console.error(`\nError fetching ID ${id}:`, error.message);
    }
  }

  return results;
}

export async function testConnection() {
  try {
    const url = `${baseUrl}?select=id&limit=1`;
    console.log('Testing URL:', url);
    const response = await api.get(url);
    return true;
  } catch (error) {
    console.error('API connection failed:', error.message);

    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    }
    return false;
  }
}

export default {
  fetchById,
  fetchRange,
  testConnection,
  setDelay,
  getDelay,
};
