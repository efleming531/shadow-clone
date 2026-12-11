import os,urllib.request
os.makedirs('library/posted_thumbs',exist_ok=True)
for u in open('drive-import/posted_urls.txt').read().split():
    fn='library/posted_thumbs/'+u.rsplit('/',1)[1]
    try: open(fn,'wb').write(urllib.request.urlopen(u,timeout=60).read());print('ok',fn)
    except Exception as e: print('ERR',u,e)
