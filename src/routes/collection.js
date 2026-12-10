import { Router } from 'express';
import multer from 'multer';
import { allow, badRequest } from '../errors.js';
import { detectImage } from '../images.js';
import { toItem } from '../utils.js';

export function collectionRouter({ pool, photos }) {
  const router = Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });

  router
    .route('/')
    .get(async (req, res) => {
      const { rows } = await pool.query('SELECT * FROM items ORDER BY created_at, id');
      res.json(rows.map(toItem));
    })
    .post(upload.single('photo'), async (req, res) => {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      if (!name) throw badRequest(`Поле name обов'язкове і не може бути порожнім`);
      const description = typeof req.body?.description === 'string' ? req.body.description : '';

      let image = null;
      if (req.file) {
        image = detectImage(req.file.buffer);
        if (!image) throw badRequest('Файл не є зображенням (дозволені JPEG, PNG, WebP)');
      }

      const photoFile = image ? await photos.save(req.file.buffer, image.ext) : null;
      try {
        const { rows } = await pool.query(
          'INSERT INTO items (name, description, photo_file) VALUES ($1, $2, $3) RETURNING *',
          [name, description, photoFile],
        );
        const item = toItem(rows[0]);
        res.status(201).location(`/items/${item.id}`).json(item);
      } catch (err) {
        await photos.remove(photoFile);
        throw err;
      }
    })
    .all(allow('GET', 'POST'));

  return router;
}
