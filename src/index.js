import { Command } from 'commander';
import { fetchRange, testConnection, setDelay, getDelay } from './crawler.js';
import { insertBatch, createCrawlLog, updateCrawlLog, closePool } from './db.js';
import { config } from './config.js';

const program = new Command();

program
  .name('comifuro-crawler')
  .description('Crawl circle data from API and store in PostgreSQL')
  .version('1.0.0')
  .requiredOption('-s, --start <id>', 'Starting ID')
  .requiredOption('-e, --end <id>', 'Ending ID')
  .option('-d, --delay <ms>', 'Delay between API requests in milliseconds', (val) => parseInt(val))
  .option('-b, --batch <size>', 'Batch size for database inserts', '50')
  .parse(process.argv);

const options = program.opts();
const startId = parseInt(options.start);
const endId = parseInt(options.end);
const batchSize = parseInt(options.batch);

// Override delay if specified via CLI
if (options.delay) {
  setDelay(options.delay);
}

async function main() {
  const delayMs = getDelay();
  const totalRequests = endId - startId + 1;
  const estimatedTime = Math.round((totalRequests * delayMs) / 1000);

  console.log('=== Comifuro Crawler ===');
  console.log(`Start ID: ${startId}`);
  console.log(`End ID: ${endId}`);
  console.log(`Range: ${totalRequests} IDs`);
  console.log(`Delay: ${delayMs}ms between requests`);
  console.log(`Estimated time: ~${estimatedTime}s (${Math.round(estimatedTime / 60)}m)`);
  console.log('');

  // Validate configuration
  if (!config.api.baseUrl || !config.api.apiKey) {
    console.error('Error: API_BASE_URL and API_KEY must be set in .env file');
    process.exit(1);
  }

  // Test API connection
  console.log('Testing API connection...');
  const connected = await testConnection();
  if (!connected) {
    console.error('Error: Could not connect to API. Check your API_KEY.');
    process.exit(1);
  }
  console.log('API connection successful!');
  console.log('');

  // Create crawl log
  const crawlLog = await createCrawlLog(startId, endId);
  console.log(`Crawl log created with ID: ${crawlLog.id}`);

  try {
    console.log('Starting crawl...');
    console.log('');

    // Fetch data
    const results = await fetchRange(startId, endId, (fetched, total, found) => {
      process.stdout.write(`\rProgress: ${fetched}/${total} IDs checked, ${found} circles found`);
    });

    console.log('\n');
    console.log(`Found ${results.length} circles`);

    // Insert into database in batches
    if (results.length > 0) {
      console.log('Inserting into database...');
      let inserted = 0;

      for (let i = 0; i < results.length; i += batchSize) {
        const batch = results.slice(i, i + batchSize);
        await insertBatch(batch);
        inserted += batch.length;
        process.stdout.write(`\rInserted: ${inserted}/${results.length}`);
      }
      console.log('\n');
    }

    // Update crawl log
    await updateCrawlLog(crawlLog.id, 'completed', results.length);
    console.log('Crawl completed successfully!');
    console.log(`Total circles fetched: ${results.length}`);

  } catch (error) {
    console.error('\nError during crawl:', error.message);
    await updateCrawlLog(crawlLog.id, 'failed', 0, error.message);
    process.exit(1);
  } finally {
    await closePool();
  }
}

main();
