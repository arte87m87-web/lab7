import express, { Router } from 'express';
import { allow, badRequest, notFound } from '../errors.js';
import { isUuid, toItem } from '../utils.js';

export function itemRouter({ pool, photos }) {
  const router = Router();

  // Некоректний id не може належати жодній речі, тому це 404
  router.param('id', (req, res, next, id) => {
    if (!isUuid(id)) return next(notFound('Річ не знайдена'));
    next();
  });

  router
    .route('/:id')
    .get(async (req, res) => {
      const { rows } = await pool.query('SELECT * FROM items WHERE id = $1', [req.params.id]);
      if (rows.length === 0) throw notFound('Річ не знайдена');
      res.json(toItem(rows[0]));
    })
    .patch(express.json(), async (req, res) => {
      const body = req.body;
      if (body === null || typeof body !== 'object' || Array.isArray(body)) {
        throw badRequest('Тіло запиту має бути JSON-об’єктом (Content-Type: application/json)');
      }
      const { name, description } = body;
      if (name === undefined && description === undefined) {
        throw badRequest('Потрібно передати name та/або description');
      }
      if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
        throw badRequest('name має бути непорожнім рядком');
      }
      if (description !== undefined && typeof description !== 'string') {
        throw badRequest('description має бути рядком');
      }

      // id, photoUrl і createdAt у тілі ігноруються: змінювати можна лише name і description
      const { rows } = await pool.query(
        `UPDATE items
            SET name = COALESCE($2, name),
                description = COALESCE($3, description)
          WHERE id = $1
      RETURNING *`,
        [req.params.id, name === undefined ? null : name.trim(), description ?? null],
      );
      if (rows.length === 0) throw notFound('Річ не знайдена');
      res.json(toItem(rows[0]));
    })
    .delete(async (req, res) => {
      const { rows } = await pool.query('DELETE FROM items WHERE id = $1 RETURNING photo_file', [req.params.id]);
      if (rows.length === 0) throw notFound('Річ не знайдена');
      await photos.remove(rows[0].photo_file);
      res.status(204).end();
    })
    .all(allow('GET', 'PATCH', 'DELETE'));

  return router;
}
