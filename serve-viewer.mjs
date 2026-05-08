import {createReadStream, statSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join, normalize, resolve} from 'node:path';

const root = resolve(process.cwd());
const port = Number(process.env.PORT ?? 4173);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
};

const getFilePath = (urlPath) => {
  const rawPath = decodeURIComponent(urlPath.split('?')[0]);
  const cleanPath = normalize(rawPath.replace(/^[/\\]+/, '')).replace(/^(\.\.[/\\])+/, '');
  const relativePath = cleanPath === '' || cleanPath === '.' ? 'viewer.html' : cleanPath;
  return join(root, relativePath);
};

createServer((request, response) => {
  const filePath = getFilePath(request.url ?? '/');

  if (!filePath.startsWith(root)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  try {
    const stat = statSync(filePath);
    if (!stat.isFile()) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }

    response.writeHead(200, {
      'Content-Type': mimeTypes[extname(filePath)] ?? 'application/octet-stream',
      'Content-Length': stat.size,
    });
    createReadStream(filePath).pipe(response);
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Viewer running at http://localhost:${port}`);
});
