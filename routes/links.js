const express = require('express');
const crypto = require('crypto');
const db = require('../db');

const router = express.Router();

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const ALIAS_PATTERN = /^[A-Za-z0-9_-]{3,30}$/;
const RESERVED = ['docs', 'health', 'links'];

function toLink(row, req) {
  return {
    code: row.code,
    url: row.url,
    shortUrl: `${req.protocol}://${req.get('host')}/${row.code}`,
    clicks: row.clicks,
    createdAt: row.created_at,
  };
}

function isValidUrl(value) {
  if (typeof value !== 'string') {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function generateCode() {
  let code = '';
  for (let i = 0; i < 7; i++) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
}

function insertLink(code, url) {
  return db.one(
    'INSERT INTO links (code, url) VALUES ($1, $2) RETURNING code, url, clicks, created_at',
    [code, url],
  );
}

router.get('/', async (req, res) => {
  const rows = await db.any('SELECT code, url, clicks, created_at FROM links ORDER BY id DESC');
  res.json(rows.map((row) => toLink(row, req)));
});

router.post('/', async (req, res) => {
  const { url, alias } = req.body ?? {};

  if (!isValidUrl(url)) {
    return res.status(400).json({ error: 'Поле url має бути адресою http або https' });
  }

  let row;

  if (alias !== undefined) {
    if (typeof alias !== 'string' || !ALIAS_PATTERN.test(alias)) {
      return res.status(400).json({ error: 'alias: від 3 до 30 символів A-Z, a-z, 0-9, - або _' });
    }
    if (RESERVED.includes(alias.toLowerCase())) {
      return res.status(409).json({ error: 'Цей alias зарезервований сервісом' });
    }
    try {
      row = await insertLink(alias, url);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'Alias уже зайнятий' });
      }
      throw err;
    }
  } else {
    for (let attempt = 0; attempt < 5 && !row; attempt++) {
      try {
        row = await insertLink(generateCode(), url);
      } catch (err) {
        if (err.code !== '23505') {
          throw err;
        }
      }
    }
    if (!row) {
      throw new Error('Не вдалося згенерувати унікальний код');
    }
  }

  res.status(201).location(`/links/${row.code}`).json(toLink(row, req));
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

router.patch('/:code', async (req, res) => {
  const { url } = req.body ?? {};
  if (!isValidUrl(url)) {
    return res.status(400).json({ error: 'Поле url має бути адресою http або https' });
  }
  const row = await db.oneOrNone(
    'UPDATE links SET url = $1 WHERE code = $2 RETURNING code, url, clicks, created_at',
    [url, req.params.code],
  );
  if (!row) {
    return res.status(404).json({ error: 'Посилання не знайдено' });
  }
  res.json(toLink(row, req));
});

router.delete('/:code', async (req, res) => {
  const result = await db.result('DELETE FROM links WHERE code = $1', [req.params.code]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Посилання не знайдено' });
  }
  res.status(204).end();
});

module.exports = router;
