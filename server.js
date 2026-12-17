import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/firestore.rules',
  '/draft_firestore.rules',
  '/firebase-blueprint.json',
  '/security_spec.md',
  '/firestore.rules.test.ts',
  '/eslint.config.js',
  '/.env',
  '/.env.example',
  '/.gitignore',
]);

app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (reqPath.startsWith('/.') || BLOCKED_FILES.has(reqPath)) {
    return res.status(404).end();
  }
  next();
});

app.use(
  express.static(__dirname, {
    index: 'index.html',
    dotfiles: 'ignore',
    setHeaders(res, filePath) {
      if (/\.(html|css|js|json)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  })
);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Static portfolio server running on http://0.0.0.0:${PORT}`);
});
