/**
 * Simple static server for the customer demo site.
 * Serves on port 3001 to create a different origin from the main app (port 3000).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const HTML_FILE = path.join(__dirname, 'customer-site.html');

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    fs.readFile(HTML_FILE, 'utf-8', (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Error loading page');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`\n  🌐 Customer demo site running at http://localhost:${PORT}`);
  console.log(`  → This simulates a different-origin customer website`);
  console.log(`  → The widget is loaded cross-origin from http://localhost:3000\n`);
});
