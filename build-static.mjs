import { copyFile, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');
const client = join(dist, 'client');
const server = join(dist, 'server');

await rm(dist, { recursive:true, force:true });
await mkdir(client, { recursive:true });
await mkdir(server, { recursive:true });

for (const file of ['index.html', 'exam.html', 'cyber-v2.css', 'cyber-v2.js', 'og.png', 'favicon.png', 'apple-touch-icon.png', 'guard-ng-mark-sm.png', 'guard-tuwaiq.png']) {
  await copyFile(join(root, file), join(client, file));
}
await copyFile(join(root, 'worker', 'index.js'), join(server, 'index.js'));

console.log('Static Sites build ready: dist/client + dist/server/index.js');
