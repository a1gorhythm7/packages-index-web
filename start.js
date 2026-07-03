const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');

const rootDir = __dirname;
const frontendDir = path.join(rootDir, 'frontend');
const distDir = path.join(frontendDir, 'dist');
const apiDir = path.join(frontendDir, 'public', 'api');
const apiGenerator = path.join(rootDir, 'scripts', 'generate_api.py');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
};

function runCommand(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });

    proc.on('error', (err) => reject(err));
    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
      }
    });
  });
}

async function exists(filePath) {
  try {
    await fsp.access(filePath, fs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function prepareProduction() {
  if (!(await exists(apiDir))) {
    if (await exists(apiGenerator)) {
      console.log('Generating static API data...');
      await runCommand('python3', [apiGenerator], rootDir);
    } else {
      console.warn('Warning: production API directory not found:', apiDir);
      console.warn('Make sure frontend/public/api is present before starting.');
    }
  }

  if (!(await exists(distDir))) {
    console.log('Building frontend for production...');
    await runCommand('npm', ['run', 'build'], frontendDir);
  }
}

async function serveStatic(req, res) {
  const requestPath = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname);
  let filePath = path.join(distDir, requestPath);

  if (requestPath === '/' || requestPath.endsWith('/')) {
    filePath = path.join(distDir, 'index.html');
  }

  if (!(await exists(filePath))) {
    if (requestPath.startsWith('/api/') || path.extname(requestPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    filePath = path.join(distDir, 'index.html');
  }

  try {
    const data = await fsp.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = mime[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  } catch (err) {
    console.error('Failed to serve', filePath, err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
}

async function startServer() {
  await prepareProduction();

  const server = http.createServer((req, res) => {
    if (!req.url) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }
    serveStatic(req, res);
  });

  server.listen(port, host, () => {
    console.log(`Production server running at http://${host}:${port}`);
    console.log(`Serving static files from: ${distDir}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start production server:', error);
  process.exit(1);
});
