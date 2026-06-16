import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// Serve built static assets
app.use(express.static(path.join(__dirname, 'dist')));

// SPA fallback — all routes serve index.html (hash routing handles the rest)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Smart Library server running on http://0.0.0.0:${PORT}`);
});
