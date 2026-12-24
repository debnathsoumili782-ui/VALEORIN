"""VALEORIN local website and Cloudflare photo bridge. No local GPU or model required."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit, unquote
import argparse, getpass, json, os, re, threading
from atelier_flux import Flux, AIError, parse_body, MODEL, WIDTH, HEIGHT
ROOT=Path(__file__).resolve().parent.parent
LOCK=threading.Lock()
PUBLIC_DIRS={'assets','css','data','js','pages'}
PUBLIC_FILES={'index.html','favicon.ico','favicon.svg','robots.txt','manifest.json','manifest.webmanifest','sitemap.xml'}
MAX_BODY=2_100_000

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def safe_host(self): return self.headers.get('Host','').lower() in {f'localhost:{self.server.server_port}',f'127.0.0.1:{self.server.server_port}'}
    def json_response(self,status,data):
        body=json.dumps(data).encode()
        self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
    def public(self):
        parts=[x for x in unquote(urlsplit(self.path).path).split('/') if x]
        if any(x.startswith('.') or '\\' in x or x.lower() in ('__pycache__','node_modules','venv') for x in parts): return False
        if not(parts==[] or (len(parts)==1 and parts[0] in PUBLIC_FILES) or parts[0] in PUBLIC_DIRS): return False
        try: Path(self.translate_path(self.path)).resolve().relative_to(ROOT)
        except ValueError: return False
        return True
    def do_GET(self):
        if not self.safe_host(): return self.json_response(403,{'error':'Localhost only.'})
        if urlsplit(self.path).path=='/api/atelier/status':
            try: self.server.flux.models(); available=True; message='Ready'
            except AIError as exc: available=False; message=str(exc)
            return self.json_response(200,{'available':False,'renderer':'FLUX.2 Klein 9B','aiAvailable':available,'aiMessage':message,'aiSource':'browser','width':WIDTH,'height':HEIGHT})
        if not self.public(): return self.send_error(403)
        return super().do_GET()
    def do_HEAD(self):
        if not self.safe_host() or not self.public(): return self.send_error(403)
        return super().do_HEAD()
    def list_directory(self,path): return self.send_error(403)
    def do_POST(self):
        if urlsplit(self.path).path!='/api/atelier/refine': return self.json_response(404,{'error':'Unknown endpoint.'})
        if not self.safe_host() or self.headers.get('Origin')!=f"http://{self.headers.get('Host')}": return self.json_response(403,{'error':'Only this local VALÉORIN page may request a photo.'})
        if self.headers.get_content_type()!='application/json': return self.json_response(415,{'error':'Expected JSON reference.'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=MAX_BODY: raise ValueError
        except ValueError: return self.json_response(413,{'error':'Invalid reference size.'})
        if not LOCK.acquire(blocking=False): return self.json_response(409,{'error':'A photo is already generating. Please wait.'})
        try:
            try: image,prompt=parse_body(self.rfile.read(length))
            except (ValueError,TypeError,KeyError,AIError) as exc: return self.json_response(400,{'error':str(exc) if isinstance(exc,AIError) else 'Invalid photo request.'})
            print('Preparing catalogue photo with Cloudflare FLUX...',flush=True)
            blob,kind=self.server.flux.render(image,prompt)
            self.send_response(200); self.send_header('Content-Type',kind); self.send_header('Content-Length',str(len(blob))); self.send_header('Cache-Control','no-store'); self.end_headers(); self.wfile.write(blob)
            print('Catalogue photo received.',flush=True)
        except AIError as exc: self.json_response(503,{'error':str(exc)})
        except (BrokenPipeError,ConnectionResetError): pass
        finally: LOCK.release()

def main():
    ap=argparse.ArgumentParser(description=__doc__); ap.add_argument('--port',type=int,default=8001); ap.add_argument('--preview-only',action='store_true'); a=ap.parse_args()
    # Bind before asking for secrets, so a port conflict doesn't waste setup.
    try: server=ThreadingHTTPServer(('127.0.0.1',a.port),Handler)
    except OSError: ap.error(f'Port {a.port} is busy. Stop the old website server and retry.')
    try:
        account='' if a.preview_only else os.environ.get('CLOUDFLARE_ACCOUNT_ID','').strip()
        token='' if a.preview_only else os.environ.get('CLOUDFLARE_API_TOKEN','').strip()
        if not a.preview_only:
            if not re.fullmatch('[0-9a-fA-F]{32}',account):
                account=input('Cloudflare Account ID (32 characters): ').strip()
            if not re.fullmatch('[0-9a-fA-F]{32}',account): ap.error('Invalid Account ID.')
            if not token: token=getpass.getpass('Cloudflare Workers AI token (hidden): ').strip()
            if not token: ap.error('API token missing. Use --preview-only for offline use.')
        server.flux=Flux(account,token)
        print(f'VALÉORIN: http://localhost:{a.port}/',flush=True)
        print(f'Photo: {MODEL} | {WIDTH}x{HEIGHT} | Cloudflare free-plan quota applies',flush=True)
        print('Local development only. Keep Cloudflare on the Free plan; do not expose this server publicly.',flush=True)
        server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
if __name__=='__main__': main()
