import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { allow, badRequest, notFound } from '../errors.js';
import { detectImage, MIME_BY_EXT } from '../images.js';
import { isUuid, toItem } from '../utils.js';

export function photoRouter({ pool, photos }) {
  const router = Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });

  router.param('id', (req, res, next, id) => {
    if (!isUuid(id)) return next(notFound('Річ не знайдена'));
    next();
  });

  router
    .route('/:id/photo')
    .get(async (req, res, next) => {
      const { rows } = await pool.query('SELECT photo_file FROM items WHERE id = $1', [req.params.id]);
      if (rows.length === 0) throw notFound('Річ не знайдена');
      const file = rows[0].photo_file;
      if (!file) throw notFound('Фото цієї речі ще не завантажене');

      // inline + правильний Content-Type: браузер показує зображення, а не завантажує файл
      res.set({
        'Content-Type': MIME_BY_EXT[path.extname(file).slice(1)] ?? 'application/octet-stream',
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
      });
      res.sendFile(file, { root: photos.root }, (err) => {
        if (err && !res.headersSent) next(notFound('Файл фото відсутній на диску'));
      });
    })
    .put(upload.single('photo'), async (req, res) => {
      const { rows } = await pool.query('SELECT photo_file FROM items WHERE id = $1', [req.params.id]);
      if (rows.length === 0) throw notFound('Річ не знайдена');
      const oldFile = rows[0].photo_file;

      if (!req.file) throw badRequest('Потрібен файл у полі photo');
      const image = detectImage(req.file.buffer);
      if (!image) throw badRequest('Файл не є зображенням (дозволені JPEG, PNG, WebP)');

      const newFile = await photos.save(req.file.buffer, image.ext);
      let updated;
      try {
        const result = await pool.query('UPDATE items SET photo_file = $2 WHERE id = $1 RETURNING *', [
          req.params.id,
          newFile,
        ]);
        updated = result.rows[0];
      } catch (err) {
        await photos.remove(newFile);
        throw err;
      }
      if (!updated) {
        await photos.remove(newFile);
        throw notFound('Річ не знайдена');
      }

      await photos.remove(oldFile); // старе фото більше не потрібне
      res.json(toItem(updated));
    })
    .all(allow('GET', 'PUT'));

  return router;
}
