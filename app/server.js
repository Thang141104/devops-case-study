const http = require('node:http');

const server = http.createServer((req, res) => {
  if (req.url === '/healthz') {
    res.writeHead(200);
    return res.end('ok');
  }
  if (req.url === '/') {
    res.writeHead(200);
    return res.end(`version ${process.env.APP_VERSION || 'dev'}`);
  }
  res.writeHead(404);
  res.end('not found');
});

if (require.main === module) {
  server.listen(3000, () => console.log('listening on 3000'));
}
module.exports = server;