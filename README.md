# Comifuro Crawler

## Setup

1. Copy `.env.example` to `.env` and configure your settings
2. Install dependencies: `npm install`
3. Setup database: `npm run setup-db`
4. Run crawler: `npm run crawl -- --start 1 --end 100`
5. Start API server: `npm run server`
6. Start dashboard: `cd dashboard && npm run dev`

## Usage

```bash
# Crawl data with ID range
node src/index.js --start 1 --end 100

# Start the backend server
npm run server
```
