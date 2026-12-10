"""Run the two local services; use the project's Python virtual environment."""
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

root=Path(__file__).resolve().parents[1]
node=shutil.which("node")
if node is None:
    raise SystemExit("找不到 Node.js。请先安装 Node 22+。")
try:
    import flask
except ImportError:
    raise SystemExit("当前 Python 未安装 Flask。请用项目 .venv 运行。")
if not (root/"frontend/dist/index.html").is_file() or not (root/"dist/index.html").is_file():
    raise SystemExit("缺少前端产物。先运行 node build.mjs 和 npm --prefix frontend run build。")
with subprocess.Popen([node,str(root/"node-server/server.mjs")],cwd=root) as reader, \
     subprocess.Popen([sys.executable,str(root/"flask-server/app.py")],cwd=root) as writer:
    try:
        print("资料库：http://127.0.0.1:"+os.environ.get("TACTICAL_NODE_PORT","3000")+"/library/",flush=True)
        print("投稿室：http://127.0.0.1:"+os.environ.get("TACTICAL_FLASK_PORT","5000")+"/submit",flush=True)
        while reader.poll() is None and writer.poll() is None:
            time.sleep(.25)
        raise SystemExit(reader.returncode or writer.returncode or 1)
    except KeyboardInterrupt:
        pass
    finally:
        for child in (reader,writer):
            if child.poll() is None:
                child.terminate()
