#!/usr/bin/env python3
"""
Zero-dependency static server + local SSE/REST room-sync relay for NamBattle.
Allows two browsers on the same machine or same Wi-Fi LAN to sync rooms in real time
even without internet access, while static builds continue working via PeerJS online.
"""

import argparse
import json
import mimetypes
import os
import queue
import re
import socket
import sys
import threading
import time
import urllib.parse
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOM_TTL_SECONDS = 4 * 60 * 60


class RoomHub:
    """Thread-safe in-memory message relay for 2-player rooms."""

    def __init__(self):
        self._lock = threading.Lock()
        self._rooms = {}

    def _cleanup_locked(self):
        now = time.time()
        expired = [
            rid for rid, room in self._rooms.items()
            if now - room["updated_at"] > ROOM_TTL_SECONDS
        ]
        for rid in expired:
            del self._rooms[rid]

    def _get_or_create_locked(self, room_id):
        self._cleanup_locked()
        rid = room_id.upper()
        if rid not in self._rooms:
            self._rooms[rid] = {
                "created_at": time.time(),
                "updated_at": time.time(),
                "seq": 0,
                "messages": [],
                "subscribers": {"host": [], "guest": []},
            }
        return self._rooms[rid]

    def create_room(self, room_id):
        with self._lock:
            rid = room_id.upper()
            # Keep existing subscribers if host refreshes/re-registers, or create fresh
            room = self._get_or_create_locked(rid)
            room["updated_at"] = time.time()
            return {"ok": True, "roomId": rid}

    def publish(self, room_id, sender_role, sender_id, payload):
        with self._lock:
            room = self._get_or_create_locked(room_id)
            room["updated_at"] = time.time()
            room["seq"] += 1
            envelope = {
                "seq": room["seq"],
                "senderRole": sender_role,
                "senderId": sender_id,
                "payload": payload,
                "ts": int(time.time() * 1000),
            }
            room["messages"].append(envelope)
            # Keep bounded history for late pollers
            if len(room["messages"]) > 200:
                room["messages"] = room["messages"][-200:]

            target_roles = ["guest"] if sender_role == "host" else ["host"]
            for target_role in target_roles:
                alive_queues = []
                for q in room["subscribers"][target_role]:
                    try:
                        q.put_nowait(envelope)
                        alive_queues.append(q)
                    except queue.Full:
                        pass
                room["subscribers"][target_role] = alive_queues

            return {"ok": True, "seq": envelope["seq"]}

    def subscribe(self, room_id, role):
        q = queue.Queue(maxsize=128)
        with self._lock:
            room = self._get_or_create_locked(room_id)
            room["updated_at"] = time.time()
            if role not in ("host", "guest"):
                role = "guest"
            room["subscribers"][role].append(q)
        return q

    def unsubscribe(self, room_id, role, q):
        with self._lock:
            rid = room_id.upper()
            room = self._rooms.get(rid)
            if not room:
                return
            if role in room["subscribers"] and q in room["subscribers"][role]:
                room["subscribers"][role].remove(q)

    def poll(self, room_id, role, since_seq):
        with self._lock:
            rid = room_id.upper()
            room = self._rooms.get(rid)
            if not room:
                return {"ok": True, "messages": [], "seq": since_seq}
            room["updated_at"] = time.time()
            msgs = [
                m for m in room["messages"]
                if m["seq"] > since_seq and m["senderRole"] != role
            ]
            return {"ok": True, "messages": msgs, "seq": room["seq"]}


HUB = RoomHub()


class VocabBattleHandler(SimpleHTTPRequestHandler):
    """Serves static frontend assets and local multiplayer relay endpoints."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def log_message(self, format, *args):
        # Suppress noisy polling/SSE logs; keep startup & errors clean
        if args and isinstance(args[0], str) and ("/api/rooms/" in args[0] and "poll" in args[0]):
            return
        super().log_message(format, *args)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()

    def _send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 2 * 1024 * 1024:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self._send_json(HTTPStatus.OK, {"ok": True, "service": "vocab-battle-relay"})
            return

        if path.startswith("/api/rooms/"):
            parts = [p for p in path.split("/") if p]
            # ['api', 'rooms', roomId, 'events' | 'poll']
            if len(parts) == 4 and parts[3] == "events":
                room_id = parts[2]
                qs = urllib.parse.parse_qs(parsed.query)
                role = (qs.get("role") or ["guest"])[0]
                self._handle_sse(room_id, role)
                return
            if len(parts) == 4 and parts[3] == "poll":
                room_id = parts[2]
                qs = urllib.parse.parse_qs(parsed.query)
                role = (qs.get("role") or ["guest"])[0]
                since = int((qs.get("since") or ["0"])[0] or "0")
                self._send_json(HTTPStatus.OK, HUB.poll(room_id, role, since))
                return

        # Media players request byte ranges for metadata and seeking.
        if re.fullmatch(r"/src/audio/[a-zA-Z0-9_-]+\.mp3", path):
            filename = self.translate_path(path)
            if os.path.isfile(filename):
                self._serve_music(filename)
                return

        # Serve static files; fall back to index.html only for root
        if path == "/":
            self.path = "/index.html"
        super().do_GET()

    def _serve_music(self, filename):
        with open(filename, "rb") as song:
            size = os.fstat(song.fileno()).st_size
            start, end = 0, size - 1
            match = re.fullmatch(r"bytes=(\d{0,18})-(\d{0,18})", self.headers.get("Range", ""))
            if match and any(match.groups()):
                left, right = match.groups()
                start = int(left) if left else max(0, size - int(right))
                if left and right:
                    end = min(end, int(right))
                if start > end:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.end_headers()
                    return
                self.send_response(HTTPStatus.PARTIAL_CONTENT)
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            else:
                self.send_response(HTTPStatus.OK)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Type", "audio/mpeg")
            self.send_header("Content-Length", str(end - start + 1))
            self.end_headers()
            song.seek(start)
            try:
                while song.tell() <= end:
                    chunk = song.read(min(65536, end - song.tell() + 1))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
            except ConnectionError:
                pass  # The listener changed tracks or sought elsewhere.

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/rooms":
            try:
                data = self._read_json()
                room_id = str(data.get("roomId", "")).strip()
                if not room_id:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Missing roomId"})
                    return
                self._send_json(HTTPStatus.OK, HUB.create_room(room_id))
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if path.startswith("/api/rooms/"):
            parts = [p for p in path.split("/") if p]
            if len(parts) == 4 and parts[3] == "message":
                room_id = parts[2]
                try:
                    data = self._read_json()
                    sender_role = data.get("senderRole", "guest")
                    sender_id = data.get("senderId", "")
                    payload = data.get("payload", {})
                    result = HUB.publish(room_id, sender_role, sender_id, payload)
                    self._send_json(HTTPStatus.OK, result)
                except Exception as exc:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
                return

        self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})

    def _handle_sse(self, room_id, role):
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Connection", "keep-alive")
        self.send_header("X-Accel-Buffering", "no")
        self.end_headers()

        q = HUB.subscribe(room_id, role)
        try:
            self.wfile.write(b": connected\n\n")
            self.wfile.flush()
            while True:
                try:
                    msg = q.get(timeout=15)
                    data_str = json.dumps(msg, ensure_ascii=False)
                    chunk = f"event: message\ndata: {data_str}\n\n".encode("utf-8")
                    self.wfile.write(chunk)
                    self.wfile.flush()
                except queue.Empty:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
            pass
        finally:
            HUB.unsubscribe(room_id, role, q)


def get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def main():
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("text/css", ".css")
    mimetypes.add_type("text/csv; charset=utf-8", ".csv")

    parser = argparse.ArgumentParser(description="NamBattle Server")
    parser.add_argument("--host", default="0.0.0.0", help="Bind host (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8765, help="Bind port (default: 8765)")
    args = parser.parse_args()

    server = ThreadingHTTPServer((args.host, args.port), VocabBattleHandler)
    lan_ip = get_lan_ip()
    print("=" * 56)
    print("  NamBattle Server is running!")
    print(f"  Local URL : http://localhost:{args.port}")
    print(f"  LAN URL   : http://{lan_ip}:{args.port}")
    print("  Press Ctrl+C to stop.")
    print("=" * 56)
    sys.stdout.flush()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        server.shutdown()


if __name__ == "__main__":
    main()
