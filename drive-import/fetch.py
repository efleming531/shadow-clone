import os,sys,re,urllib.request,io,json,hashlib
from PIL import Image,ImageOps
os.makedirs('out/files',exist_ok=True);os.makedirs('out/thumbs',exist_ok=True)
res=[]
for line in open('drive-import/ids.txt'):
    folder,fid,name=line.strip().split('|')
    url=f"https://drive.usercontent.google.com/download?id={fid}&export=download&confirm=t"
    try:
        b=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=120).read()
        im=ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert('RGB')
        base=re.sub(r'[^a-z0-9]+','-',(folder+'-'+name).lower()).strip('-')+'-'+hashlib.sha1(b[:1<<20]).hexdigest()[:8]
        r=min(1,2048/max(im.size));im2=im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS);im2.save(f'out/files/{base}.jpg',quality=88)
        th=im.copy();th.thumbnail((480,480));th.save(f'out/thumbs/{base}.jpg',quality=80)
        res.append(dict(folder=folder,drive_id=fid,name=name,id=base,w=im2.width,h=im2.height,orig_bytes=len(b)));print('ok',folder,name,flush=True)
    except Exception as e:
        res.append(dict(folder=folder,drive_id=fid,name=name,error=str(e)));print('ERR',folder,name,e,flush=True)
json.dump(res,open('out/manifest.json','w'),indent=1)
