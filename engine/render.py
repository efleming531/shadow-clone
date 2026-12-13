#!/usr/bin/env python3
"""Yuzu content engine renderer.
usage: python3 render.py '<json plan>' OUTDIR
plan = {"format": "headline_static"|"clip_reel"|"photo"|"ad_repost",
        "asset_url": "...", "asset_kind": "clip"|"photo"|"ad", "headline": "...", "sub": "...",
        "cta": "Tap for your free design →", "local": true|false, "slug": "...",
        "audio": "music"|"original", "music": "<track name, optional>", "concept": "..."}
Audio rule (Eric, 2026-12-13): every video is muted and gets a music bed from library/music,
unless Eric talking IS the content (asset meta.audio = 'original') -> keep his voice, no music.
format "music_only": take an already-rendered video and only swap its sound (mute + music).
Prints JSON: {"files":[{"path":..., "kind":"image"|"video", "use":"feed"|"reel"}]}"""
import json, os, sys, subprocess, urllib.request, tempfile, glob
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
H=os.path.dirname(os.path.abspath(__file__)); FD=H+'/fonts/'
NAVY=(14,22,37); GOLD=(235,201,78); WHITE=(255,255,255)
def font(n,s): return ImageFont.truetype(FD+n,s)
def fetch(url,dst):
    if url.startswith('http'): urllib.request.urlretrieve(url,dst)
    else: import shutil; shutil.copy(url,dst)
    return dst
def wrap(d,t,f,mw):
    out=[];cur=''
    for w in t.split():
        s=(cur+' '+w).strip()
        if d.textlength(s,font=f)<=mw: cur=s
        else: out.append(cur);cur=w
    out.append(cur);return [l for l in out if l]
def cover(im,W,H,fy=.5):
    r=max(W/im.width,H/im.height); im=im.resize((int(im.width*r)+1,int(im.height*r)+1),Image.LANCZOS)
    x=(im.width-W)//2;y=int((im.height-H)*fy);return im.crop((x,y,x+W,y+H))
def shade(im,top,bottom):
    W,H=im.size;m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m)
    for y in range(H):
        a=0
        if top and y<top:a=int(225*(1-y/top))
        if bottom and y>H-bottom:a=max(a,int(235*(y-(H-bottom))/bottom))
        d.line([(0,y),(W,y)],fill=a)
    return Image.composite(Image.new('RGB',(W,H),NAVY),im,m)
def logo(im,W,y,h):
    lg=Image.open(FD+'logo.png').convert('RGBA');lg=lg.resize((int(lg.width*h/lg.height),h),Image.LANCZOS);im.paste(lg,((W-lg.width)//2,y),lg)
def text_block(d,t,y,size,fill,W,lh=1.1,shadow=True):
    f=font('MontXB.ttf',size)
    for ln in wrap(d,t,f,W-140):
        w=d.textlength(ln,font=f);x=(W-w)/2
        if shadow:d.text((x+3,y+4),ln,font=f,fill=(0,0,0))
        d.text((x,y),ln,font=f,fill=fill);y+=int(size*lh)
    return y
def link(d,t,y,W,size=36):
    f=font('DejaVuSansMono-Bold.ttf',size);w=d.textlength(t,font=f);x=(W-w)/2
    d.text((x,y),t,font=f,fill=GOLD);d.line([(x,y+size+8),(x+w,y+size+8)],fill=GOLD,width=3)
def still_of(p,kind,tmp):
    if kind=='photo' or p.lower().endswith(('.jpg','.jpeg','.png')): return Image.open(p).convert('RGB')
    o=tmp+'/still.jpg';subprocess.run(['ffmpeg','-v','error','-y','-ss','1','-i',p,'-frames:v','1','-q:v','2',o],check=True);return Image.open(o).convert('RGB')
def headline_static(src,kind,plan,out,W=1080,Hh=1350):
    im=cover(still_of(src,kind,os.path.dirname(out)),W,Hh,.45);im=ImageEnhance.Brightness(im).enhance(1.12);im=shade(im,int(Hh*.42),int(Hh*.3));d=ImageDraw.Draw(im)
    y=text_block(d,plan['headline'],int(Hh*.07),78,WHITE,W)
    if plan.get('sub'):text_block(d,plan['sub'],y+12,36,GOLD,W,shadow=False)
    link(d,plan.get('cta','Tap for your free design →'),Hh-150,W);logo(im,W,Hh-95,64);im.save(out,quality=90);return out
def photo_plain(src,kind,plan,out,W=1080,Hh=1350):
    im=cover(still_of(src,kind,os.path.dirname(out)),W,Hh,.5);im=shade(im,0,200);logo(im,W,Hh-110,70);im.save(out,quality=90);return out
def caption_png(text,W,Hh,path,y_frac=.2,size=72):
    im=Image.new('RGBA',(W,Hh),(0,0,0,0));d=ImageDraw.Draw(im);f=font('MontXB.ttf',size);y=int(Hh*y_frac)
    for ln in wrap(d,text,f,W-150):
        w=d.textlength(ln,font=f);d.text(((W-w)/2,y),ln,font=f,fill=WHITE,stroke_width=6,stroke_fill=(0,0,0));y+=int(size*1.12)
    im.save(path)
def end_card(W,Hh,path,cta):
    im=Image.new('RGB',(W,Hh),NAVY);d=ImageDraw.Draw(im);logo(im,W,int(Hh*.3),150)
    y=text_block(d,'Free design visit',int(Hh*.47),64,WHITE,W,shadow=False);y=text_block(d,'with a mockup of your house',y,40,GOLD,W,shadow=False)
    sf=font('DejaVuSans-Bold.ttf',52);st='★★★★★';d.text(((W-d.textlength(st,font=sf))/2,y+40),st,font=sf,fill=(251,188,4))
    bf=font('MontXB.ttf',44);w=d.textlength(cta,font=bf);bx=(W-w)/2-40;by=y+150;d.rounded_rectangle([bx,by,bx+w+80,by+100],radius=50,fill=GOLD);d.text((bx+40,by+24),cta,font=bf,fill=NAVY)
    f=font('MontXB.ttf',30);t='yuzulighting.com';d.text(((W-d.textlength(t,font=f))/2,Hh-140),t,font=f,fill=(200,200,200));im.save(path)
def clip_reel(src,plan,out,W=1080,Hh=1920):
    tmp=os.path.dirname(out);cap=tmp+'/cap.png';caption_png(plan['headline'],W,Hh,cap,.18,76)
    dur=float(json.loads(subprocess.run(['ffprobe','-v','error','-print_format','json','-show_format',src],capture_output=True,text=True).stdout)['format']['duration'])
    d=min(max(dur,3),9)
    vf=f"[0:v]fps=30,scale={W}:{Hh}:force_original_aspect_ratio=increase,crop={W}:{Hh},setsar=1,loop=loop=-1:size=32767,trim=duration={d}[v];[v][1:v]overlay=0:0,format=yuv420p[o]"
    a=tmp+'/a.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-i',cap,'-filter_complex',vf,'-map','[o]','-t',str(d),'-an','-c:v','libx264','-preset','veryfast','-crf','21',a],check=True)
    ec=tmp+'/end.png';end_card(W,Hh,ec,'Book your free design →');b=tmp+'/b.mp4'
    subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-t','2.5','-i',ec,'-vf','fps=30,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','21',b],check=True)
    l=tmp+'/l.txt';open(l,'w').write(f"file '{a}'\nfile '{b}'\n")
    sil=tmp+'/silent.mp4';subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',l,'-an','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p',sil],check=True)
    return set_audio(sil,plan,out,src,d)
MUSIC=os.path.normpath(H+'/../library/music')
CONCEPT_MUSIC={'holiday':'holiday-glow','game_day':'game-day','july4':'game-day','halloween':'warm-night'}
def music_track(plan):
    n=plan.get('music') or CONCEPT_MUSIC.get(plan.get('concept',''),'warm-night');p=f'{MUSIC}/{n}.m4a'
    return p if os.path.exists(p) else sorted(glob.glob(MUSIC+'/*.m4a'))[0]
def vdur(p): return float(json.loads(subprocess.run(['ffprobe','-v','error','-print_format','json','-show_format',p],capture_output=True,text=True).stdout)['format']['duration'])
def set_audio(video,plan,out,orig_src=None,orig_len=None):
    """Mute the video and lay music under it, or keep the original voice when plan audio == 'original'."""
    d=vdur(video)
    if plan.get('audio')=='original' and orig_src:
        ol=orig_len or d
        af=f"[1:a]atrim=0:{ol},asetpts=PTS-STARTPTS,loudnorm=I=-16:TP=-1.5,apad,atrim=0:{d}[a]"
        cmd=['ffmpeg','-v','error','-y','-i',video,'-i',orig_src,'-filter_complex',af,'-map','0:v','-map','[a]']
    else:
        af=f"[1:a]volume=0.8,afade=t=in:d=0.3,afade=t=out:st={max(d-1.2,0)}:d=1.2,atrim=0:{d}[a]"
        cmd=['ffmpeg','-v','error','-y','-i',video,'-stream_loop','-1','-i',music_track(plan),'-filter_complex',af,'-map','0:v','-map','[a]']
    subprocess.run(cmd+['-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True);return out
def main():
    plan=json.loads(sys.argv[1]);od=sys.argv[2];os.makedirs(od,exist_ok=True);tmp=tempfile.mkdtemp()
    ext=os.path.splitext(plan['asset_url'].split('?')[0])[1] or '.mp4';src=fetch(plan['asset_url'],tmp+'/src'+ext)
    slug=plan.get('slug','post');fmt=plan['format'];files=[]
    if fmt=='headline_static':
        files.append({'path':headline_static(src,plan.get('asset_kind'),plan,f'{od}/{slug}-feed.jpg'),'kind':'image','use':'feed'})
    elif fmt=='photo':
        files.append({'path':photo_plain(src,plan.get('asset_kind'),plan,f'{od}/{slug}-feed.jpg'),'kind':'image','use':'feed'})
    elif fmt=='clip_reel':
        files.append({'path':clip_reel(src,plan,f'{od}/{slug}-reel.mp4'),'kind':'video','use':'reel'})
    elif fmt=='music_only':
        files.append({'path':set_audio(src,plan,f'{od}/{slug}-reel.mp4',src),'kind':'video','use':'reel'})
    elif fmt=='ad_repost':
        import shutil;p=f'{od}/{slug}{ext}';shutil.copy(src,p);files.append({'path':p,'kind':'video' if ext=='.mp4' else 'image','use':'reel' if ext=='.mp4' else 'feed'})
    print(json.dumps({'files':files}))
if __name__=='__main__': main()
