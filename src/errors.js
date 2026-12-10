export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const notFound = (message = 'Не знайдено') => new HttpError(404, 'not_found', message);
export const badRequest = (message) => new HttpError(400, 'bad_request', message);

// Для існуючого шляху з непідтримуваним методом: 405 і заголовок Allow
export function allow(...methods) {
  const header = methods.join(', ');
  return (req, res, next) => {
    res.set('Allow', header);
    next(new HttpError(405, 'method_not_allowed', `Метод ${req.method} не підтримується. Дозволено: ${header}`));
  };
}

export function notFoundHandler(req, res, next) {
  next(notFound('Такого шляху не існує'));
}

// Єдиний формат помилок: { "error": { "code": "...", "message": "..." } }
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let code = 'internal_error';
  let message = 'Внутрішня помилка сервера';

  if (err instanceof HttpError) {
    ({ status, code, message } = err);
  } else if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      status = 413;
      code = 'payload_too_large';
      message = 'Файл більший за 5 МБ';
    } else {
      status = 400;
      code = 'bad_request';
      message = `Некоректні дані форми (поле файлу має називатися photo): ${err.code}`;
    }
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    code = 'bad_request';
    message = 'Некоректний JSON у тілі запиту';
  } else {
    console.error(err);
  }

  res.status(status).json({ error: { code, message } });
}
