// Dependency-free local HTTP server for the OT Monitor dashboard.
// Binds to loopback (127.0.0.1) only so it is not exposed on untrusted networks.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const host = '127.0.0.1';
const port = Number(process.env.PORT || 5173);
const htmlFile = path.join(__dirname, 'site', 'index.html');

http.createServer((req, res) => {
  const reqPath = (req.url || '/').split('?')[0];
  if (!['/', '/index.html'].includes(reqPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  fs.readFile(htmlFile, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Dashboard file missing');
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  });
}).listen(port, host, () => {
  console.log(`\nOT Monitor ready: http://${host}:${port}`);
  console.log('Leave this terminal open to keep the local dashboard available.');
});
