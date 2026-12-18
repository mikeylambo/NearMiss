#!/usr/bin/env bash
#
# Deploy the Near Miss room server onto the shared Oracle VM (the Jetpack Arena / Zero Reign box).
# Run as the `ubuntu` user (it holds the GitHub deploy key). Idempotent: re-running is how you deploy.
#
#   DUCKDNS_DOMAIN_ADD=nearmiss bash update-room-server.sh
#
# One-time, by hand, before the first run:
#   1. Register `nearmiss` at duckdns.org pointing at the box IP (same IP as jetpackarena).
#   2. Add `nearmiss` to DUCKDNS_DOMAIN in /etc/jetpack-duckdns.env so the DuckDNS timer keeps it current
#      (comma list, e.g. jetpackarena,zeroreign,nearmiss), then `sudo systemctl restart duckdns.service`.
# Nothing here touches the Jetpack Arena or Zero Reign services. The game client is served by Vercel, not this box.
set -euo pipefail

REPO_SSH="git@github.com:mikeylambo/NearMiss.git"
BRANCH="${BRANCH:-main}"
DIR=/opt/near-miss
SVC=nearmiss-server
SVC_USER=nearmiss
PORT=9320
FQDN="${NEARMISS_HOST:-nearmiss.duckdns.org}"
STAGE="$HOME/.nearmiss-build"

say() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
ok()  { printf '\033[1;32m    %s\033[0m\n' "$*"; }

say "cloning $BRANCH"
sudo rm -rf "$STAGE"
git clone --depth 1 --branch "$BRANCH" "$REPO_SSH" "$STAGE"
GIT_SHA="$(git -C "$STAGE" rev-parse --short HEAD)"
ok "got $GIT_SHA"

# The server needs only `ws`; the sim it imports is plain ES modules. No build step, so the 1 GB box is fine.
say "installing runtime dependencies"
( cd "$STAGE" && npm ci --omit=dev --no-audit --no-fund )
# Static assets and art are not needed on this box (Vercel serves the game); keep the tree small.
rm -rf "$STAGE"/{public,art,docs,browser-tests,.git}

say "service user"
id -u "$SVC_USER" >/dev/null 2>&1 || sudo useradd --system --home "$DIR" --shell /usr/sbin/nologin "$SVC_USER"

say "swapping into place"
sudo chown -R "$SVC_USER:$SVC_USER" "$STAGE"
sudo rm -rf "$DIR.new"; sudo mv "$STAGE" "$DIR.new"
if [ -e "$DIR" ]; then sudo rm -rf "$DIR.prev"; sudo mv "$DIR" "$DIR.prev"; fi
sudo mv "$DIR.new" "$DIR"
ok "previous copy kept at $DIR.prev (rollback: stop, swap back, start)"

say "installing the service"
sudo cp "$DIR/deploy/nearmiss-server.service" /etc/systemd/system/$SVC.service
sudo mkdir -p /etc/systemd/system/$SVC.service.d
printf '[Service]\nEnvironment=GIT_SHA=%s\n' "$GIT_SHA" | sudo tee /etc/systemd/system/$SVC.service.d/version.conf >/dev/null
sudo systemctl daemon-reload
sudo systemctl enable $SVC >/dev/null
sudo systemctl restart $SVC

# Caddy: a site file in /etc/caddy/sites/, imported by the main Caddyfile (same pattern as Zero Reign). WebSockets proxy natively.
say "Caddy site for $FQDN"
sudo mkdir -p /etc/caddy/sites
sudo tee /etc/caddy/sites/nearmiss.caddy >/dev/null <<CADDY
$FQDN {
	handle /ws {
		reverse_proxy 127.0.0.1:$PORT
	}
	handle /health* {
		reverse_proxy 127.0.0.1:$PORT
	}
	handle {
		redir ${CLIENT_URL:-https://near-miss-ten.vercel.app}{uri} 302
	}
}
CADDY
grep -q 'import /etc/caddy/sites/' /etc/caddy/Caddyfile || { echo "Caddyfile has no 'import /etc/caddy/sites/*' line; add it first"; exit 1; }
sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
sudo systemctl reload caddy

say "health"
sleep 2
curl -fsS "https://$FQDN/health" && echo || { echo "no answer yet: DNS or certificate may still be settling; check: journalctl -u $SVC -n 50"; exit 1; }
