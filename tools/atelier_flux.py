"""Cloudflare-hosted FLUX.2 Klein 9B, using the approved 1152x768 workflow."""
import base64, json, re, struct, time, uuid
from urllib import request, error, parse

MODEL = '@cf/black-forest-labs/flux-2-klein-9b'
WIDTH, HEIGHT = 1152, 768
INPUT_WIDTH, INPUT_HEIGHT = 432, 288
class AIError(RuntimeError): pass

def parse_body(raw):
    data = json.loads(raw)
    if not isinstance(data, dict): raise AIError('Invalid photo request.')
    src = data.get('image')
    if not isinstance(src, str) or len(src) > 2_000_000: raise AIError('Invalid reference image size.')
    m = re.fullmatch(r'data:image/png;base64,([A-Za-z0-9+/=]+)', src)
    if not m: raise AIError('Expected PNG jewellery reference.')
    image = base64.b64decode(m.group(1), validate=True)
    if len(image) < 24 or image[:8] != b'\x89PNG\r\n\x1a\n' or image[12:16] != b'IHDR' or struct.unpack('>II',image[16:24]) != (INPUT_WIDTH,INPUT_HEIGHT):
        raise AIError('Invalid reference dimensions. Reload Studio and retry.')
    parts = data.get('parts')
    if not isinstance(parts,list) or not 1<=len(parts)<=5: raise AIError('Invalid ring count.')
    def clean(value):
        if not isinstance(value,str): return ''
        return re.sub(r'[^\w\s&+.,-]','',value)[:64].strip()
    details=[]
    for p in parts:
        if not isinstance(p,dict) or not isinstance(p.get('stones'),list): raise AIError('Invalid ring information.')
        stones = ', '.join(dict.fromkeys(clean(s) for s in p['stones'][:16] if clean(s)))
        details.append(', '.join(x for x in (clean(p.get('name')), clean(p.get('metal')),stones) if x))
    count=('one ring','two rings','three rings','four rings','five rings')[len(parts)-1]
    prompt = ('Transform image 0 into an ultra-photorealistic luxury jewellery catalogue photograph. '
              f'Preserve the exact {count}, every gemstone, stone cut, prong, metal color, band and geometric shape. '
              'Natural brilliant diamond facets, realistic polished precious metal reflections, soft studio lighting, '
              'emerald green silk fabric. Frontal macro product photography. No additional jewellery or design changes. '
              'Keep all original stones, proportions and ring order; use the reference as the design authority. '
              'Ring details, top to bottom: '+ '; '.join(details))
    return image,prompt

def image_type(blob):
    if blob.startswith(b'\xff\xd8\xff'): return 'image/jpeg'
    if blob.startswith(b'\x89PNG\r\n\x1a\n'): return 'image/png'
    if blob[:4]==b'RIFF' and blob[8:12]==b'WEBP': return 'image/webp'
    raise AIError('Cloudflare returned an invalid photograph.')

class Flux:
    def __init__(self, account, token, opener=None):
        self.account,self.token=account,token
        self.opener=opener or request.build_opener()
        self.checked=0
    def configured(self):
        return bool(re.fullmatch('[0-9a-fA-F]{32}',self.account or '') and self.token and not re.search(r'\s',self.token))
    def call(self, path, body=None, content_type=None, timeout=20):
        if not self.configured():
            raise AIError('Start the photo server with your Cloudflare Account ID and API token.')
        headers={'Authorization':'Bearer '+self.token,'Accept':'application/json'}
        if content_type: headers['Content-Type']=content_type
        req=request.Request('https://api.cloudflare.com/client/v4/accounts/'+self.account+'/ai/'+path,data=body,headers=headers)
        try:
            with self.opener.open(req,timeout=timeout) as response:
                raw=response.read(12*1024*1024+1)
            if len(raw)>12*1024*1024: raise AIError('Photo response exceeds the size limit.')
            payload=json.loads(raw)
        except error.HTTPError as exc:
            if exc.code==429: raise AIError('Cloudflare rate or free quota limit reached. Save a browser preview or try later.') from None
            if exc.code in (401,403): raise AIError('Cloudflare credentials or Workers AI permissions are invalid.') from None
            raise AIError(f'Cloudflare photo service returned HTTP {exc.code}. Try the browser preview or retry later.') from None
        except (error.URLError, TimeoutError, OSError):
            raise AIError('Cloudflare photo service could not be reached. Check your internet connection.') from None
        except (ValueError,TypeError): raise AIError('Cloudflare returned an unreadable response.') from None
        if not isinstance(payload,dict) or payload.get('success') is not True:
            errors=payload.get('errors',[]) if isinstance(payload,dict) else []
            codes=[str(x.get('code')) for x in errors[:3] if isinstance(x,dict) and isinstance(x.get('code'),int)]
            raise AIError('Cloudflare did not complete the request'+(' (code '+', '.join(codes)+')' if codes else '')+'. Check the free quota and permissions, or save a browser preview.')
        return payload.get('result')
    def models(self):
        if not self.configured(): raise AIError('Cloudflare account or token missing. Restart the photo server.')
        if time.monotonic()-self.checked<60 and self.checked: return
        models=self.call('models/search?'+parse.urlencode({'search':'flux-2-klein'}))
        if not isinstance(models,list) or not any(isinstance(m,dict) and m.get('name')==MODEL for m in models):
            raise AIError('FLUX 9B is not accessible from this Cloudflare account.')
        self.checked=time.monotonic()
    def render(self,image,prompt):
        self.models()
        boundary='----Valeorin'+uuid.uuid4().hex
        chunks=[]
        for k,v in [('prompt',prompt),('width',str(WIDTH)),('height',str(HEIGHT))]:
            chunks.append((f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n').encode())
        chunks.extend([(f'--{boundary}\r\nContent-Disposition: form-data; name="input_image_0"; filename="jewellery.png"\r\nContent-Type: image/png\r\n\r\n').encode(),image,f'\r\n--{boundary}--\r\n'.encode()])
        result=self.call('run/'+MODEL,b''.join(chunks),'multipart/form-data; boundary='+boundary,180)
        if not isinstance(result,dict) or not isinstance(result.get('image'),str): raise AIError('FLUX finished without a photograph.')
        encoded=re.sub(r'^data:image/(?:jpeg|png|webp);base64,','',result['image'])
        try: blob=base64.b64decode(encoded,validate=True)
        except ValueError: raise AIError('FLUX returned an invalid picture.') from None
        if not 20<len(blob)<=8*1024*1024: raise AIError('FLUX returned an invalid picture size.')
        return blob,image_type(blob)
