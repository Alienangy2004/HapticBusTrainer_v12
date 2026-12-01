"""Servidor local de DIAGNOS para el modo VR (solo usa la biblioteca estándar de Python).

Qué hace:
  - Sirve la app (esta carpeta) por HTTP en el puerto 8000 (para la computadora: http://localhost:8000)
    y por HTTPS en el puerto 8443 (para el celular del visor: https://IP-DE-LA-PC:8443/vr.html).
    El celular necesita HTTPS para poder leer el giroscopio; el certificado es autofirmado, así
    que el navegador del celular mostrará un aviso: "Configuración avanzada" -> "Continuar".
  - Comparte el estado entre la computadora (manos frente a la cámara) y el celular (visor):
      POST /vr/pc      la computadora manda giro, desarmado y eventos (pellizco = confirmar)
      POST /vr/visor   el celular manda en qué sección está y qué parte eligió
      GET  /vr/estado?desde=N   cualquiera de los dos lee el estado y los eventos nuevos
      GET  /vr/info    direcciones IP de esta computadora (para mostrar la liga del visor)

Uso:  python servidor_vr.py        (deja la ventana abierta mientras usas el visor)
La computadora y el celular deben estar en la misma red Wi-Fi.
"""
import http.server, json, os, socket, ssl, sys, threading, time
from urllib.parse import urlparse, parse_qs

CARPETA = os.path.dirname(os.path.abspath(__file__))
PUERTO_HTTP, PUERTO_HTTPS = 8000, 8443
cerrojo = threading.Lock()
estado = {"pc": {}, "visor": {}, "t_pc": 0, "t_visor": 0}
eventos = []          # [{"n": 1, "de": "pc", ...}]
contador = [0]

def ips_locales():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(("8.8.8.8", 80)); ips.add(s.getsockname()[0]); s.close()
    except Exception: pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET): ips.add(info[4][0])
    except Exception: pass
    return sorted(ip for ip in ips if not ip.startswith("127."))

class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=CARPETA, **k)
    def log_message(self, fmt, *args):
        if "/vr/" not in (self.path or ""): super().log_message(fmt, *args)
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()
    def _json(self, obj, codigo=200):
        datos = json.dumps(obj).encode()
        self.send_response(codigo); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(datos)))
        self.end_headers(); self.wfile.write(datos)
    def do_OPTIONS(self):
        self.send_response(204); self.end_headers()
    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/vr/estado":
            desde = int(parse_qs(u.query).get("desde", ["0"])[0] or 0)
            with cerrojo:
                ahora = time.time()
                return self._json({"pc": estado["pc"], "visor": estado["visor"], "eventos": [e for e in eventos if e["n"] > desde],
                                   "n": contador[0], "pc_activo": ahora - estado["t_pc"] < 3, "visor_activo": ahora - estado["t_visor"] < 3})
        if u.path == "/vr/info":
            return self._json({"ips": ips_locales(), "http": PUERTO_HTTP, "https": PUERTO_HTTPS})
        return super().do_GET()
    def do_POST(self):
        u = urlparse(self.path)
        if u.path not in ("/vr/pc", "/vr/visor"): return self._json({"error": "ruta"}, 404)
        largo = int(self.headers.get("Content-Length", 0) or 0)
        try: datos = json.loads(self.rfile.read(largo) or b"{}")
        except Exception: return self._json({"error": "json"}, 400)
        quien = "pc" if u.path == "/vr/pc" else "visor"
        with cerrojo:
            for ev in datos.pop("eventos", []) or []:
                contador[0] += 1; ev = dict(ev); ev["n"] = contador[0]; ev["de"] = quien; eventos.append(ev)
            del eventos[:-200]
            estado[quien].update(datos); estado["t_" + quien] = time.time()
            return self._json({"ok": True, "n": contador[0]})

class Servidor(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

def main():
    http_srv = Servidor(("0.0.0.0", PUERTO_HTTP), Manejador)
    threading.Thread(target=http_srv.serve_forever, daemon=True).start()
    https_ok = False
    try:
        https_srv = Servidor(("0.0.0.0", PUERTO_HTTPS), Manejador)
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(os.path.join(CARPETA, "vr_cert", "certificado.pem"), os.path.join(CARPETA, "vr_cert", "llave.pem"))
        https_srv.socket = ctx.wrap_socket(https_srv.socket, server_side=True)
        threading.Thread(target=https_srv.serve_forever, daemon=True).start()
        https_ok = True
    except Exception as e:
        print("No se pudo iniciar HTTPS:", e)
    print("\n  DIAGNOS listo")
    print("  En esta computadora abre:   http://localhost:%d" % PUERTO_HTTP)
    for ip in ips_locales():
        if https_ok: print("  En el celular del visor:    https://%s:%d/vr.html" % (ip, PUERTO_HTTPS))
    print("  (misma red Wi-Fi; si el celular muestra un aviso de seguridad: Configuración avanzada -> Continuar)")
    print("  Ctrl+C para cerrar.\n")
    try:
        while True: time.sleep(3600)
    except KeyboardInterrupt:
        print("Cerrando.")

if __name__ == "__main__":
    main()
