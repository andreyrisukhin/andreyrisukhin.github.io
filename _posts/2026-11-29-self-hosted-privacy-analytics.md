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

To improve, we must measure.

I like data, yet I've delayed measuring visitor behavior on this website. I tend to prematurely optimize and I want a privacy preserving website. Now that I have shared ~10 portions of this site on twitter, it's not premature. Let's measure how people engage with the tools and posts in a private way.

Here's an article about how I did it. The post might be out of date when the code changes, but that's always on github publicly anyway, check that for latest source of truth.

## Private and Free

People should own their own data, services, intelligence. I need a way to host my own analytics collection, without relying on obscure terms with Google Analytics or sharing visitor behavior with some cloud. I also don't want to pay for this.

I self-host [Umami](https://umami.is/) on my home Linux machine behind a Cloudflare Tunnel. The entire tracker is 9.3 KB, sets zero cookies, respects `Do Not Track`, and keeps all data in a local PostgreSQL database.

## What am I collecting

## Why is it private

## How

Umami has a hosted plan, but every page load would fetch JavaScript from `cloud.umami.is` and send each visitor's HTTP request to a third-party server. Self-hosting removes that third party: readers' browsers only talk to `stats.risukh.in`. Because the tracker loads with `defer`, if my home server ever loses power, `andrey.risukh.in` on GitHub Pages stays online — I only miss analytics during the outage.

## The stack on a home Linux box

The server side is two Docker containers (Umami and PostgreSQL) bound strictly to localhost with `restart: unless-stopped`, so they come back automatically after a reboot or crash. Nothing listens on the local network or a router port.

To make it reachable over HTTPS without opening port 443 on my router or exposing my home IP, I moved DNS for `risukh.in` to Cloudflare and ran `cloudflared` as a persistent user `systemd` service. The tunnel only forwards `/script.js`, `/api/send`, and `/api/heartbeat` and returns `404` for everything else, so the admin dashboard and login page are not exposed to the public internet at all — I only access the UI locally over SSH. One DNS detail worth knowing upfront: Cloudflare's free Universal SSL wildcard covers one subdomain level (`*.risukh.in`), not two (`stats.andrey.risukh.in`). Using `stats.risukh.in` avoids needing a paid certificate.

## Engagement without cookies

Pageviews alone cannot tell a 10-second bounce from someone who read an entire essay. A small deferred script (`assets/js/umami-reading-depth.js`) tracks three lightweight signals:

- **Reading depth (posts):** fires `read-depth` once per 25%, 50%, 75%, and 100% scroll milestone.
- **Active reading time (posts):** fires `read-time` at 30s, 60s, 180s, and 300s, pausing whenever the browser tab is hidden.
- **Outbound clicks (site-wide):** logs the destination host and path (with query strings stripped) when a reader clicks an external link.

Both the Umami script (`data-do-not-track="true"`) and the engagement script check `navigator.doNotTrack === "1"`, so visitors who opt out in their browser send nothing at all.

## Backups and uptime SLA

Home hardware is less reliable than a cloud region, so the main operational risk is not knowing when analytics had a blind spot. Two `systemd` timers cover that:

1. **Daily backups:** dumps and compresses PostgreSQL automatically, retaining 30 days of history.
2. **Uptime checks (every 5 minutes):** probes `/api/heartbeat` locally and over the public URL, logging status and latency so I can compute 24-hour, 7-day, and 30-day availability. Pairing that with an external HTTP monitor catches home internet or power outages that a local probe cannot see.

Between GitHub Pages for static delivery and a two-container collector on a home machine, the blog stays fast, readers keep their privacy, and every metric stays in a database I own.
