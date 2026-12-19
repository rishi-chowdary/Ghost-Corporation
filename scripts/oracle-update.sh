#!/usr/bin/env bash
set -euo pipefail

echo "=== Updating Ghost Corporation Bot ==="
git pull origin main
npm install
npm run build --workspace=@ghost-corp/bot
pm2 restart ghost-bot || pm2 start ecosystem.config.js
pm2 save
echo "=== Update complete! ==="

