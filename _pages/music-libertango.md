---
layout: music
title: Libertango study
permalink: /music/libertango/
description: 3+3+2 tango groove, Stradella bass map, and practice plan for bayan.
og_image: /assets/img/music/libertango-og.png
keywords: libertango, piazzolla, bayan, accordion, stradella bass, 3+3+2 tango
---

<section class="lib-study" id="libertango-study" aria-label="Libertango bayan practice tool">
  <div class="music-key-bar" id="lib-key-bar" role="group" aria-label="Minor key"></div>

  <div class="lib-controls">
    <div class="lib-control-row">
      <button type="button" id="lib-play" class="lib-play-btn" aria-pressed="false">&#9654; Play</button>
      <button type="button" id="lib-click" class="lib-toggle-pill" aria-pressed="false">3+3+2 click</button>
      <button type="button" id="lib-fingering" class="lib-toggle-pill is-active" aria-pressed="true">Fingering (4–3)</button>
      <label class="lib-bpm-group" for="lib-bpm-number">
        BPM
        <input type="range" id="lib-bpm-slider" class="lib-bpm-slider" min="45" max="160" value="120" aria-label="Tempo slider" />
        <input type="number" id="lib-bpm-number" class="lib-bpm-number" min="45" max="160" value="120" />
      </label>
      <div class="lib-tempo-milestones" id="lib-tempo-milestones" role="group" aria-label="Tempo presets"></div>
    </div>

    <div class="lib-control-row">
      <div class="music-toggle-group" id="lib-sections" role="group" aria-label="Section"></div>
      <div class="music-toggle-group" id="lib-grooves" role="group" aria-label="Accompaniment groove"></div>
    </div>

  </div>

  <p class="lib-section-label">3+3+2 eighth-note pulse (1–2–3 · 1–2–3 · 1–2)</p>
  <div class="lib-rhythm-strip" id="lib-rhythm-strip" aria-label="3+3+2 rhythm pattern"></div>

  <p class="lib-section-label">Harmony &amp; Stradella buttons (click a bar to audition or jump)</p>
  <div class="lib-grid" id="lib-grid"></div>

  <div class="lib-stradella-block">
    <p class="lib-section-label">Stradella left-hand map</p>
    <div class="lib-stradella-scroll" id="lib-stradella-map"></div>
    <p class="lib-active-detail" id="lib-active-detail"></p>
    <p class="lib-transition-detail" id="lib-transition-detail"></p>
    <div class="lib-legend" aria-hidden="true">
      <span class="lib-legend__item"><span class="lib-legend__swatch lib-legend__swatch--bass"></span>Bass button</span>
      <span class="lib-legend__item"><span class="lib-legend__swatch lib-legend__swatch--chord"></span>Chord button</span>
      <span class="lib-legend__item" id="lib-legend-next"><span class="lib-legend__swatch lib-legend__swatch--next"></span>Next bar target (2=index, 3=middle, 4=ring, 5=pinky)</span>
    </div>
  </div>

  <div class="lib-actions">
    <button type="button" id="lib-download-xml" class="music-share-btn">Download LH drill (.musicxml)</button>
    <a id="lib-workbench-link" class="music-share-btn" data-base-url="{{ '/music/workbench/' | relative_url }}" href="{{ '/music/workbench/?workspace=setlist&chart=libertango&chartkey=0' | relative_url }}">Open chart in Workbench</a>
    <a class="music-share-btn" href="{{ '/music/sheet/open/' | relative_url }}">Open local MusicXML score</a>
  </div>
  <p class="lib-status" id="lib-status" role="status"></p>

  <details class="lib-notes">
    <summary>Bellows, registration, and 4-week practice plan</summary>
    <h3>1. Own the 3+3+2 accent first</h3>
    <p>Switch the accompaniment to <strong>Pulse only</strong> at 60 BPM and tap or play a single A-minor chord on the three accents: beat 1, the “and” of 2, and beat 4. Give each accent a small bellows push instead of striking the buttons harder.</p>

    <h3>2. Left-hand fingering (4–3 baseline) &amp; transitions</h3>
    <p>Suggested badges use standard <strong>4–3 Stradella fingering</strong> (<code>2</code> = index, <code>3</code> = middle, <code>4</code> = ring, <code>5</code> = pinky). Treat them as a starting baseline—if you play <strong>3–2</strong> fingering, shift most pairs down by one finger (<code>4+3 → 3+2</code>), or toggle <strong>Fingering (4–3)</strong> off to work out your own.</p>
    <ul>
      <li><strong>Bars 1–8 (pedal pivot):</strong> start <code>A (4) + Am (3)</code>; keep <code>4</code> planted on <code>A</code> and reach <code>2</code> two columns up to <code>B7</code>; then swap <code>A</code> bass <code>4 → 2</code> and drop <code>3</code> onto <code>Dm</code> (one column down, zero finger crossing), rolling back to <code>4+3</code> on bar 7.</li>
      <li><strong>Bars 9–16 (chromatic descent):</strong> bar 9 <code>G (4) + Am (2)</code> uses the exact same hand shape as bar 3 shifted two columns down. On bar 11, step <code>4</code> inward to <code>F♯</code> counterbass (above <code>D</code>) while <code>2</code> slides outward onto symmetrical <code>Ad7</code>. On bar 13, reach <code>5</code> down to <code>F</code> + <code>2</code> on <code>Dd7</code> (or <code>4</code> on <code>F</code> + <code>2</code> on <code>Dm</code> for a smaller stretch), then jump cleanly as one unit to <code>E (4) + E7 (2)</code> on bar 15.</li>
      <li><strong>Free bass (vyborny):</strong> play the falling bass line in octaves or staccato single notes with dry articulation, then fill the inner 3+3+2 stabs in the right hand.</li>
    </ul>

    <h3>3. Bellows plan and registers</h3>
    <ul>
      <li><strong>Mark bellows changes every 2 bars</strong> (or every 4 bars at fast tempos) at phrase boundaries, never across a held melody note.</li>
      <li><strong>Registers:</strong> start with a reedy <code>8' + 16'</code> (bandoneon / bassoon + clarinet) for the A section, shift to a drier <code>8'</code> clarinet or musette color for lyrical contrast in the bridge, and save the full master register for the final climax.</li>
    </ul>

    <h3>4. Four-week tempo ladder</h3>
    <ol>
      <li><strong>Week 1 (60 BPM):</strong> left hand alone across all 24 bars in 3+3+2 until the <code>A → B7/A → Dm6/A</code> reach and the <code>G → F♯ → F → E</code> descent are automatic.</li>
      <li><strong>Week 2 (70–80 BPM):</strong> right-hand melody alone from your licensed score, legato with penciled bellows changes.</li>
      <li><strong>Week 3 (70–90 BPM):</strong> hands together in 4-bar chunks; join chunks only when each loop runs cleanly four times in a row.</li>
      <li><strong>Week 4+ (100–120+ BPM):</strong> raise tempo by 4 BPM at a time, adding crescendo swells, sharp bellows accents, and a climax bellows shake if your arrangement uses one.</li>
    </ol>

  </details>

  <details class="lib-notes">
    <summary>Reference recordings &amp; getting a score</summary>
    <ul>
      <li><a href="https://youtu.be/GnyAgOWhMnk" target="_blank" rel="noopener">Aydar Gaynullin &amp; Friends at the Berlin Philharmonie</a> — concert bayan performance with strong bellows phrasing and dynamic build.</li>
      <li><a href="https://youtu.be/7zkn6JpmeO0" target="_blank" rel="noopener">Ronja Pehkonen, Kultainen harmonikka 2023</a> — solo button accordion arrangement showing how one player carries both the 3+3+2 ostinato and the melody.</li>
    </ul>
    <p><em>Libertango</em> (Astor Piazzolla, 1974) is under copyright, so this page carries only harmony, rhythm, Stradella button maps, and a melody-free left-hand drill. Once you pick up a licensed bayan or accordion score (or export your own MusicXML), drop it into <a href="{{ '/music/sheet/open/' | relative_url }}">Open MusicXML</a> to loop bars, transpose, and inspect Stradella buttons locally in your browser.</p>
  </details>
</section>

<noscript><p>This practice tool needs JavaScript to play audio and update the Stradella map.</p></noscript>

<script src="{{ '/assets/js/vendor/tonal.min.js' | relative_url }}"></script>
<script src="{{ '/assets/js/music/common.js' | relative_url }}"></script>
<script src="{{ '/assets/js/tactus/audio.js?v=2' | relative_url }}"></script>
<script src="{{ '/assets/js/tactus/loop-player.js?v=1' | relative_url }}"></script>
<script src="{{ '/assets/js/vendor/soundfont-player.min.js' | relative_url }}"></script>
<script src="{{ '/assets/js/libertango/data.js?v=3' | relative_url }}"></script>
<script src="{{ '/assets/js/libertango/main.js?v=4' | relative_url }}"></script>
