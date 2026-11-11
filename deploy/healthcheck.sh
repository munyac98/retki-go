#!/bin/sh
set -eu

address=${HTTP_ADDR:-:3001}
exec wget -q -T 2 -O /dev/null "http://127.0.0.1:${address##*:}/api/health"
