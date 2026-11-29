#!/usr/bin/env bash
# Gate check (hax.baby gates 1-2). Usage: npm run gate -- https://your-host
set -u
HOST="${1:?usage: gate.sh https://host}"
fail=0
check() { # path expected
  code=$(curl -s -o /dev/null -w '%{http_code}' "$HOST$1")
  if [ "$code" = "$2" ]; then echo "PASS $code $1"; else echo "FAIL $code $1 (want $2)"; fail=1; fi
}
check /                        200
check /assets/site.css         200
check /logbook                 200
check /ghost                   404
check /deep/lost/page          404
check /logbok/                 404
check /blog/2024/helo          404
check /api/nope                404
check "/x?token=abc"           404
exit $fail
