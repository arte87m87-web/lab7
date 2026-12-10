import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

// Фото зберігаються файлами на диску, у базі лише ім'я файлу
export function createPhotoStore(dir) {
  const root = path.resolve(dir);
  return {
    root,
    async save(buffer, ext) {
      const file = `${randomUUID()}.${ext}`;
      await fs.writeFile(path.join(root, file), buffer);
      return file;
    },
    async remove(file) {
      if (file) await fs.rm(path.join(root, file), { force: true });
    },
  };
}
