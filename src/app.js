import express from 'express';
import { notFoundHandler, errorHandler } from './errors.js';

export function createApp(deps) {
  const app = express();
  app.set('json spaces', 2);
  app.disable('x-powered-by');

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
