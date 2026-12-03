import hashlib, hmac, json, os
from http.server import BaseHTTPRequestHandler, HTTPServer

handled = set(open("handled.log").read().split()) if os.path.exists("handled.log") else set()

class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/webhooks/bitnob":
            self.send_response(404); self.end_headers(); return
        raw = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        expected = hmac.new(os.environ["BITNOB_WEBHOOK_SECRET"].encode(), raw, hashlib.sha512).hexdigest()
        if not hmac.compare_digest(expected.encode(), (self.headers.get("x-bitnob-signature") or "").encode()):
            self.send_response(401); self.end_headers(); return
        event_id = json.loads(raw)["event_id"]
        if event_id not in handled:
            handled.add(event_id)
            with open("handled.log", "a") as f:
                f.write(event_id + "\n")
        self.send_response(200); self.end_headers()

    def log_message(self, *args):
        pass

HTTPServer(("127.0.0.1", int(os.environ["PORT"])), Handler).serve_forever()
