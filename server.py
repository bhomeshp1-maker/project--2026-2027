"""
Navodaya Tuition Classes - Live Sync Local Server (Python 3)
Teacher: Shri Chander Prakash Sir
Zero external dependencies (uses Python stdlib only)
"""

import http.server
import json
import os
import re
import socketserver
from datetime import datetime, timezone

PORT = int(os.environ.get("PORT", 3000))
DIRECTORY = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(DIRECTORY, "data")
STORE_FILE = os.path.join(DATA_DIR, "store.json")
ALLOWED_KEYS = {"students", "homework", "submissions", "notices", "notes", "chat", "teachers", "adminPin"}


def ensure_data_dir():
    os.makedirs(DATA_DIR, exist_ok=True)


def read_store():
    ensure_data_dir()
    if not os.path.exists(STORE_FILE):
        return None
    try:
        with open(STORE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def write_store(store):
    ensure_data_dir()
    store["updatedAt"] = datetime.now(timezone.utc).isoformat()
    tmp_file = STORE_FILE + ".tmp"
    with open(tmp_file, "w", encoding="utf-8") as f:
        json.dump(store, f, ensure_ascii=False, indent=2)
    os.replace(tmp_file, STORE_FILE)
    return store


def normalize_phone(phone):
    digits = re.sub(r"\D", "", str(phone or ""))
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    return digits


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def _send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self):
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/health":
            self._send_json(200, {
                "ok": True,
                "mode": "server",
                "teacher": "Shri Chander Prakash",
                "hasStore": os.path.exists(STORE_FILE),
                "timestamp": datetime.now(timezone.utc).isoformat()
            })
            return
        if path == "/api/store":
            store = read_store()
            if store is None:
                self._send_json(200, {"ok": True, "isEmpty": True, "store": None})
            else:
                self._send_json(200, {"ok": True, "isEmpty": False, "store": store})
            return
        if path.startswith("/data/"):
            self.send_error(403, "Forbidden")
            return
        super().do_GET()

    def do_PUT(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/store":
            try:
                body = self._read_json_body()
                store = read_store() or {}
                for k in ALLOWED_KEYS:
                    if k in body:
                        store[k] = body[k]
                saved = write_store(store)
                self._send_json(200, {"ok": True, "updatedAt": saved["updatedAt"]})
            except Exception as e:
                self._send_json(400, {"ok": False, "error": str(e)})
            return
        self._send_json(404, {"ok": False, "error": "Not found"})

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/sync":
            try:
                body = self._read_json_body()
                key = body.get("key")
                if key not in ALLOWED_KEYS:
                    self._send_json(400, {"ok": False, "error": "Invalid sync key"})
                    return
                store = read_store() or {}
                store[key] = body.get("value")
                saved = write_store(store)
                self._send_json(200, {"ok": True, "key": key, "updatedAt": saved["updatedAt"]})
            except Exception as e:
                self._send_json(400, {"ok": False, "error": str(e)})
            return
        if path == "/api/students/login":
            try:
                body = self._read_json_body()
                name = str(body.get("name", "")).strip()
                phone = normalize_phone(body.get("phone"))
                batch = str(body.get("batch", "नवोदय प्रवेश परीक्षा 2026-27 (कक्षा 6 बैच)")).strip()
                if len(name) < 2 or len(phone) != 10:
                    self._send_json(400, {"ok": False, "error": "Valid name and 10-digit phone required."})
                    return
                store = read_store() or {
                    "students": [], "homework": [], "submissions": [],
                    "notices": [], "notes": [], "chat": [], "teachers": [], "adminPin": "1234"
                }
                students = store.setdefault("students", [])
                now_str = "आज, " + datetime.now().strftime("%I:%M %p")
                student = next((s for s in students if normalize_phone(s.get("phone")) == phone), None)
                if student:
                    student["name"] = name
                    student["batch"] = batch
                    student["lastActive"] = now_str
                    student["lastLoginAt"] = datetime.now(timezone.utc).isoformat()
                    student["loginCount"] = int(student.get("loginCount") or 1) + 1
                else:
                    houses = ["aravali", "nilgiri", "shivalik", "udaygiri"]
                    student = {
                        "id": f"NVT-{datetime.now().year}-{len(students) + 1:03d}",
                        "name": name,
                        "phone": phone,
                        "whatsapp": phone,
                        "batch": batch,
                        "classYear": "Class 8th" if "कक्षा 9" in batch else ("Class 10th" if "10वीं" in batch else "Class 5th"),
                        "targetJnv": "JNV (नवोदय विद्यालय)",
                        "house": houses[len(students) % len(houses)],
                        "joinedAt": datetime.now(timezone.utc).isoformat(),
                        "lastLoginAt": datetime.now(timezone.utc).isoformat(),
                        "lastActive": now_str,
                        "loginCount": 1,
                        "totalSubmitted": 0
                    }
                    students.insert(0, student)
                saved = write_store(store)
                self._send_json(200, {"ok": True, "student": student, "store": saved})
            except Exception as e:
                self._send_json(400, {"ok": False, "error": str(e)})
            return
        self._send_json(404, {"ok": False, "error": "Not found"})


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    print("=" * 64)
    print("  नवोदय ट्यूशन क्लासेज — मुख्य शिक्षक: श्री चंदर प्रकाश सर")
    print(f"  Live Sync Server running at: http://localhost:{PORT}")
    print(f"  Data File: {STORE_FILE}")
    print("=" * 64)
    with ReusableTCPServer(("0.0.0.0", PORT), Handler) as httpd:
        httpd.serve_forever()
