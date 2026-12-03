---
layout: page
title: Street Cleaning
permalink: /street-cleaning/
description: >-
  Street sweeping days and times across Hayes Valley, Lower Haight, Civic Center, and Duboce Triangle in San Francisco.
nav: false
sitemap: false
---

<meta name="robots" content="noindex, nofollow">

<noscript>
  <p>This page displays an interactive street cleaning map and requires JavaScript.</p>
</noscript>

<link
  rel="stylesheet"
  href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
  integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
  crossorigin=""
>

<div id="street-cleaning-app" class="sc-app">
  <div class="sc-controls" role="region" aria-label="Map filters">
    <div class="sc-controls__row">
      <div class="sc-day-bar" data-sc-days role="group" aria-label="Filter by sweeping day"></div>
    </div>
    <div class="sc-controls__filters">
      <select class="sc-select" data-sc-mode aria-label="Color and parking window mode">
        <option value="day">Color by sweeping day</option>
        <option value="safe-24">Safe for next 24 hours</option>
        <option value="safe-48">Safe for next 48 hours</option>
        <option value="safe-72">Safe for next 72 hours</option>
        <option value="today">Sweeping today</option>
      </select>
      <div class="sc-search">
        <input
          type="search"
          class="sc-search__input"
          data-sc-search
          placeholder="Search street or cross street (e.g. Page, Haight, Laguna)…"
          aria-label="Search street or cross street"
          autocomplete="off"
        >
        <button type="button" class="sc-btn" data-sc-clear-search hidden>Clear</button>
      </div>
    </div>
  </div>

  <div class="sc-map-frame">
    <div id="street-cleaning-map" class="sc-map is-loading">Loading street cleaning map…</div>
    <div class="sc-status" data-sc-status>Loading schedule…</div>
  </div>

  <div class="sc-detail is-empty" data-sc-detail aria-live="polite">
    <p class="sc-detail__empty">Select any colored curb line on the map to inspect both sides of that block and see the next sweeping time.</p>
  </div>

  <details class="sc-directory" data-sc-directory>
    <summary class="sc-directory__summary">
      <span>Street schedule table</span>
      <span class="sc-directory__count" data-sc-table-count></span>
    </summary>
    <div class="sc-table-wrap">
      <table class="sc-table">
        <thead>
          <tr>
            <th scope="col">Street</th>
            <th scope="col">Block</th>
            <th scope="col">Side</th>
            <th scope="col">Schedule</th>
            <th scope="col">Next</th>
          </tr>
        </thead>
        <tbody data-sc-table-body></tbody>
      </table>
    </div>
    <button type="button" class="sc-btn sc-directory__more" data-sc-table-more hidden></button>
  </details>

  <details class="sc-notes">
    <summary>Data source and notes</summary>
    <p data-sc-meta-note>Schedule data from San Francisco Public Works (DataSF yhqp-riqs).</p>
    <p>
      Each street block draws separate lines offset onto its physical compass side (north, south, east, or west curb). Next-sweeping countdowns use
      current San Francisco time and account for 1st through 5th week-of-month schedules. Always confirm posted curb signs on site, especially around
      city holidays and temporary construction zones.
    </p>
  </details>
</div>

<script
  src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
  integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
  crossorigin=""
></script>
<script src="{{ '/assets/js/map/street-cleaning-model.js' | relative_url | bust_file_cache }}"></script>
<script src="{{ '/assets/js/map/street-cleaning-map.js' | relative_url | bust_file_cache }}"></script>
<script>
  (function () {
    window.StreetCleaningMap.init({
      rootId: "street-cleaning-app",
      mapId: "street-cleaning-map",
      dataUrl: "{{ '/assets/data/sf-street-cleaning.json' | relative_url | bust_file_cache }}",
    });
  })();
</script>
