require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const db = require('./db');

const app = express();
const port = process.env.PORT || 8080;

const specText = fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8');
const spec = YAML.parse(specText);

app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});

app.listen(port, () => {
  console.log(`Сервер запущено: http://localhost:${port}`);
});