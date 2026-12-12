---
layout: music
title: Steven Universe theme study
permalink: /music/steven-universe/
description: Island-strum groove, chromatic I–III7–IV–iv Stradella bass map, and practice plan for bayan.
og_image: /assets/img/music/steven-universe-og.png
keywords: steven universe, we are the crystal gems, rebecca sugar, bayan, accordion, stradella bass
---

<section class="lib-study" id="steven-universe-study" aria-label="Steven Universe theme bayan practice tool">
  <div class="music-key-bar" id="su-key-bar" role="group" aria-label="Major key"></div>

  <div class="lib-controls">
    <div class="lib-control-row">
      <button type="button" id="su-play" class="lib-play-btn" aria-pressed="false">&#9654; Play</button>
      <button type="button" id="su-click" class="lib-toggle-pill" aria-pressed="false">Pulse click</button>
      <label class="lib-bpm-group" for="su-bpm-number">
        BPM
        <input type="range" id="su-bpm-slider" class="lib-bpm-slider" min="48" max="160" value="116" aria-label="Tempo slider" />
        <input type="number" id="su-bpm-number" class="lib-bpm-number" min="48" max="160" value="116" />
      </label>
      <div class="lib-tempo-milestones" id="su-tempo-milestones" role="group" aria-label="Tempo presets"></div>
    </div>

    <div class="lib-control-row">
      <div class="music-toggle-group" id="su-sections" role="group" aria-label="Song section"></div>
      <div class="music-toggle-group" id="su-grooves" role="group" aria-label="Left-hand groove"></div>
    </div>

  </div>

  <h2 class="lib-section-label">Island-strum pulse (D &ndash; D U &ndash; U D U)</h2>
  <div class="lib-rhythm-strip" id="su-rhythm-strip" aria-label="Eighth-note island-strum subdivisions"></div>

  <h2 class="lib-section-label">Harmony &amp; Stradella buttons (click a bar to audition or jump)</h2>
  <div class="lib-grid" id="su-grid" aria-label="Chord progression grid"></div>

  <div class="lib-stradella-block">
    <h2 class="lib-section-label">Stradella left-hand map</h2>
    <div class="lib-stradella-scroll" id="su-stradella-map"></div>
    <p class="lib-active-detail" id="su-active-detail" aria-live="polite"></p>
    <div class="lib-legend" aria-hidden="true">
      <span class="lib-legend__item"><span class="lib-legend__swatch lib-legend__swatch--bass"></span>Active bass button</span>
      <span class="lib-legend__item"><span class="lib-legend__swatch lib-legend__swatch--chord"></span>Active chord button</span>
    </div>
  </div>

  <div class="lib-actions">
    <button type="button" id="su-download-xml" class="music-share-btn">Download left-hand drill (.musicxml)</button>
    <a
      id="su-workbench-link"
      class="music-share-btn"
      data-base-url="{{ '/music/workbench/' | relative_url }}"
      href="{{ '/music/workbench/?workspace=setlist&chart=steven-universe&chartkey=0' | relative_url }}"
      >Open chart in Workbench</a
    >
    <a class="music-share-btn" href="{{ '/music/sheet/open/' | relative_url }}">Open drill in sheet reader</a>
  </div>
  <p class="lib-status" id="su-status" role="status" aria-live="polite"></p>

  <details class="lib-notes">
    <summary>Bellows, registration, Stradella color chords, and 4-week plan</summary>

    <h3>Why this theme shines on bayan</h3>
    <p>
      Rebecca Sugar&rsquo;s <em>We Are the Crystal Gems</em> runs on one of the catchiest four-bar harmonic hooks in modern television:
      <strong>I &rarr; III7 &rarr; IV &rarr; iv</strong> (in G major: <code>G &rarr; B7 &rarr; C &rarr; Cm</code>).
      The chromatic climb from <code>B</code> (in G) through <code>D&#9839;</code> (in B7) to <code>E</code> (in C) and back down through
      <code>E&#9837;</code> (in Cm) to <code>D</code> makes every bar feel lifted and bittersweet. On a Stradella bayan, switching from
      <code>C</code> to <code>Cm</code> is a single adjacent-row shift on the same bass column.
    </p>

    <h3>Stradella shortcuts &amp; jazz-pop color chords</h3>
    <ul>
      <li><strong><code>I &rarr; III7</code> jump (<code>G &rarr; B7</code>):</strong> <code>B</code> sits four columns above <code>G</code>, and it is also the <strong>counterbass</strong> directly beside <code>G</code>. Keep your ring finger on <code>G</code>&rsquo;s counterbass for smooth bass lines, or hop cleanly up to the <code>B</code> column for full <code>B + B7</code> punch.</li>
      <li><strong><code>IV &rarr; iv</code> color shift (<code>C &rarr; Cm</code>):</strong> Hold the <code>C</code> fundamental bass and slide one row from <code>CM</code> to <code>Cm</code>. Give the minor button a tiny bellows swell so the lowered sixth sings.</li>
      <li><strong>Hero Tag Stradella combos (bars 17&ndash;20):</strong> <code>Am7</code> = <code>A</code> bass + <code>CM</code> chord; <code>Bm7</code> = <code>G</code> counterbass (<code>B</code>) + adjacent <code>DM</code> chord (zero jump); <code>Gmaj7</code> = <code>G</code> bass + <code>Bm</code> chord for the bright closing sparkle.</li>
      <li><strong>Pilot / extended intro key:</strong> The original pilot and opening ukulele verse sit in <strong>F major</strong>&mdash;click <code>F</code> in the key bar to transpose every button, diagram, and MusicXML export down a whole step.</li>
    </ul>

    <h3>Bellows &amp; registration</h3>
    <ul>
      <li><strong>2-bar bellows symmetry:</strong> Open on <code>I &rarr; III7</code> (building brightness into the dominant lift), close on <code>IV &rarr; iv</code> (shaping the warm minor-iv sigh).</li>
      <li><strong>Right-hand register:</strong> Use a crisp single <strong>8&prime; (Clarinet)</strong> or light <strong>8&prime;+4&prime; (Piccolo)</strong> for the playful ukulele/chiptune sparkle; avoid heavy musette so the chromatic <code>III7</code> and <code>iv</code> color stays clean.</li>
      <li><strong>Island-strum feel:</strong> Think short, bouncy bass on beats 1 and 4, and light staccato chords on <code>2</code>, <code>&amp;</code>, and the syncopated <code>&amp; of 3</code>.</li>
    </ul>

    <h3>4-week practice ladder</h3>
    <ol>
      <li><strong>Week 1 (68&ndash;84 BPM):</strong> Switch groove to <strong>Bouncy 4/4</strong> and loop the 8-bar TV Theme until the <code>G &rarr; B7 &rarr; C &rarr; Cm</code> hand move feels automatic without looking.</li>
      <li><strong>Week 2 (84&ndash;100 BPM):</strong> Switch to <strong>Island strum</strong> and lock in the syncopated chord on the <code>&amp; of 3</code> while keeping 2-bar bellows turns relaxed.</li>
      <li><strong>Week 3 (92&ndash;112 BPM):</strong> Add the <strong>Extended Bridge</strong> (<code>F &rarr; E7 &rarr; Am &rarr; C &rarr; A7 &rarr; D7</code>) and practice the clean circle-of-fifths descent on bars 14&ndash;16.</li>
      <li><strong>Week 4 (116&ndash;128 BPM):</strong> Chain <strong>Full Study (20)</strong> including the <strong>Hero Tag</strong> (<code>Am7 &rarr; Bm7 &rarr; Cm &rarr; Gmaj7</code>), then switch to <strong>Pulse only</strong> and add the right-hand melody.</li>
    </ol>

  </details>
</section>

<noscript><p>Interactive audio, Stradella button highlighting, and transposition require JavaScript. Try the <a href="/music/stradella/">Stradella reference</a> for a static guide.</p></noscript>

<script src="{{ '/assets/js/music/common.js' | relative_url }}"></script>
<script src="{{ '/assets/js/tactus/audio.js?v=2' | relative_url }}"></script>
<script src="{{ '/assets/js/tactus/loop-player.js?v=1' | relative_url }}"></script>
<script src="{{ '/assets/js/vendor/soundfont-player.min.js' | relative_url }}"></script>
<script src="{{ '/assets/js/steven-universe/data.js?v=2' | relative_url }}"></script>
<script src="{{ '/assets/js/steven-universe/main.js?v=3' | relative_url }}"></script>
