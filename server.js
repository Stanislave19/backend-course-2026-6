require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const db = require('./db');
const linksRouter = require('./routes/links');

const app = express();
const port = process.env.PORT || 8080;

const specText = fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8');
const spec = YAML.parse(specText);

app.use(express.json());
app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});

app.use('/links', linksRouter);

app.get('/:code', async (req, res) => {
  const row = await db.oneOrNone(
    'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING url',
    [req.params.code],
  );
  if (!row) {
    return res.status(404).json({ error: 'Посилання не знайдено' });
  }
  res.redirect(302, row.url);
});

app.use((req, res) => {
  res.status(404).json({ error: 'Сторінку не знайдено' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Некоректний JSON у тілі запиту' });
  }
  console.error(err);
  res.status(500).json({ error: 'Внутрішня помилка сервера' });
});

app.listen(port, () => {
  console.log(`Сервер запущено: http://localhost:${port}`);
});
