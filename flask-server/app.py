"""Single-writer local course submission service. No internet deployment."""
import json
import os
import re
import secrets
import shutil
import tempfile
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from flask import Flask, abort, redirect, render_template, request, session, url_for
from plan_format import BOARD, OPERATORS, PLAN_LIMIT, parse_plan

PROJECT = Path(__file__).resolve().parents[1]
ID = re.compile(r"[0-9a-f]{32}")
MAP_NAME = "围墙折线 · 场地 1"
CATEGORIES = {"general":"通用部署","pacts":"盟约叠层","range":"范围站位"}
IMAGE_TYPES = {".png":"png",".jpg":"jpg",".jpeg":"jpg",".webp":"webp"}


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_upload(file, limit, extensions, label):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in extensions:
        raise ValueError(f"{label}的文件类型不允许。")
    content = file.stream.read(limit + 1)
    if not content or len(content) > limit:
        raise ValueError(f"{label}为空或超过 {limit // 1024} KiB。")
    return ext, content


def image_matches(ext, data):
    return (
        (ext == ".png" and data.startswith(b"\x89PNG\r\n\x1a\n") and len(data) >= 33 and data[12:16] == b"IHDR")
        or (ext in (".jpg",".jpeg") and data.startswith(b"\xff\xd8\xff") and data.endswith(b"\xff\xd9"))
        or (ext == ".webp" and len(data) > 20 and data[:4] == b"RIFF" and data[8:12] == b"WEBP")
    )


def create_app(config=None):
    app = Flask(__name__)
    app.config.from_mapping(
        SECRET_KEY=secrets.token_hex(32),
        MATERIALS_ROOT=os.environ.get("TACTICAL_MATERIALS",str(PROJECT/"shared-materials")),
        LIBRARY_URL=os.environ.get("TACTICAL_LIBRARY_URL","http://127.0.0.1:3000/library/#/materials"),
        MAX_CONTENT_LENGTH=13*1024*1024,
        MAX_FORM_PARTS=12,
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Strict",
        TRUSTED_HOSTS=["127.0.0.1","localhost"],
    )
    if config:
        app.config.update(config)
    root = Path(app.config["MATERIALS_ROOT"]).resolve()
    drafts, staging, records = (root/p for p in (".drafts",".staging","records"))
    for folder in (drafts, staging, records):
        folder.mkdir(parents=True,exist_ok=True)

    def csrf_value():
        if "csrf" not in session:
            session["csrf"] = secrets.token_hex(32)
        return session["csrf"]

    @app.before_request
    def form_protection():
        if request.method == "POST":
            supplied = request.form.get("csrf","")
            token = session.get("csrf")
            if not token or not secrets.compare_digest(supplied.encode(),token.encode()):
                abort(400,description="表单已失效。请回到投稿页重新打开。")
            origin = request.headers.get("Origin")
            if origin and urlsplit(origin).netloc != request.host:
                abort(400,description="不接受跨站提交。")

    @app.context_processor
    def common():
        return dict(csrf=csrf_value(),library=app.config["LIBRARY_URL"],categories=CATEGORIES, map_id=BOARD["id"],map_name=MAP_NAME,operators=OPERATORS.values())

    @app.after_request
    def protect(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
        return response

    @app.get("/")
    def root_page():
        return redirect(url_for("submit"))

    @app.get("/submit")
    def submit():
        return render_template("register.html", values={})

    @app.post("/materials/register")
    def register():
        if request.mimetype != "application/x-www-form-urlencoded":
            abort(415,description="第一步须提交普通表单。")
        data = request.form
        name,tactics = data.get("name","").strip(),data.get("tactics","").strip()
        map_id,cat = data.get("map"),data.get("category")
        core = list(dict.fromkeys(data.getlist("core")))
        if not (1 <= len(name) <= 48 and 1 <= len(tactics) <= 1200 and map_id == BOARD["id"]
                and cat in CATEGORIES and 1 <= len(core) <= 3 and all(k in OPERATORS for k in core)):
            return render_template("register.html",values=data,error="请填写 1–48 字方案名、1–1200 字说明，选择地图、分类和 1–3 名核心干员。"),400
        entry = dict(id=uuid.uuid4().hex, name=name,map=map_id,mapName=MAP_NAME,category=cat,tactics=tactics,coreIds=core)
        draft = drafts/(entry["id"]+".json")
        write_json(draft,dict(entry,csrf=session["csrf"]))
        return render_template("upload.html",draft=entry),201

    @app.post("/materials/upload")
    def upload():
        if request.mimetype != "multipart/form-data":
            abort(415,description="第二步须通过 multipart 文件表单上传。")
        ident = request.form.get("id","")
        if not ID.fullmatch(ident):
            abort(404)
        draft_path = drafts/(ident+".json")
        if not draft_path.is_file():
            abort(404,description="资料草稿不存在或已投稿。")
        draft = read_json(draft_path)
        if not secrets.compare_digest(draft.pop("csrf"),session["csrf"]):
            abort(404)
        try:
            f = request.files.get("plan")
            if not f:
                raise ValueError("必须选择从战术实验室导出的 JSON 方案。")
            _, raw = read_upload(f,PLAN_LIMIT,{".json"},"方案")
            plan = parse_plan(raw)
            if not all(k in plan["plan"] for k in draft["coreIds"]):
                raise ValueError("登记的核心干员必须在上传方案中实际部署。")
            payload = json.dumps(plan,ensure_ascii=False,indent=2).encode("utf-8")+b"\n"
            attachments = {"plan":("plans","strategy.json",payload)}
            image = request.files.get("image")
            if image:
                ext,data = read_upload(image,4*1024*1024,IMAGE_TYPES,"截图")
                if not image_matches(ext,data):
                    raise ValueError("截图内容与文件类型不符。")
                attachments["image"] = ("images","map."+IMAGE_TYPES[ext],data)
            report = request.files.get("report")
            if report:
                _,data = read_upload(report,8*1024*1024,{".pdf"},"PDF")
                if not data.startswith(b"%PDF-") or b"%%EOF" not in data[-4096:]:
                    raise ValueError("文件不是可识别的 PDF。")
                attachments["report"] = ("reports","analysis.pdf",data)
        except ValueError as exc:
            return render_template("upload.html",draft=draft,error=str(exc)),400
        temp = Path(tempfile.mkdtemp(prefix=ident+"-",dir=staging))
        try:
            files = {}
            for kind,(dir_name,file_name,content) in attachments.items():
                folder = temp/dir_name
                folder.mkdir()
                (folder/file_name).write_bytes(content)
                files[kind] = {"filename":file_name,"size":len(content)}
            write_json(temp/"metadata.json",dict(draft, count=len(plan["plan"]),files=files,
                                               submittedAt=datetime.now(timezone.utc).isoformat()))
            # A committed record is immutable; readers never see a partial upload.
            try:
                temp.rename(records/ident)
            except OSError:
                if (records/ident).is_dir():
                    return redirect(url_for("success",id=ident),303)
                raise
        finally:
            if temp.exists():
                shutil.rmtree(temp)
        draft_path.unlink(missing_ok=True)
        return redirect(url_for("success",id=ident),303)

    @app.get("/materials/success")
    def success():
        ident = request.args.get("id","")
        if not ID.fullmatch(ident):
            abort(404)
        p = records/ident/"metadata.json"
        if not p.is_file():
            abort(404)
        return render_template("success.html",material=read_json(p))

    @app.errorhandler(413)
    def too_large(_):
        return render_template("error.html",error="上传总量超出 13 MiB，请压缩截图或报告。"),413

    @app.errorhandler(400)
    @app.errorhandler(404)
    @app.errorhandler(415)
    def bad(exc):
        return render_template("error.html",error=exc.description),exc.code

    @app.errorhandler(500)
    def failure(_):
        return render_template("error.html",error="投稿暂时无法完成。请确认本地资料目录可写后重试。"),500

    return app


if __name__ == "__main__":
    create_app().run(host="127.0.0.1",port=int(os.environ.get("TACTICAL_FLASK_PORT","5000")),debug=False)
