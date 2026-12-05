// Optional local QA server, not part of the deployed application.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function createServer() {
  return http.createServer((req, res) => {
    let route;
    try { route = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end(); return; }
    if (route.startsWith('/project/')) route = route.slice('/project'.length);
    if (route === '/') route = '/index.html';
    // Never serve credentials, checkpoints, source archives or internal docs.
    if (!/^\/(index\.html|styles\.css|js\/[a-z-]+\.js|assets\/(images|videos)\/[a-z0-9.-]+)$/.test(route)) {
      res.writeHead(404).end(); return;
    }
    try {
      const file = path.join(root, route);
      res.setHeader('Content-Type', ({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.gif':'image/gif','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4'})[path.extname(file)]);
      res.setHeader('Cache-Control', 'no-store');
      res.end(fs.readFileSync(file));
    } catch { res.writeHead(404).end(); }
  });
}
module.exports = { createServer };
if (require.main === module) createServer().listen(8080, '127.0.0.1', () => console.log('Preview: http://127.0.0.1:8080/project/'));
