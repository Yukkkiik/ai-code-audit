"""Server tiruan untuk profil P3: OSV.dev (:9101) dan LLM chat-completions (:9102).
Kontrol mode LLM: POST http://127.0.0.1:9102/_mode {"mode": "broken|http500|slow|badrefs|empty", "delay": 5}
Hitungan panggilan: GET http://127.0.0.1:9102/_calls  dan  GET http://127.0.0.1:9101/_calls
"""
import json, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

STATE = {"osv_calls": 0, "llm_calls": 0, "mode": "broken", "delay": 0}


class Base(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, code, body, ctype="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code); self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)
    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n) or b"{}") if n else {}


class Osv(Base):
    def do_POST(self):
        if self.path == "/v1/querybatch":
            STATE["osv_calls"] += 1
            q = self._body().get("queries", [])
            return self._send(200, {"results": [{} for _ in q]})
        self._send(404, {})
    def do_GET(self):
        if self.path == "/_calls": return self._send(200, {"calls": STATE["osv_calls"]})
        self._send(404, {"code": 5, "message": "Bug not found."})


class Llm(Base):
    def do_GET(self):
        if self.path == "/_calls": return self._send(200, {"calls": STATE["llm_calls"], "mode": STATE["mode"]})
        self._send(404, {})
    def do_POST(self):
        if self.path == "/_mode":
            b = self._body(); STATE["mode"] = b.get("mode", "broken"); STATE["delay"] = b.get("delay", 0)
            return self._send(200, {"mode": STATE["mode"]})
        if not self.path.endswith("/chat/completions"): return self._send(404, {})
        STATE["llm_calls"] += 1; self._body()
        m = STATE["mode"]
        if m == "slow": time.sleep(STATE["delay"])
        if m == "http500": return self._send(500, {"error": "boom"})
        content = {"broken": "ini bukan JSON {{{", "empty": ""}.get(m)
        if m == "badrefs":
            content = json.dumps({"overview": "x", "sast": {"summary": "x", "priorities": [{"title": "t", "reason": "r", "action": "a", "refs": [999999999]}]}, "sca": {"summary": "x", "priorities": []}, "next_steps": ["x"]})
        if content is None: content = "tidak ada"
        self._send(200, {"model": "stub-model", "choices": [{"message": {"role": "assistant", "content": content}, "finish_reason": "stop"}], "usage": {"prompt_tokens": 1, "completion_tokens": 1}})


def serve(port, h):
    ThreadingHTTPServer(("127.0.0.1", port), h).serve_forever()

if __name__ == "__main__":
    for p, h in ((9101, Osv), (9102, Llm)):
        threading.Thread(target=serve, args=(p, h), daemon=True).start()
    print("stub OSV :9101, stub LLM :9102", flush=True)
    while True: time.sleep(3600)
