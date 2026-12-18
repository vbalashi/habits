import json
import os
import sqlite3
from datetime import date
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

db = Path(os.getenv("DATA_DIR", "data")) / "habits.sqlite"
db.parent.mkdir(exist_ok=True)
with sqlite3.connect(db) as con:
    con.execute("CREATE TABLE IF NOT EXISTS family (rev INTEGER, profiles TEXT)")
    con.execute("INSERT INTO family SELECT 0,'[]' WHERE NOT EXISTS (SELECT 1 FROM family)")


FONTS = ("Inter","Lora","Nunito","Manrope",
                "Prata","Brygada 1918","Playfair Display","Neucha","Yeseva One",
                "Poiret One","Great Vibes","Marck Script","Unbounded","Viaoda Libre")


def valid(profiles):
    if not isinstance(profiles, list) or not 1 <= len(profiles) <= 24:
        return False
    ids = set()
    for p in profiles:
        if not isinstance(p,dict) or any(type(p.get(k,False)) is not bool for k in ("notes","showWeeks")):
            return False
        if any(p.get(key,"Inter") not in FONTS for key in ("font","habitFont")):
            return False
        if set(p) - {"notes","showWeeks","font","habitFont"} != {"id","name","art","color","days","start","shape","rows"}:
            return False
        if not isinstance(p["id"], str) or not 1 <= len(p["id"]) <= 64 or p["id"] in ids:
            return False
        ids.add(p["id"])
        if not isinstance(p["name"],str) or not p["name"].strip() or len(p["name"]) > 24:
            return False
        if not all(type(p[k]) is int and 0 <= p[k] < n for k,n in
                   [("art",23),("color",6),("shape",3)]):
            return False
        if type(p["days"]) is not int or not 0 <= p["days"] <= 30:
            return False
        if p["start"] and date.fromisoformat(p["start"]).isoformat() != p["start"]:
            return False
        if not isinstance(p["start"],str) or not isinstance(p["rows"], list) or not 1 <= len(p["rows"]) <= 24:
            return False
        if not all(isinstance(s,str) and len(s)<=96 for s in p["rows"]):
            return False
    return True


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".webp": "image/webp", ".ttf": "font/ttf", ".woff2": "font/woff2"}

    def __init__(self,*args):
        super().__init__(*args,directory="public")

    def end_headers(self):
        self.send_header("Cache-Control","no-store" if self.path.startswith("/api") else "no-cache")
        self.send_header("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
        self.send_header("X-Content-Type-Options","nosniff")
        super().end_headers()

    def reply(self,code,**data):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/family":
            with sqlite3.connect(db) as conn:
                rev, profiles = conn.execute("SELECT rev,profiles FROM family").fetchone()
            return self.reply(200,rev=rev,profiles=json.loads(profiles))
        super().do_GET()

    def do_PUT(self):
        if self.path != "/api/family":
            return self.reply(404)
        if self.headers.get("Origin") not in (None,"https://"+self.headers["Host"],"http://"+self.headers["Host"]):
            return self.reply(403)
        try:
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 300000 or self.headers.get_content_type() != "application/json":
                return self.reply(400)
            payload = json.loads(self.rfile.read(size))
            profiles,rev = payload["profiles"],payload["rev"]
            if type(rev) is not int or not 0 <= rev < 2**62 or not valid(profiles):
                return self.reply(400)
        except (KeyError,ValueError,TypeError,RecursionError):
            return self.reply(400)
        with sqlite3.connect(db) as conn:
            changed = conn.execute("UPDATE family SET rev=rev+1,profiles=? WHERE rev=?",
                                   (json.dumps(profiles),rev)).rowcount
        self.reply(200 if changed else 409,rev=rev+1)


if __name__ == "__main__":
    ThreadingHTTPServer((os.getenv("BIND","0.0.0.0"),int(os.getenv("PORT",8080))),Handler).serve_forever()
