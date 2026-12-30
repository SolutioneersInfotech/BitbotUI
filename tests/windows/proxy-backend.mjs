// Transport-only Windows smoke fixture. No identity, financial data or execution adapter.
import {createServer} from 'node:http';import {createHash} from 'node:crypto';
const host='127.0.0.1:3443';
const server=createServer((req,res)=>{
 if(req.headers.host!==host){res.writeHead(403).end();return;}
 res.setHeader('Content-Type','application/json');
 if(req.url==='/health')return res.end(JSON.stringify({live:false,execution:'synthetic PAPER only'}));
 if(req.url==='/api/transport-probe')return res.end(JSON.stringify({host:req.headers.host,origin:req.headers.origin,forwarded:Boolean(req.headers.forwarded||req.headers['x-forwarded-host']||req.headers['x-forwarded-for']),csrf:req.headers['x-csrf-token']==='synthetic-proof'}));
 res.writeHead(401).end('{}');
});
server.on('upgrade',(req,socket)=>{
 if(req.url!=='/ws/transport-probe'||req.headers.host!==host||req.headers['x-forwarded-host'])return socket.destroy();
 const accept=createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
 socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');socket.write(Buffer.from([0x81,5,...Buffer.from('ready')]));socket.on('error',()=>{});
});
server.listen(3000,'127.0.0.1');for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>server.close());
