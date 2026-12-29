import { preview } from 'vite';
import { apiOrigin, origin, output, save } from './common.mjs';
import { join } from 'node:path';
const url = new URL(origin);
const server = await preview({ preview: { port: Number(url.port), host: 'localhost', strictPort: true, proxy: { '/api': { target: new URL(apiOrigin).origin, changeOrigin: true } } } });
save(join(output, 'preview-process.json'), { pid: process.pid, origin, mode: 'production-build-vite-preview', startedAt: new Date().toISOString() });
console.log(`Production preview ready: ${origin}`);
for (const event of ['SIGINT', 'SIGTERM']) process.on(event, () => { server.httpServer.close(); process.exit(0); });
