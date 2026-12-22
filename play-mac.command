#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js first: https://nodejs.org"; read -r; exit 1; }
[ -d node_modules ] || npm install
(sleep 3; open http://localhost:3000/tv 2>/dev/null || xdg-open http://localhost:3000/tv) &
npm start
