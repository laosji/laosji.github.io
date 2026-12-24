#!/bin/zsh
cd "$(dirname "$0")" || exit 1
url=http://127.0.0.1:4186/
if ! curl -fsS --max-time 2 "$url" | grep -q '老实谈记 · 运营中心'; then
  python3 server.py &
  pid=$!
  sleep 1
  kill -0 "$pid" || exit 1
fi
open "$url"
if [[ -n "$pid" ]]; then wait "$pid"; fi
