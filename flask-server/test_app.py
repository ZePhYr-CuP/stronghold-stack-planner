import io
import re
import json
import tempfile
import unittest
from pathlib import Path
from app import create_app
from plan_format import BOARD

PLAN = {"format":"tactical-lab-plan","version":1,"name":"围墙 01","map":BOARD["id"],"plan":{"key":{"x":2,"y":1,"dir":0,"tier":1}}}
IMAGE = Path(__file__).resolve().parents[1]/"src"/"media"/"field.webp"

class SubmissionTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.client = create_app({"TESTING":True,"MATERIALS_ROOT":self.tmp.name}).test_client()
        page = self.client.get("/submit")
        self.assertEqual(page.status_code,200)
        self.assertIn(b"application/x-www-form-urlencoded",page.data)
        with self.client.session_transaction() as data:
            self.csrf = data["csrf"]

    def register(self, **kw):
        data = dict(csrf=self.csrf,name="测试方案",map=BOARD["id"],core="key",category="general",tactics="黑键朝东")
        data.update(kw)
        return self.client.post("/materials/register",data=data,content_type="application/x-www-form-urlencoded")

    def post(self, ident, raw=None, name="阵型.json", **kw):
        data = dict(id=ident,csrf=self.csrf,plan=(io.BytesIO(json.dumps(PLAN).encode() if raw is None else raw),name),**kw)
        return self.client.post("/materials/upload",data=data,content_type="multipart/form-data")

    def ident(self):
        r = self.register()
        self.assertEqual(r.status_code,201)
        self.assertIn(b"multipart/form-data",r.data)
        return re.search(rb'name="id" value="([0-9a-f]+)"',r.data).group(1).decode()

    def test_registration_rejects_invalid_form_and_missing_csrf(self):
        self.assertEqual(self.register(tactics="").status_code,400)
        self.assertEqual(self.register(csrf="").status_code,400)
        self.assertEqual(self.register(core="unknown").status_code,400)

    def test_publishes_plan_and_image_and_renders_receipt(self):
        ident=self.ident()
        self.assertFalse((self.root/"records"/ident).exists())
        r=self.post(ident,image=(io.BytesIO(IMAGE.read_bytes()),"场地图.webp"))
        self.assertEqual(r.status_code,303)
        self.assertEqual(self.client.get(r.location).status_code,200)
        folder=self.root/"records"/ident
        self.assertEqual(json.loads((folder/"plans/strategy.json").read_bytes()),PLAN)
        self.assertEqual((folder/"images/map.webp").read_bytes(),IMAGE.read_bytes())
        self.assertNotIn("csrf",json.loads((folder/"metadata.json").read_bytes()))

    def test_rejects_bad_json_suffix_size_and_fake_image(self):
        ident=self.ident()
        self.assertEqual(self.post(ident,raw=b"bad").status_code,400)
        self.assertEqual(self.post(ident,name="draft.txt").status_code,400)
        self.assertEqual(self.post(ident,raw=b" "*66000).status_code,400)
        self.assertEqual(self.post(ident,image=(io.BytesIO(b"not an image"),"map.png")).status_code,400)
        self.assertFalse((self.root/"records"/ident).exists())

    def test_rejects_illegal_placement_and_core_mismatch(self):
        ident=self.ident()
        for plan in ({"key":{"x":0,"y":0,"dir":0,"tier":0}},{"earth":{"x":2,"y":1,"dir":0,"tier":0}}):
            self.assertEqual(self.post(ident,raw=json.dumps(dict(PLAN,plan=plan)).encode()).status_code,400)

    def test_rejects_republishing_immutable_record(self):
        ident=self.ident()
        self.assertEqual(self.post(ident).status_code,303)
        self.assertEqual(self.post(ident).status_code,404)

    def test_expanded_roster_post_and_original_backup_exclusion(self):
        registered = self.register(core="char_4244_tocka")
        self.assertEqual(registered.status_code, 201)
        ident = re.search(rb'name="id" value="([0-9a-f]+)"', registered.data).group(1).decode()
        unit = dict(x=2,y=1,dir=0,tier=1)
        raw = json.dumps(dict(PLAN,plan={"char_4244_tocka":unit})).encode()
        self.assertEqual(self.post(ident,raw=raw).status_code, 303)
        ident = self.ident()
        duplicate = json.dumps(dict(PLAN,plan={"key":unit,"key-backup":dict(unit,x=3)})).encode()
        self.assertEqual(self.post(ident,raw=duplicate).status_code, 400)
