#!/bin/sh
# Write the browser token at start. The value stays out of git and out of the image build.
set -eu

token=$(printf '%s' "${API_TOKEN:-}" | tr -d '\r\n')
escaped=$(printf '%s' "$token" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')
printf '{"token":"%s"}\n' "$escaped" > /usr/share/nginx/html/config.json

exec nginx -g 'daemon off;'
