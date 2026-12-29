---
layout: page
title: The 10-Year Remake
permalink: /remake/
description: >-
  Revisit your favorite CS, math, or physics idea from a decade ago and build the 100x version with AI.
nav: false
---

{% assign rm = site.data.remake_picks %}

<div class="remake">
  <section class="remake-hero">
    <p>
      Everyone who builds software has an old favorite project from ~10 years ago that stalled at a class assignment, a slow notebook, or a half-finished script. For New Year 2027, pick one, share what it used to be, and build the 100x version with AI agents in a week.
    </p>
    <div class="remake-cta-row">
      <a class="remake-btn remake-btn--primary" href="{{ rm.submit_url }}" target="_blank" rel="noopener noreferrer">Submit to the Open Wall</a>
      <a class="remake-btn" href="{{ rm.open_wall_url }}" target="_blank" rel="noopener noreferrer">Browse everyone’s remakes</a>
      <a class="remake-btn" href="{{ '/ranking-arena/' | relative_url }}">Try my Ranking Arena</a>
    </div>
  </section>

  <div class="remake-steps" role="region" aria-label="How The 10-Year Remake works">
    <div class="remake-step">
      <span class="remake-step__num">Step 1</span>
      <h2>Name your old obsession</h2>
      <p>Reply on X with <code>#10YearRemake</code> or open a submission on the Open Wall: what you loved around 2016 and where it got stuck.</p>
    </div>
    <div class="remake-step">
      <span class="remake-step__num">Step 2</span>
      <h2>Push it 100x further</h2>
      <p>Use AI to build the version you never had time for: live browser demo, real scaling benchmark, GPU shader, or hardware loop.</p>
    </div>
    <div class="remake-step">
      <span class="remake-step__num">Step 3</span>
      <h2>Drop a working artifact</h2>
      <p>Submit a live link or video on the public Open Wall, download your Before/After share card, and get upvoted by other builders.</p>
    </div>
  </div>

  <section>
    <header class="remake-section-head">
      <h2>Founding remakes</h2>
      <p>Started on a couch at a holiday party in San Francisco on December 15, 2026.</p>
    </header>

    <ul class="remake-grid">
      {% for item in rm.founding %}
        <li class="remake-card">
          <div class="remake-card__top">
            <div>
              <h3>{{ item.title }}</h3>
              <span class="remake-card__meta">
                {% if item.author_url != "" %}
                  <a href="{{ item.author_url }}" target="_blank" rel="noopener noreferrer">{{ item.author }}</a>
                {% else %}
                  {{ item.author }}
                {% endif %}
                · original {{ item.original_year }}
              </span>
            </div>
            <span class="remake-tag">{{ item.category }}</span>
          </div>

          <dl class="remake-contrast">
            <div>
              <dt>Then ({{ item.original_year }})</dt>
              <dd>{{ item.then }}</dd>
            </div>
            <div>
              <dt>Now (2027)</dt>
              <dd>{{ item.now }}</dd>
            </div>
          </dl>

          <div class="remake-card__foot">
            {% if item.demo_url != "" %}
              {% if item.demo_url contains "http" %}
                <a class="remake-btn remake-btn--primary" href="{{ item.demo_url }}" target="_blank" rel="noopener noreferrer">{{ item.demo_label }}</a>
              {% else %}
                <a class="remake-btn remake-btn--primary" href="{{ item.demo_url | relative_url }}">{{ item.demo_label }}</a>
              {% endif %}
            {% else %}
              <span class="remake-btn remake-btn--disabled" aria-disabled="true">{{ item.demo_label }}</span>
            {% endif %}
          </div>
        </li>
      {% endfor %}
    </ul>

  </section>

  <hr class="remake-divider">

  <section>
    <header class="remake-section-head">
      <h2>My curated favorites</h2>
      <p>
        Anyone can post a working project on the <a href="{{ rm.open_wall_url }}" target="_blank" rel="noopener noreferrer">public Open Wall</a> (ranked by community upvotes). This page stays short: only the remakes I personally loved and tried.
      </p>
    </header>

    {% if rm.picks.size > 0 %}
      <ul class="remake-grid">
        {% for item in rm.picks %}
          <li class="remake-card">
            <div class="remake-card__top">
              <div>
                <h3>{{ item.title }}</h3>
                <span class="remake-card__meta">
                  {% if item.author_url != "" %}
                    <a href="{{ item.author_url }}" target="_blank" rel="noopener noreferrer">{{ item.author }}</a>
                  {% else %}
                    {{ item.author }}
                  {% endif %}
                  · original {{ item.original_year }}
                </span>
              </div>
              <span class="remake-tag">{{ item.category }}</span>
            </div>

            <dl class="remake-contrast">
              <div>
                <dt>Then ({{ item.original_year }})</dt>
                <dd>{{ item.then }}</dd>
              </div>
              <div>
                <dt>Now (2027)</dt>
                <dd>{{ item.now }}</dd>
              </div>
            </dl>

            {% if item.note and item.note != "" %}
              <p class="remake-note"><strong>Why I picked it:</strong> {{ item.note }}</p>
            {% endif %}

            <div class="remake-card__foot">
              <a class="remake-btn remake-btn--primary" href="{{ item.demo_url }}" target="_blank" rel="noopener noreferrer">Open demo</a>
              {% if item.repo_url and item.repo_url != "" %}
                <a class="remake-btn" href="{{ item.repo_url }}" target="_blank" rel="noopener noreferrer">Source</a>
              {% endif %}
            </div>
          </li>
        {% endfor %}
      </ul>
    {% else %}
      <div class="remake-empty">
        <p>
          Submissions just opened for New Year 2027. The first cohort is being seeded now, and I’ll promote my favorite builds from the Open Wall here every day through mid-January.
        </p>
        <p>
          Bar to make this page: a working demo, benchmark, or video I can actually run or verify, plus a genuine leap over the decade-old original.
        </p>
        <div class="remake-cta-row">
          <a class="remake-btn remake-btn--primary" href="{{ rm.submit_url }}" target="_blank" rel="noopener noreferrer">Submit yours on GitHub</a>
          <a class="remake-btn" href="{{ rm.open_wall_url }}" target="_blank" rel="noopener noreferrer">Open Wall + Share Card maker</a>
        </div>
      </div>
    {% endif %}

  </section>

  <hr class="remake-divider">

  <section>
    <header class="remake-section-head">
      <h2>How the two-page split works</h2>
    </header>
    <ol class="remake-rules">
      <li><strong>Public Open Wall (zero gatekeeping):</strong> Submit via a 45-second GitHub Issue Form on <code>andreyrisukhin/10-year-remake</code>. An automated check verifies your live demo URL and screenshot, then publishes it to the public wall sorted by 👍 reactions.</li>
      <li><strong>This page (high-bar curation):</strong> Only hand-picked builds I personally tested and want to share appear here. No spam, no drive-by link drops, and no obligation to police the open directory.</li>
      <li><strong>One rule:</strong> Bring an artifact. A playable web demo, an interactive notebook, a measured benchmark, or a short clip of running code beats ten paragraphs of prompt ideas.</li>
    </ol>
  </section>
</div>
