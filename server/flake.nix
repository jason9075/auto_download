{
  description = "Local server environment for M3U8 Auto Downloader";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs";
  };

  outputs = { self, nixpkgs }:
  let
    system = "x86_64-linux";
    pkgs = nixpkgs.legacyPackages.${system};
  in
  {
    devShells.${system}.default = pkgs.mkShell {
      buildInputs = [
        pkgs.python3
        pkgs.ffmpeg
        pkgs.yt-dlp
      ];
      
      shellHook = ''
        echo "======================================"
        echo " M3U8 Auto Downloader local env "
        echo "======================================"
        echo "準備就緒！請執行以下指令啟動伺服器："
        echo "python server.py"
        echo "======================================"
      '';
    };
  };
}
