const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end('OK');
});
server.listen(5000, '0.0.0.0', () => {
  console.log('Test server listening on port 5000');
});
