#!/bin/sh
# Menyalin gim dari SSD ke disk internal dan (me)nyalakan layanan otomatisnya.
# Jalankan lagi setiap kali server.py atau isi folder web berubah.
set -e
ASAL="$(cd "$(dirname "$0")" && pwd)"
D="$HOME/Library/Application Support/Minipoli"
L=cloud.bizkoo.minipoli
P="$HOME/Library/LaunchAgents/$L.plist"
mkdir -p "$D/web" "$D/sesi" "$HOME/Library/LaunchAgents"
chmod 700 "$D/sesi"
rsync -rt --delete --exclude '._*' --exclude .DS_Store "$ASAL/web/" "$D/web/"
UBAH=ya; cmp -s "$ASAL/server.py" "$D/server.py" && UBAH=
cp "$ASAL/server.py" "$D/server.py"
cat > "$P.baru" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$L</string>
  <key>ProgramArguments</key>
  <array><string>/usr/bin/python3</string><string>$D/server.py</string><string>8123</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>ProcessType</key><string>Interactive</string>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/Minipoli.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/Minipoli.log</string>
</dict>
</plist>
PL
plutil -lint -s "$P.baru"
cmp -s "$P.baru" "$P" || UBAH=ya
mv "$P.baru" "$P"
if ! launchctl print "gui/$(id -u)/$L" >/dev/null 2>&1; then
  launchctl bootstrap "gui/$(id -u)" "$P"
elif [ -n "$UBAH" ]; then
  launchctl bootout "gui/$(id -u)/$L"; sleep 2; launchctl bootstrap "gui/$(id -u)" "$P"
fi
for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  curl -s -m 2 -o /dev/null http://localhost:8123/ && { echo "Minipoli menyala: http://localhost:8123"; exit 0; }
  sleep 1
done
echo "Belum menyala. Lihat catatannya: $HOME/Library/Logs/Minipoli.log"; exit 1
