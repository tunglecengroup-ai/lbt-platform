# -*- coding: utf-8 -*-
"""Bấm "Gửi" cho 1 chiến dịch broadcast giống nút trong Admin (startBroadcast): đưa nhóm khách vào chuỗi + bật chiến dịch.
  python gui.py hv-nang-cap-chuyen-sau           # chạy thử: in số người
  python gui.py hv-nang-cap-chuyen-sau --apply
"""
import sys, datetime, os
sys.path.insert(0, os.path.dirname(__file__))
from nap import req, APPLY

key = sys.argv[1]
# --luc 2026-12-08T08:30 (giờ VN): hẹn email đầu tiên, mặc định gửi ngay
LUC = sys.argv[sys.argv.index("--luc") + 1] if "--luc" in sys.argv else None
flow = req("GET", f"automation_flows?select=id,segment&key=eq.{key}")[0]
seg = flow["segment"]
now = datetime.datetime.now(datetime.timezone.utc).isoformat()
live = lambda e: not e["expires_at"] or e["expires_at"] > now
ids = ",".join(seg["course_ids"])
enr = [e for e in req("GET", f"enrollments?select=user_id,course_id,expires_at&status=eq.active&course_id=in.({ids})") if live(e)]
ex = ",".join(seg.get("exclude_course_ids") or [])
owners = {e["user_id"] for e in req("GET", f"enrollments?select=user_id,expires_at&status=eq.active&course_id=in.({ex})") if live(e)} if ex else set()
courses = {c["id"]: c for c in req("GET", "courses?select=id,title,slug")}
users = sorted({e["user_id"] for e in enr} - owners)
prof = {}
for i in range(0, len(users), 100):
    for p in req("GET", f"profiles?select=id,email,full_name&id=in.({','.join(users[i:i+100])})"):
        prof[p["id"]] = p
start = datetime.datetime.fromisoformat(LUC).replace(tzinfo=datetime.timezone(datetime.timedelta(hours=7))).isoformat() if LUC else now
out = {}
for e in enr:
    p = prof.get(e["user_id"])
    if not p or not p.get("email"):
        continue
    em = p["email"].strip().lower()
    if em in out:
        continue
    c = courses[e["course_id"]]
    ctx = {"khoa_hoc": c["title"], "course_id": c["id"], "course_slug": c["slug"]}
    if p.get("full_name"):
        ctx["ten"] = p["full_name"]
    out[em] = {"flow_id": flow["id"], "user_id": p["id"], "email": em, "context": ctx, "dedupe_key": f"bc:{em}", "next_run_at": start}
print(key, "->", len(out), "người")
if APPLY and out:
    rows = list(out.values())
    added = req("POST", "automation_runs?on_conflict=flow_id,dedupe_key", rows, prefer="return=representation,resolution=ignore-duplicates") or []
    req("PATCH", f"automation_flows?id=eq.{flow['id']}", {"is_active": True, "last_broadcast_at": now, "last_broadcast_count": len(added)})
    print("đã đưa vào:", len(added), "| bật chiến dịch")
