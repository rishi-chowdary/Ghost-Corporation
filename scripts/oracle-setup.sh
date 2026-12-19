#!/usr/bin/env bash
set -euo pipefail

echo "=== Ghost Corporation - Oracle Cloud (Ubuntu ARM64) Setup ==="

# 1. System packages (ffmpeg + build tools)
sudo apt-get update -y
sudo apt-get install -y curl git ffmpeg build-essential

# 2. Install Node.js 22 LTS if not installed
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

# 3. Install PM2 globally
if ! command -v pm2 >/dev/null 2>&1; then
  sudo npm install -g pm2
fi

echo "Node: $(node -v) | npm: $(npm -v) | ffmpeg: $(ffmpeg -version | head -n 1)"

# 4. Install dependencies & build bot
npm install
npm run build --workspace=@ghost-corp/bot

echo ""
echo "=== Setup complete! ==="
echo "Next steps:"
echo "  1. Create your .env file in this folder (copy from .env.example and fill in your keys)"
echo "  2. Start the bot with: pm2 start ecosystem.config.js"
echo "  3. Enable auto-start on reboot: pm2 save && pm2 startup"

