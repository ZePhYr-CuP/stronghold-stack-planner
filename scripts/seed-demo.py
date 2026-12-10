"""Create one offline-ready demo through the same Flask form and upload handlers."""
import io
import json
import re
import sys
from pathlib import Path

PROJECT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(PROJECT/"flask-server"))
from app import create_app

def demo_pdf():
    stream=b"BT /F1 18 Tf 54 760 Td (Field 02 - deployment reference) Tj ET"
    nodes=[b"<< /Type /Catalog /Pages 2 0 R >>",b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
           b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
           b"<< /Length %d >>\nstream\n"%len(stream)+stream+b"\nendstream",
           b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    file=bytearray(b"%PDF-1.4\n"); offsets=[0]
    for i,body in enumerate(nodes,1):
        offsets.append(len(file))
        file.extend(b"%d 0 obj\n"%i+body+b"\nendobj\n")
    start=len(file)
    file.extend(b"xref\n0 6\n0000000000 65535 f \n")
    for off in offsets[1:]:
        file.extend(b"%010d 00000 n \n"%off)
    file.extend(b"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n"%start)
    return bytes(file)

def seed():
    app=create_app()
    records=Path(app.config["MATERIALS_ROOT"])/"records"
    name="围墙折线 · 八人演示样例"
    for item in records.glob("*/metadata.json"):
        if json.loads(item.read_text(encoding="utf-8")).get("name")==name:
            print("已存在演示资料",item.parent.name)
            return
    client=app.test_client()
    client.get("/submit")
    with client.session_transaction() as s:
        csrf=s["csrf"]
    post=client.post("/materials/register",data=dict(csrf=csrf,name=name,map="m02-field1",category="pacts",core=["key","archet"],tactics="演示稿：沿围墙布置术师，在地面保留近战位。下载 JSON 后回到布阵页导入，检查八人的朝向和精锐状态。"))
    assert post.status_code==201,post.get_data(as_text=True)
    ident=re.search(rb'name="id" value="([0-9a-f]{32})"',post.data).group(1).decode()
    plan=(PROJECT/"fixtures"/"围墙折线-八人演示.json").read_bytes()
    example=(PROJECT/"src"/"media"/"field.webp").read_bytes()
    result=client.post("/materials/upload",data=dict(csrf=csrf,id=ident,plan=(io.BytesIO(plan),"strategy.json"),
      image=(io.BytesIO(example),"field.webp"),report=(io.BytesIO(demo_pdf()),"report.pdf")))
    assert result.status_code==303,result.get_data(as_text=True)
    print("演示资料已准备",ident)
if __name__=="__main__":
    seed()
