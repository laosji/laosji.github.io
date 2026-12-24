"""Private read-only dashboard. Requires Wrangler login on this computer."""
import datetime as dt
import json, os, re, subprocess, threading, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote
from html import unescape

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
HOST='127.0.0.1'
PORT=4186
lock=threading.Lock()
cache=None
stamp=0

def report():
    global cache,stamp
    with lock:
        if cache and time.monotonic()-stamp<60:
            return cache
        env=dict(os.environ)
        env['PATH']='/usr/local/bin:'+env['PATH']
        cmd=['wrangler','d1','execute','laosji-referral-clicks','--remote','--json','--command',(HERE/'report.sql').read_text()]
        data=json.loads(subprocess.check_output(cmd,cwd=ROOT/'workers/referral-clicks',env=env,timeout=45))
        rows=data[0]['results']
        titles={}
        for p in (ROOT/'content/post').glob('*/index.md'):
            front=p.read_text(errors='replace')[:1800]
            title=re.search(r'(?m)^title:\s*(.+)',front)
            slug=re.search(r'(?m)^slug:\s*(.+)',front)
            if title:
                key=slug[1].strip(' "\'') if slug else p.parent.name
                titles['/p/'+unquote(key)+'/']=title[1].strip(' "\'')
        names=dict(re.findall(r'<article [^>]*id="([^"]+)">.*?<strong>(.*?)</strong>',(ROOT/'layouts/page/referral.html').read_text(),re.S))
        for r in rows:
            if r['page'] in titles:r['title']=titles[r['page']]
            if r['offer'] in names:r['name']=unescape(names[r['offer']])
        now=dt.datetime.now(dt.timezone(dt.timedelta(hours=8)))
        cache=json.dumps(dict(rows=rows,now=now.strftime('%Y-%m-%d %H:%M:%S')),ensure_ascii=False).encode()
        stamp=time.monotonic()
        return cache

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host')!=f'{HOST}:{PORT}' or self.headers.get('Sec-Fetch-Site')=='cross-site':
            return self.send_error(403)
        if self.path=='/':
            body=(HERE/'index.html').read_bytes()
            mime='text/html'
        elif self.path=='/report' and self.headers.get('X-Dashboard')=='1':
            try:body=report()
            except Exception as e:
                print(type(e).__name__,flush=True)
                return self.send_error(503)
            mime='application/json'
        else:return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)
if __name__=='__main__':
    print(f'http://{HOST}:{PORT}/',flush=True)
    ThreadingHTTPServer((HOST,PORT),Handler).serve_forever()
