import { createServer, request } from 'node:http'
import { connect } from 'node:net'
if (process.env.TEST_ISOLATED !== '1') throw Error('Disposable browser container required')
const host = '127.0.0.1'
function proxy(req, res, port, path) {
  const target = request({ host, port, path, headers: req.headers, method: req.method }, reply => {
    res.writeHead(reply.statusCode, reply.headers)
    reply.pipe(res)
  })
  target.on('error', () => { res.writeHead(502); res.end() })
  req.pipe(target)
}
const web = createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname
  if (pathname.startsWith('/api/_nuxt_icon/')) return proxy(req, res, 3020, req.url)
  if (pathname.startsWith('/api/')) return proxy(req, res, 4000, req.url.slice(4))
  if (pathname.startsWith('/socket.io/') || pathname.startsWith('/uploads/')) return proxy(req, res, 4000, req.url)
  return proxy(req, res, 3020, req.url)
})
web.on('upgrade', (req, socket, head) => {
  if (!req.url.startsWith('/socket.io/')) return socket.destroy()
  const upstream = connect(4000, host, () => {
    const headers = Object.entries(req.headers).map(([k, v]) => k + ': ' + v).join('\r\n')
    upstream.write('GET ' + req.url + ' HTTP/1.1\r\n' + headers + '\r\n\r\n')
    upstream.write(head)
    upstream.pipe(socket).pipe(upstream)
  })
  socket.on('error', () => upstream.destroy())
  upstream.on('error', () => socket.destroy())
})
web.listen(5000, host)
