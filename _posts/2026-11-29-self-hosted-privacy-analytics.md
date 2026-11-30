---
layout: post
title: Self-Hosted, Privacy-Respecting Analytics for a Static Blog
date: 2026-11-29 12:00:00-0800
description: Running cookieless Umami analytics on a home Linux box behind a Cloudflare Tunnel, with reading depth, active time, outbound clicks, daily backups, and uptime tracking.
tags:
categories: [engineering]
related_posts: false
thumbnail: assets/img/posts/2026-privacy-analytics/architecture.svg
published: false
---

I delayed adding analytics to this site to avoid premature optimization and third-party trackers. Now that I have shared ~10 posts and tools on Twitter, it is worth seeing what people read and use — without cookies or a cloud vendor in the middle. The [GitHub repo](https://github.com/andreyrisukhin/andreyrisukhin.github.io) is the live source of truth if the code changes later.

## Self-hosted Umami behind a locked-down tunnel

{% include figure.liquid path="assets/img/posts/2026-privacy-analytics/architecture.svg" class="img-fluid rounded z-depth-1" figure_class="figure-spaced" alt="Architecture diagram showing a reader's browser sending only /script.js, /api/send, and /api/heartbeat through a Cloudflare Tunnel at stats.risukh.in to Umami and PostgreSQL on a home Linux box, with /login and /dashboard returning 404 from the public internet and the author accessing the dashboard only over SSH." caption="Only the three collector paths cross the public tunnel; the admin UI is unreachable from the internet." %}

People should own their own data and services. I wanted free analytics without handing visitor traffic to Google Analytics or routing every page load through a SaaS cloud. Even [Umami](https://umami.is/)'s hosted free tier still loads JavaScript from `cloud.umami.is` and expires history after six months.

Self-hosting removes the third party: readers' browsers only talk to `stats.risukh.in`. On my home Linux box, two Docker containers (Umami and PostgreSQL) run bound strictly to localhost with `restart: unless-stopped`, so they recover automatically after a reboot or crash and nothing listens on the local network or a router port.

To expose the collector over HTTPS without opening port 443 or revealing my home IP, I moved DNS for `risukh.in` to Cloudflare and ran `cloudflared` as a persistent user `systemd` service. The tunnel only forwards `/script.js`, `/api/send`, and `/api/heartbeat` and returns `404` for everything else, so the admin dashboard and login page are unreachable from the public internet — I only open the UI locally over SSH. One DNS detail worth knowing upfront: Cloudflare's free Universal SSL wildcard covers one subdomain level (`*.risukh.in`), not two (`stats.andrey.risukh.in`). Using `stats.risukh.in` avoids needing a paid certificate.

## What gets measured (and what does not)

The Umami tracker is 9.3 KB, sets zero cookies, and stores no persistent visitor IDs. Alongside basic pageviews and navigation journeys, a small deferred script (`assets/js/umami-reading-depth.js`) records three signals:

- **Reading depth (posts):** fires `read-depth` once per 25%, 50%, 75%, and 100% scroll milestone.
- **Active reading time (posts):** fires `read-time` at 30s, 60s, 180s, and 300s, pausing whenever the browser tab is hidden.
- **Outbound clicks (site-wide):** logs the destination host and path (with query strings stripped) when a reader clicks an external link.

Both the Umami script (`data-do-not-track="true"`) and the engagement script check `navigator.doNotTrack === "1"`, so visitors who opt out in their browser send nothing at all.

## Keeping it running on home hardware

Because the tracker loads with `defer`, a home power or internet outage never affects `andrey.risukh.in` on GitHub Pages — I only miss analytics during the gap. Two `systemd` timers keep those blind spots visible and the database safe:

1. **Daily backups:** dumps and compresses PostgreSQL automatically, retaining 30 days of history.
2. **Uptime checks (every 5 minutes):** probes `/api/heartbeat` locally and over the public URL, logging status and latency to compute 24-hour, 7-day, and 30-day availability. Pairing that with an external HTTP monitor catches home internet or power outages that a local probe cannot see.
