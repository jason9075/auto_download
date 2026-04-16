import http.server
import socketserver
import json
import subprocess
import os
import threading

PORT = 5000
DOWNLOAD_DIR = os.path.expanduser("~/Downloads/AutoVideo")

# 確保影片儲存目錄存在
os.makedirs(DOWNLOAD_DIR, exist_ok=True)

def download_video(url, title):
    # 洗掉影片檔名中不合法的字元 (例如斜線、特殊符號等)
    safe_title = "".join([c for c in title if c.isalnum() or c in [' ', '-', '_']]).rstrip()
    if not safe_title:
        safe_title = "unknown_video"
    
    filepath = os.path.join(DOWNLOAD_DIR, f"{safe_title}.mp4")
    
    if os.path.exists(filepath):
        print(f"\n[!] 檔案已存在，為了避免重複下載已跳過: {filepath}")
        return

    print(f"\n[*] 準備下載，儲存至: {filepath}")
    
    # 使用 yt-dlp 進行下載，能有效限制請求頻率與速度
    cmd = [
        "yt-dlp",
        "--limit-rate", "3M",             # 最高下載速度限制 3MB/s
        "--sleep-requests", "1.5",        # 請求每個 ts 片段中間暫停 1.5 秒
        "--concurrent-fragments", "1",    # 限制同時下載的片段數為 1
        "--merge-output-format", "mp4",   # 合併成 mp4 (yt-dlp 會自動呼叫環境中的 ffmpeg)
        "--no-warnings",
        "-o", filepath,                   # 輸出到指定路徑
        url
    ]
    try:
        subprocess.run(cmd, check=True)
        print(f"\n[+] 下載與轉檔完成: {filepath}")
    except subprocess.CalledProcessError as e:
        print(f"\n[-] 轉換發生錯誤 ({filepath}):\n{e}")

class RequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == '/download':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                url = data.get('url')
                title = data.get('title', 'video')
                
                if not url:
                    self.send_response(400)
                    self.end_headers()
                    self.wfile.write(b'{"error": "Missing url"}')
                    return
                
                # 另開 Thread 執行，避免卡死伺服器造成 Extension 等不到回應
                threading.Thread(target=download_video, args=(url, title)).start()
                
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                # 解決擴充功能打 API 可能遇到的 CORS 問題
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(b'{"status": "Download started!"}')
                
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(f'{{"error": "{str(e)}" }}'.encode())
        else:
            self.send_response(404)
            self.end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

# 為了防止 OSError: [Errno 98] Address already in use
socketserver.TCPServer.allow_reuse_address = True

with socketserver.TCPServer(("", PORT), RequestHandler) as httpd:
    print(f"本地伺服器正在運行於 port {PORT}")
    print(f"下載的影片將被集中存放於: {DOWNLOAD_DIR}")
    print("等待瀏覽器傳送下載指令...")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n伺服器已關閉。")
