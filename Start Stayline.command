#!/bin/bash
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo 'This local demo needs Node.js 22 or newer. You can also use the hosted private demo.'
  read -r -p 'Press Return to close.'
  exit 1
fi
node serve.mjs --open
