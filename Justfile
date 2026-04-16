default:
    @just --list

# 啟動本地的 M3U8 下載伺服器 (包含 Nix 環境與 Python 腳本)
server:
    cd server && nix develop --command python server.py

# 打包 Firefox 擴充功能 (選用)
build-ext:
    cd firefox_extension && zip -r ../firefox_extension.zip .
