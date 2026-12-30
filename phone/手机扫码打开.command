#!/bin/sh
""":"
# Terminal may not have the same PATH as the user's working shell.
for py in "$HOME/.local/bin/python3" /opt/homebrew/bin/python3 /usr/local/bin/python3 /usr/bin/python3; do
    if [ -x "$py" ]; then exec "$py" -I -X utf8 -u "$0"; fi
done
echo "找不到 Python 3。请直接用电脑浏览器打开同目录的 HTML。"
exit 1
":"""
"""临时提供同目录的单个离线游戏。仅监听活跃的物理局域网接口。"""
import base64
import ipaddress
import math
import re
import secrets
import select
import socketserver
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler
from pathlib import Path

FILE = "砀山环城河漫游.html"
PRIVATE = [ipaddress.IPv4Network(cidr) for cidr in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")]
MINUTES = 30

def run(*cmd):
    return subprocess.check_output(cmd, timeout=10, stderr=subprocess.DEVNULL, text=True).strip()

def lan_address():
    ports = run("/usr/sbin/networksetup", "-listallhardwareports")
    options = []
    for group in re.split(r"\n\s*\n", ports):
        lines = group.splitlines()
        if len(lines) < 2:
            continue
        dev = re.fullmatch(r"[^:：]+[:：]\s*(en[0-9]+)\s*", lines[1])
        wifi = re.search(r"wi[- ]?fi|airport|无线局域网", lines[0], re.I)
        if not dev or not (wifi or re.search(r"ethernet|以太网|\b(?:[0-9.]+g?be|lan)\b", lines[0], re.I)):
            continue
        try:
            config = run("/sbin/ifconfig", dev[1])
            if not re.search(r"\bstatus:\s*active\b", config):
                continue
            addr = run("/usr/sbin/ipconfig", "getifaddr", dev[1])
            ip = ipaddress.IPv4Address(addr)
            mask = re.search(r"\binet\s+" + re.escape(addr) + r"\s+netmask\s+(0x[0-9a-f]+)", config, re.I)
            if mask and any(ip in r for r in PRIVATE):
                netmask = ipaddress.IPv4Address(int(mask[1],16))
                network = ipaddress.IPv4Network(f"{ip}/{netmask}", strict=False)
                if 8 <= network.prefixlen <= 30:
                    options.append((0 if wifi else 1, addr, network))
        except (subprocess.SubprocessError, ValueError, OSError):
            continue
    if not options:
        raise ValueError("未发现已连接的私有 Wi-Fi 或以太网。请让 Mac 和手机连入同一局域网后再试。")
    _, addr, network = min(options)
    return addr, network

# Local macOS Core Image only. The resulting grayscale image includes one
# module of quiet zone. Add three more, then draw two rows per terminal line.
QRCODE = """
ObjC.import('CoreImage')
ObjC.import('CoreGraphics')
function run(args) {
  const filter=$.CIFilter.filterWithName('CIQRCodeGenerator')
  filter.setValueForKey($(args[0]).dataUsingEncoding($.NSUTF8StringEncoding),'inputMessage')
  filter.setValueForKey('M','inputCorrectionLevel')
  const image=filter.outputImage
  const w=Number(image.extent.size.width)
  const ctx=$.CIContext.contextWithOptions($({}))
  const data=$.NSMutableData.dataWithLength(w*w)
  ctx.renderToBitmapRowBytesBoundsFormatColorSpace(image, data.mutableBytes, w,
      image.extent, $.kCIFormatL8, $.CGColorSpaceCreateDeviceGray())
  return data.base64EncodedStringWithOptions(0).js
}
"""

def qr_lines(url):
    pixels = base64.b64decode(run("/usr/bin/osascript", "-l", "JavaScript", "-e", QRCODE, url), validate=True)
    size = math.isqrt(len(pixels))
    if size * size != len(pixels) or size < 21 or 0 not in pixels:
        raise ValueError("二维码生成失败")
    def bit(x,y):
        return int(0 <= x < size and 0 <= y < size and pixels[y*size+x] < 128)
    def row(y):
        return "".join(" ▀▄█"[bit(x,y)+2*bit(x,y+1)] for x in range(-3,size+3))
    return ["\033[30;107m"+row(y)+"\033[0m" for y in range(-3, size+3, 2)]

class LocalServer(socketserver.ThreadingTCPServer):
    daemon_threads = True
    def verify_request(self, request, client_address):
        request.settimeout(10)
        addr=ipaddress.IPv4Address(client_address[0])
        return addr in self.network and any(addr in r for r in PRIVATE)

    def handle_error(self, request, client_address):
        pass  # Phone disconnected. Do not log access URLs.

class Page(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_HEAD(self):
        self.do_GET()
    def do_GET(self):
        host=self.server
        if self.headers.get("Host") != host.authority or self.path != host.endpoint or self.requestline.split()[1] != host.endpoint:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(host.page)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(host.page)

def main():
    path = Path(__file__).resolve().with_name(FILE)
    if not path.is_file() or path.is_symlink():
        raise ValueError(f"请将启动器和“{FILE}”放在同一个文件夹。")
    page = path.read_bytes()
    addr, network = lan_address()
    with LocalServer((addr,0), Page) as server:
        server.network = network
        server.page = page
        server.authority = f"{addr}:{server.server_address[1]}"
        server.endpoint = "/" + secrets.token_urlsafe(16) + "?free=1"
        url = "http://" + server.authority + server.endpoint
        print("手机连接同一局域网后扫码，用浏览器打开。仅在可信网络使用。")
        print(url)
        try:
            lines = qr_lines(url)
        except (OSError, ValueError, subprocess.SubprocessError):
            lines = ["无法显示二维码，请将上方链接复制到手机浏览器。"]
        thread = threading.Thread(target=server.serve_forever, args=(.2,),daemon=True)
        thread.start()
        try:
            print("\n".join(lines))
            print(f"加载完成即可按回车或 Ctrl+C 关闭，{MINUTES} 分钟后自动停止。",end="",flush=True)
            ready,_,_ = select.select([sys.stdin], [], [], MINUTES*60)
            if ready:
                sys.stdin.readline()
        except KeyboardInterrupt:
            pass
        finally:
            server.shutdown()
            print("\n已关闭手机访问。")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        print("启动失败。", exc)
        if sys.stdin.isatty():
            input("按回车退出。")
        sys.exit(1)
