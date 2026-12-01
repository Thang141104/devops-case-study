const http = require('node:http');

const limits = [0.05, 0.1, 0.25, 0.5, 1];
const buckets = limits.map(() => 0);
const requests = {};
let count = 0;
let sum = 0;

function metrics() {
  const lines = Object.entries(requests).map(([s, n]) => `http_requests_total{status="${s}"} ${n}`);
  limits.forEach((le, i) => lines.push(`http_request_duration_seconds_bucket{le="${le}"} ${buckets[i]}`));
  lines.push(`http_request_duration_seconds_bucket{le="+Inf"} ${count}`);
  lines.push(`http_request_duration_seconds_sum ${sum}`);
  lines.push(`http_request_duration_seconds_count ${count}`);
  const cpu = process.cpuUsage();
  lines.push(`process_cpu_seconds_total ${(cpu.user + cpu.system) / 1e6}`);
  lines.push(`process_resident_memory_bytes ${process.memoryUsage().rss}`);
  return lines.join('\n') + '\n';
}

const server = http.createServer((req, res) => {
  if (req.url === '/metrics') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end(metrics());
  }
  const start = Date.now();
  let status = 200;
  let body = 'ok';
  if (req.url === '/') body = `version ${process.env.APP_VERSION || 'dev'}`;
  else if (req.url === '/work') {
    const until = Date.now() + 600;
    while (Date.now() < until) { /* burn CPU */ }
  } else if (req.url === '/fail') { status = 500; body = 'error'; }
  else if (req.url !== '/healthz') { status = 404; body = 'not found'; }
  res.writeHead(status);
  res.end(body);

  const seconds = (Date.now() - start) / 1000;
  requests[status] = (requests[status] || 0) + 1;
  limits.forEach((le, i) => { if (seconds <= le) buckets[i] += 1; });
  count += 1;
  sum += seconds;
  console.log(JSON.stringify({ time: new Date().toISOString(), url: req.url, status, seconds }));
});

if (require.main === module) {
  server.listen(3000, () => console.log('listening on 3000'));
}
module.exports = server;
