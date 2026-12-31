# A local stand-in for NVIDIA's OpenAI-compatible API, so lesson samples can be tested without a key or network.
# It returns scripted replies. It does NOT prove what a real model says.
#
# run(code, replies) runs a lesson sample against it and returns the printed text. `replies` is a list of
#   {"match": "text in the LAST message (optional)", "content": "...", "tool_calls": [{"name": "...", "arguments": {...}}],
#    "repeat": true (optional: may be used again)}
# Each chat call takes the first unused reply that matches. Embeddings are word-count vectors: texts that share
# words are close.
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

URL = "https://integrate.api.nvidia.com/v1"
RERANK_URL = "https://ai.api.nvidia.com/v1"


def embed(text):
    v = [0.0] * 256
    for word in re.findall(r"[a-z0-9]+", text.lower()):
        v[int(hashlib.md5(word.rstrip("s").encode()).hexdigest(), 16) % 256] += 1
    n = sum(x * x for x in v) ** 0.5 or 1
    return [x / n for x in v]


def serve(replies):
    used, lock, errors = set(), threading.Lock(), []

    def pick(messages):
        last = messages[-1].get("content") or ""
        last = last if isinstance(last, str) else json.dumps(last)
        with lock:
            for i, r in enumerate(replies):
                if i not in used and r.get("match", "") in last:
                    if not r.get("repeat"):
                        used.add(i)
                    return r
        errors.append(f"no scripted reply for: {last[:200]}")
        return {"content": "NO SCRIPTED REPLY"}

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def send(self, data, kind="application/json"):
            self.send_response(200)
            self.send_header("content-type", kind)
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers["content-length"])))
            if self.path.endswith("/reranking"):
                q = embed(body["query"]["text"])
                scored = [{"index": i, "logit": sum(a * b for a, b in zip(q, embed(p["text"])))}
                          for i, p in enumerate(body["passages"])]
                return self.send(json.dumps({"rankings": sorted(scored, key=lambda r: -r["logit"])}).encode())
            if self.path.endswith("/embeddings"):
                texts = body["input"] if isinstance(body["input"], list) else [body["input"]]
                data = [{"object": "embedding", "index": i, "embedding": embed(t)} for i, t in enumerate(texts)]
                return self.send(json.dumps({"object": "list", "data": data, "model": body["model"],
                                             "usage": {"prompt_tokens": 1, "total_tokens": 1}}).encode())
            r = pick(body["messages"])
            calls = [{"index": i, "id": f"call_{len(body['messages'])}_{i}", "type": "function",
                      "function": {"name": c["name"], "arguments": json.dumps(c.get("arguments", {}))}}
                     for i, c in enumerate(r.get("tool_calls", []))]
            base = {"id": "x", "created": 0, "model": body["model"]}
            usage = {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15}
            finish = "tool_calls" if calls else "stop"
            if not body.get("stream"):
                msg = {"role": "assistant", "content": r.get("content")}
                if calls:
                    msg["tool_calls"] = [{k: v for k, v in c.items() if k != "index"} for c in calls]
                return self.send(json.dumps({**base, "object": "chat.completion", "usage": usage, "choices": [
                    {"index": 0, "message": msg, "finish_reason": finish}]}).encode())
            deltas = [{"role": "assistant", "content": ""}]
            deltas += [{"content": p} for p in re.findall(r"\S+\s*", r.get("content") or "")]
            for c in calls:
                args = c["function"]["arguments"]
                deltas.append({"tool_calls": [{**c, "function": {"name": c["function"]["name"], "arguments": ""}}]})
                deltas += [{"tool_calls": [{"index": c["index"], "function": {"arguments": args[i:i + 4]}}]}
                           for i in range(0, len(args), 4)]
            chunks = [{"index": 0, "delta": d, "finish_reason": None} for d in deltas]
            chunks.append({"index": 0, "delta": {}, "finish_reason": finish})
            out = "".join(f"data: {json.dumps({**base, 'object': 'chat.completion.chunk', 'choices': [c]})}\n\n"
                          for c in chunks) + "data: [DONE]\n\n"
            self.send(out.encode(), "text/event-stream")

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, errors


def run(code, replies=(), timeout=60):
    server, errors = serve(list(replies))
    try:
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "sample.py")
            with open(path, "w", encoding="utf8") as f:
                local = f"http://127.0.0.1:{server.server_port}/v1"
                f.write(code.replace(URL, local).replace(RERANK_URL, local))
            env = {"PATH": os.environ.get("PATH", ""), "NVIDIA_API_KEY": "test", "NO_PROXY": "127.0.0.1"}
            r = subprocess.run([sys.executable, "-I", path], cwd=d, capture_output=True, text=True,
                               timeout=timeout, env=env)
    finally:
        server.shutdown()
        server.server_close()
    if r.returncode or errors:
        raise AssertionError("\n".join(errors) + r.stderr)
    return r.stdout.rstrip("\n")
