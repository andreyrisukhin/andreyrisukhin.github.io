---
layout: post
title: Self-Hosted, Privacy-Respecting Analytics for a Static Blog
date: 2026-11-29 12:00:00-0800
description: Running cookieless Umami analytics on a home Linux box behind a Cloudflare Tunnel, with scroll-depth milestones, Do Not Track enforcement, daily backups, and uptime tracking.
tags:
categories: [engineering]
related_posts: false
published: false
---

I wanted to know two things about readers on this site: which posts people read to the end, and which pages they click next. I did not want to hand visitor traffic to Google Analytics, pop up a cookie banner, or pay a SaaS tracker to hold my data for six months.

So I self-hosted [Umami](https://umami.is/) on my home Linux machine (Piglab) behind a Cloudflare Tunnel. The entire tracker is 9.3 KB, sets zero cookies, respects `Do Not Track`, and keeps all data in a PostgreSQL database I control.

## Why self-host instead of Umami Cloud

Umami's hosted Hobby plan is free up to 100,000 events a month and includes User Journeys and custom events. The catch is the trust boundary: every page load still fetches JavaScript from `cloud.umami.is` and sends each visitor's HTTP request to a third-party server, and history expires after six months.

Self-hosting removes the third party. Readers' browsers only talk to `stats.risukh.in`. I keep unlimited history, direct SQL access to PostgreSQL, and zero monthly event caps. Because the tracker loads with `defer`, if my home server ever loses power, `andrey.risukh.in` on GitHub Pages stays online — I only miss analytics during the outage.

## The stack on a home Linux box

The server side is two Docker containers bound strictly to `127.0.0.1:3000`:

- `ghcr.io/umami-software/umami:postgresql-latest`
- `postgres:16-alpine`

Both containers run with `restart: unless-stopped`, so they come back automatically after a reboot or crash. Nothing listens on the local network or a router port.

To make `127.0.0.1:3000` reachable over HTTPS without opening port 443 on my router or exposing my home IP, I moved DNS for `risukh.in` to Cloudflare and ran `cloudflared` as a `systemd --user` service with `Linger=yes` enabled. One DNS detail worth knowing upfront: Cloudflare's free Universal SSL wildcard covers one subdomain level (`*.risukh.in`), not two (`stats.andrey.risukh.in`). Using `stats.risukh.in` avoids needing a paid certificate.

## Reading depth without cookies

Pageviews alone cannot tell a 10-second bounce from someone who read an entire essay. On post pages, a small script (`assets/js/umami-reading-depth.js`) measures scroll progress against the `<article>` bounds using passive `scroll` and `resize` listeners throttled with `requestAnimationFrame`.

When a reader crosses 25%, 50%, 75%, or 100% of a post, the script fires a single custom event:

```js
window.umami.track("read-depth", { depth, path });
```

Each milestone fires at most once per page load. Both the Umami script (`data-do-not-track="true"`) and the scroll-depth script check `navigator.doNotTrack === "1"`, so visitors who opt out in their browser send nothing at all.

## Backups and uptime SLA

Home hardware is less reliable than a cloud region, so the main operational risk is not knowing when analytics had a blind spot. Two `systemd --user` timers cover that:

1. **Daily backups (`03:15`):** runs `pg_dump` inside the Postgres container, gzips the dump with `0600` permissions, and prunes files older than 30 days.
2. **Uptime checks (every 5 minutes):** hits both `http://127.0.0.1:3000/api/heartbeat` and `https://stats.risukh.in/api/heartbeat`, appending status and latency to a JSONL log so I can pull 24-hour, 7-day, and 30-day availability in one command. Pairing that with an external HTTP monitor on `/api/heartbeat` catches home internet or power outages that a local probe cannot see.

Between GitHub Pages for static delivery and a two-container collector on a home machine, the blog stays fast, readers keep their privacy, and every metric stays in a database I own.
