#!/usr/bin/env python3
"""Serve Brezel (the site/ folder) on http://localhost:8791.

Speech recognition and notifications need localhost or https, not file://.
"""
import functools, http.server, os, sys

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site")
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
print(f"Brezel is running at http://localhost:{port}")
http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
