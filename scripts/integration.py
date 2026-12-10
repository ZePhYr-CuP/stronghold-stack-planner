"""Actual HTTP round trip on ephemeral loopback ports and a temporary directory."""
import http.cookiejar
import json
import re
import subprocess
import sys
import tempfile
import threading
import urllib.parse
import urllib.request
import uuid
from pathlib import Path
from werkzeug.serving import make_server

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"flask-server"))
from app import create_app
from importlib import import_module
sys.path.insert(0,str(ROOT/"scripts"))
demo_pdf=import_module("seed-demo").demo_pdf

SOURCE=next((ROOT/"fixtures").glob("*.json"))
LOCAL_VALIDATE="""
const fs=require('node:fs'),share=require('./src/plan-share.js'),model=require('./src/model.js'),p=require('./src/presentation.js');
const board=require('./src/data/map.json'),ops=Object.fromEntries(require('./src/data/operators.json').map(o=>[o.id,o]));
const a=share.validate(JSON.parse(fs.readFileSync(process.argv[1],'utf8')),board,ops,model,p);
const b=share.validate(JSON.parse(fs.readFileSync(0,'utf8')),board,ops,model,p);
const assert=require('node:assert/strict');assert.deepEqual(a,b);
assert.deepEqual(model.calculate(ops,require('./src/data/pacts.json'),a.plan),model.calculate(ops,require('./src/data/pacts.json'),b.plan));
assert.equal(Object.keys(b.plan).length,8);
"""

def multipart(fields,files):
    sep=uuid.uuid4().hex
    chunks=[]
    for key,value in fields.items():
        chunks += [f'--{sep}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode()]
    for key,(name,kind,content) in files.items():
        chunks += [f'--{sep}\r\nContent-Disposition: form-data; name="{key}"; filename="{name}"\r\nContent-Type: {kind}\r\n\r\n'.encode(),content,b"\r\n"]
    return 'multipart/form-data; boundary='+sep,b"".join(chunks)+f"--{sep}--\r\n".encode()

with tempfile.TemporaryDirectory() as tmp:
    app=create_app({"MATERIALS_ROOT":tmp})
    server=make_server("127.0.0.1",0,app)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    flask=f"http://127.0.0.1:{server.server_port}"
    boot="import {createServer} from './node-server/server.mjs';const s=createServer({materialsRoot:process.argv[1]});s.listen(0,'127.0.0.1',()=>console.log(s.address().port));"
    node=subprocess.Popen(["node","--input-type=module","-e",boot,tmp],cwd=ROOT,stdout=subprocess.PIPE,text=True)
    try:
        origin="http://127.0.0.1:"+str(int(node.stdout.readline()))
        browser=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()),urllib.request.ProxyHandler({}))
        def request(url,data=None,ctype=None):
            h={"Content-Type":ctype} if ctype else {}
            return browser.open(urllib.request.Request(url,data=data,headers=h),timeout=8)
        page=request(flask+"/submit").read()
        csrf=re.search(rb'name="csrf" value="([a-f0-9]+)"',page).group(1).decode()
        meta=urllib.parse.urlencode(dict(csrf=csrf,name="集成验证",map="m02-field1",core=["key","archet"],category="pacts",tactics="八人回环测试"),doseq=True).encode()
        registration=request(flask+"/materials/register",meta,"application/x-www-form-urlencoded")
        assert registration.status==201
        material=re.search(rb'name="id" value="([a-f0-9]+)"',registration.read()).group(1).decode()
        ctype,data=multipart(dict(csrf=csrf,id=material),{
            "plan":("strategy.json","application/json",SOURCE.read_bytes()),
            "image":("map.webp","image/webp",(ROOT/"src/media/field.webp").read_bytes()),
            "report":("sample.pdf","application/pdf",demo_pdf()),
        })
        receipt=request(flask+"/materials/upload",data,ctype)
        assert "投稿成功" in receipt.read().decode()
        assert receipt.url.endswith("/materials/success?id="+material)
        listed=json.load(request(origin+"/api/materials"))["materials"][0]
        assert listed["id"]==material and listed["count"]==8 and set(listed["files"])=={"plan","image","report"}
        assert json.load(request(origin+"/api/tree"))["tree"]["children"][0]["id"]==material
        raw=request(origin+listed["files"]["plan"]["downloadUrl"]).read()
        assert request(origin+listed["files"]["report"]["previewUrl"]).headers["Content-Type"]=="application/pdf"
        assert request(origin+listed["files"]["image"]["previewUrl"]).headers["Content-Type"]=="image/webp"
        for path in ("/library/","/demo/"):
            assert request(origin+path).status==200
        subprocess.run(["node","-e",LOCAL_VALIDATE,str(SOURCE)],cwd=ROOT,input=raw,check=True)
        print("PASS: Flask urlencoded and multipart → receipt → Node list/tree → JSON download → 8 positions and original scoring match")
    finally:
        node.terminate()
        node.wait(timeout=5)
        server.shutdown()
