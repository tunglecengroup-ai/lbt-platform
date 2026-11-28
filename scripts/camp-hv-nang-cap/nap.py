# -*- coding: utf-8 -*-
"""Nạp nội dung noi_dung.py lên Supabase prod: 2 chiến dịch automation (TẮT) + 2 trang bán (NHÁP).
Chạy lại an toàn: ghi đè nội dung theo key/slug, không bao giờ bật chiến dịch hay xuất bản trang.
  python nap.py          # chạy thử, chỉ in ra
  python nap.py --apply  # ghi thật
"""
import json, random, string, sys, urllib.request, os
sys.path.insert(0, os.path.dirname(__file__))
from noi_dung import FLOWS, PAGES

ENV = os.path.join(os.path.dirname(__file__), "..", "..", ".env.netlify")
env = dict(l.strip().split("=", 1) for l in open(ENV, encoding="utf-8") if "=" in l and not l.startswith("#"))
URL = env["NEXT_PUBLIC_SUPABASE_URL"].strip('"') + "/rest/v1/"
KEY = env["SUPABASE_SERVICE_ROLE_KEY"].strip('"')
APPLY = "--apply" in sys.argv


def req(method, path, body=None, prefer="return=representation"):
    r = urllib.request.Request(URL + path, method=method, data=None if body is None else json.dumps(body).encode(),
                               headers={"apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json", "Prefer": prefer})
    with urllib.request.urlopen(r) as res:
        t = res.read().decode()
        return json.loads(t) if t else None


rid = lambda: "".join(random.choices(string.ascii_lowercase + string.digits, k=8))

def main():
    for f in FLOWS:
        print(f"== Chiến dịch {f['key']}: {len(f['steps'])} email")
        if not APPLY:
            continue
        row = {"name": f["name"], "description": f["description"], "kind": "broadcast", "trigger": "manual",
               "goal": "paid_any", "segment": f["segment"], "course_ids": []}
        ex = req("GET", f"automation_flows?select=id,is_active&key=eq.{f['key']}")
        if ex:
            fid = ex[0]["id"]
            req("PATCH", f"automation_flows?id=eq.{fid}", row)
            req("DELETE", f"automation_steps?flow_id=eq.{fid}", prefer="return=minimal")
        else:
            fid = req("POST", "automation_flows", {**row, "key": f["key"], "is_active": False})[0]["id"]
        req("POST", "automation_steps", [
            {"flow_id": fid, "position": i + 1, "delay_minutes": s["delay"], "channel": "email",
             "subject": s["subject"], "body": s["body"], "transactional": False, "is_active": True}
            for i, s in enumerate(f["steps"])], prefer="return=minimal")
        print("   id", fid)

    for p in PAGES:
        print(f"== Trang /l/{p['slug']}: {len(p['sections'])} khối")
        if not APPLY:
            continue
        row = {k: v for k, v in p.items() if k != "sections"}
        row["sections"] = [{"id": rid(), "type": s["type"], "data": s["data"]} for s in p["sections"]]
        ex = req("GET", f"landing_pages?select=id,is_published&slug=eq.{p['slug']}")
        if ex:
            if ex[0]["is_published"]:
                print("   ĐÃ XUẤT BẢN — bỏ qua, sửa trong Admin"); continue
            req("PATCH", f"landing_pages?id=eq.{ex[0]['id']}", row); print("   cập nhật", ex[0]["id"])
        else:
            print("   tạo", req("POST", "landing_pages", {**row, "is_published": False})[0]["id"])


if __name__ == "__main__":
    main()
