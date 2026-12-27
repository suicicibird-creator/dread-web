"""Dread Web. Python 3.10+ and a WebGL2 browser. Local use only."""
import gzip, json, os, struct, sys, time, threading, webbrowser, re
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.request import Request,urlopen
from urllib.error import URLError
ROOT=Path(__file__).resolve().parent
PORT=int(os.getenv("DREAD_PORT","8791"))
ORIGIN=f"http://127.0.0.1:{PORT}"
CACHE=ROOT/'.cache'
SOURCE=os.getenv('DREAD_TILES','https://vector.openstreetmap.org/shortbread_v1')
UA='DreadWeb/0.1 (local interactive driving game; https://github.com/suicicibird-creator)'
LOCKS=[threading.Lock() for i in range(32)]
def raw(kind,x,y):
    with LOCKS[hash((kind,x,y))%32]:
        CACHE.mkdir(exist_ok=True)
        dst=CACHE/f'{kind}-{x}-{y}'
        if dst.exists() and time.time()-dst.stat().st_mtime<86400*30:return dst.read_bytes()
        url=(f'{SOURCE}/14/{x}/{y}.mvt' if kind=='map' else
             f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png')
        req=Request(url,headers={'User-Agent':UA,'Accept-Encoding':'gzip','Referer':ORIGIN+'/'})
        try:
            with urlopen(req,timeout=12) as res:
                b=res.read()
                if b.startswith(b'\x1f\x8b'):b=gzip.decompress(b)
                if kind=='map' and b and b[0]!=26:raise ValueError('invalid vector data')
                if kind=='dem' and b[:4]!=b'\x89PNG':raise ValueError('invalid elevation data')
                dst.write_bytes(b)
                return b
        except (URLError,ValueError,OSError):
            if dst.exists():return dst.read_bytes()
            raise

# Minimal protobuf reader for Shortbread vector geometry.
def var(b,i):
    v=n=0
    while True:
        t=b[i];i+=1;v|=(t&127)<<n
        if t<128:return v,i
        n+=7
def nums(b):
    i=0
    while i<len(b):
        v,i=var(b,i)
        yield v
def fields(b):
    i=0
    while i<len(b):
        tag,i=var(b,i); k=tag&7
        if k==0:v,i=var(b,i)
        elif k==2:
            n,i=var(b,i);v=b[i:i+n];i+=n
        elif k in (1,5):
            n=8 if k==1 else 4;v=struct.unpack_from('<d' if k==1 else '<f',b,i)[0];i+=n
        else:raise ValueError('wire')
        yield tag>>3,v
def value(b):
    for k,v in fields(b):
        return v.decode() if k==1 else (v>>1)^-(v&1) if k==6 else v
def decode(b):
    layers={}
    for k,msg in fields(b):
        if k!=3:continue
        row=list(fields(msg));name=dict(row)[1].decode()
        keys=[v.decode() for k,v in row if k==3]
        vals=[value(v) for k,v in row if k==4]
        extent=dict(row).get(5,4096)
        out=layers.setdefault(name,[])
        for k,v in row:
            if k!=2:continue
            f=dict(fields(v)); tags=iter(nums(f.get(2,b'')))
            props={keys[i]:vals[j] for i,j in zip(tags,tags)}
            geo=iter(nums(f[4]));x=y=0
            for op in geo:
                code=op&7
                if code==7:continue
                if code not in (1,2):raise ValueError('bad geometry')
                for _ in range(op>>3):
                    u,w=next(geo),next(geo);x+=(u>>1)^-(u&1);y+=(w>>1)^-(w&1)
                    if code==1:
                        points=[]
                        out.append([props,points])
                    points.extend((round(x*4096/extent),round(y*4096/extent)))
    return layers
class Server(SimpleHTTPRequestHandler):
    def end_headers(self):
        if self.path.split('?')[0].endswith(('.js','.css','.html','/')):
            self.send_header('Cache-Control','no-cache')
        super().end_headers()
    def do_GET(self):
        path=self.path.split('?')[0]
        if path=='/health':return self.reply(b'dread-web','text/plain')
        m=re.fullmatch(r'/(map|dem)/(\d{1,5})/(\d{1,5})',path)
        if m:
            kind,x,y=m.groups();x=int(x);y=int(y)
            if max(x,y)>=(16384 if kind=='map' else 4096):return self.send_error(400)
            try:
                b=raw(kind,x,y)
                if kind=='dem':return self.reply(b,'image/png')
                data=decode(b)
                payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
                return self.reply(gzip.compress(payload,compresslevel=2),'application/json',True)
            except Exception as e:
                self.log_error('%s',e)
                return self.send_error(502)
        if path=='/local-impala.js' and not (ROOT/'local-impala.js').is_file():return self.reply(b'null','application/json')
        if path=='/':path='/index.html'
        if not re.fullmatch('/[a-zA-Z0-9._-]+',path) or not path.endswith(('.html','.js','.css','.svg','.txt','.jpg','.hdr')):return self.send_error(404)
        self.path=path
        return super().do_GET()
    def do_HEAD(self): self.send_error(405)
    def reply(self,b,typ,zip=False):
        self.send_response(200);self.send_header('Content-type',typ)
        if zip:self.send_header('Content-Encoding','gzip')
        self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
if __name__=='__main__':
    os.chdir(ROOT)
    try:server=ThreadingHTTPServer(('127.0.0.1',PORT),Server)
    except OSError:
        with urlopen(ORIGIN+'/health',timeout=2) as res:
            if res.read(10)!=b'dread-web':raise
        webbrowser.open(ORIGIN)
    else:
        print(ORIGIN,flush=True)
        if '--silent' not in sys.argv:threading.Timer(.6,webbrowser.open,args=[ORIGIN]).start()
        server.serve_forever()

