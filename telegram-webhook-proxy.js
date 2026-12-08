const http = require('http');

const listenPort = 5679;
const targetHost = '127.0.0.1';
const targetPort = 5678;

const allowedPath = (url = '') =>
  url === '/webhook' ||
  url.startsWith('/webhook/') ||
  url === '/webhook-test' ||
  url.startsWith('/webhook-test/');

const server = http.createServer((req, res) => {
  if (!allowedPath(req.url)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const upstream = http.request(
    {
      hostname: targetHost,
      port: targetPort,
      method: req.method,
      path: req.url,
      headers: {
        ...req.headers,
        host: targetHost + ':' + targetPort,
        'x-forwarded-host': req.headers.host || '',
        'x-forwarded-proto': 'https',
      },
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode || 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    },
  );

  upstream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    }
    res.end('Webhook upstream unavailable');
  });

  req.pipe(upstream);
});

server.listen(listenPort, '127.0.0.1', () => {
  console.log('Telegram webhook proxy listening on http://127.0.0.1:' + listenPort);
});
