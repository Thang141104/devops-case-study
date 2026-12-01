require('node:http').createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => { console.log('[ALERT]', body); res.end('ok'); });
}).listen(8080);
