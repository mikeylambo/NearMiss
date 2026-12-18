# Near Miss room server hosting

The game client is static and lives on Vercel (`near-miss-ten.vercel.app`). The room server (`server/index.mjs`, plain WebSocket, no UDP) runs
as a second service on the shared Oracle VM that already hosts Jetpack Arena and Zero Reign, behind the same Caddy.

| | |
|---|---|
| Host | `nearmiss.duckdns.org` (same VM as `jetpackarena`) |
| Service | `nearmiss-server.service`, user `nearmiss`, `/opt/near-miss`, port 9320 on loopback |
| Caddy | `/etc/caddy/sites/nearmiss.caddy`: `/ws` and `/health` to the server, everything else 302 to Vercel |
| Origin check | `ALLOWED_ORIGIN` in the unit (comma list) must include the client origin |

## First time (about 10 minutes)
1. duckdns.org: create `nearmiss`, point it at the VM's IP. Add `nearmiss` to `DUCKDNS_DOMAIN` in `/etc/jetpack-duckdns.env`, then `sudo systemctl restart duckdns.service`.
2. Copy `scripts/update-room-server.sh` to the VM (or clone the repo there) and run it as `ubuntu`. No firewall changes: it is TCP 443 only, already open.
3. Merge to `main` and let Vercel build. `.env.production` bakes in `VITE_ROOM_URL=wss://nearmiss.duckdns.org/ws`; local dev, LAN and `npm start` keep using the page's own `/ws`.
4. `curl https://nearmiss.duckdns.org/health` returns `{"ok":true,"game":"near-miss",...,"commit":"<sha>"}`.

## Deploying updates
Run the script again (`BRANCH=<branch>` to deploy a non-main branch). Do not deploy while testers are playing: rooms drop on restart.
Rollback: `sudo systemctl stop nearmiss-server; sudo rm -rf /opt/near-miss; sudo mv /opt/near-miss.prev /opt/near-miss; sudo systemctl start nearmiss-server`.

## Preview and other client origins
Add them to `ALLOWED_ORIGIN` (comma separated) in the unit, `daemon-reload`, restart. Test another host without rebuilding: `?server=host.example.com`.

## Triage
`/health` answers and Online connects: fine. `/health` answers, Online fails: origin not allowed or wrong `VITE_ROOM_URL`. No answer: process down (`journalctl -u nearmiss-server -n 50`) or DNS.
Point UptimeRobot/Better Stack at `/health` every 5 minutes.
