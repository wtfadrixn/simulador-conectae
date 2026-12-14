"""Abre o simulador em um endereço local estável para preservar o histórico."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import webbrowser

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".webmanifest": "application/manifest+json", ".js": "text/javascript"}

    def end_headers(self):
        if self.path.split("?")[0].endswith(("sw.js", ".html", "/")):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()


handler = partial(Handler, directory=str(Path(__file__).parent))
with ThreadingHTTPServer(("127.0.0.1", 8765), handler) as server:
    url = "http://127.0.0.1:8765"
    print(f"Simulador aberto em {url}. Pressione Ctrl+C para fechar.", flush=True)
    threading.Thread(target=webbrowser.open, args=(url,), daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
