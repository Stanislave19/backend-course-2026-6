const express = require('express');
const db = require('../db');

const router = express.Router();

function toLink(row, req) {
  return {
    code: row.code,
    url: row.url,
    shortUrl: `${req.protocol}://${req.get('host')}/${row.code}`,
    clicks: row.clicks,
    createdAt: row.created_at,
  };
}

router.get('/', async (req, res) => {
  const rows = await db.any('SELECT code, url, clicks, created_at FROM links ORDER BY id DESC');
  res.json(rows.map((row) => toLink(row, req)));
});

router.get('/:code', async (req, res) => {
  const row = await db.oneOrNone(
    'SELECT code, url, clicks, created_at FROM links WHERE code = $1',
    [req.params.code],
  );
  if (!row) {
    return res.status(404).json({ error: 'Посилання не знайдено' });
  }
  res.json(toLink(row, req));
});

module.exports = router;