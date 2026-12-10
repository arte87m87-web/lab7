import { Router } from 'express';
import path from 'node:path';
import { allow } from '../errors.js';

const page = (name) => path.join(import.meta.dirname, '..', '..', 'public', name);

export function formsRouter() {
  const router = Router();
  router.route('/register').get((req, res) => res.sendFile(page('register.html'))).all(allow('GET'));
  return router;
}
