import { rmSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const CACHE_DIRS = [
  '.turbo',
  'apps/frontend/.angular',
  'apps/frontend/dist',
  'apps/backend/dist',
  'packages/utils/dist',
];

let removedCount = 0;

for (const relativeDir of CACHE_DIRS) {
  const fullPath = resolve(process.cwd(), relativeDir);
  if (!existsSync(fullPath)) {
    continue;
  }
  rmSync(fullPath, { recursive: true, force: true });
  console.log(`[clean] removido: ${relativeDir}`);
  removedCount += 1;
}

if (removedCount === 0) {
  console.log('[clean] nenhum cache/build antigo encontrado.');
} else {
  console.log(`[clean] concluído (${removedCount} diretório(s) limpo(s)).`);
}
