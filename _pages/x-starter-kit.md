---
layout: page
title: X starter kit
permalink: /x/
description: >-
  A shortlist of people to follow so your X feed turns useful fast.
nav: false
---

{% assign kit = site.data.x_starter_kit %}
{% assign total_accounts = 0 %}
{% for category in kit.categories %}
{% assign total_accounts = total_accounts | plus: category.accounts.size %}
{% endfor %}

<div class="xkit" data-xkit>
  <div class="xkit-toolbar" role="region" aria-label="Filter accounts">
    <div class="xkit-filters" role="group" aria-label="Filter by lens">
      <button
        type="button"
        class="xkit-filter is-active"
        data-xkit-filter="all"
        aria-pressed="true"
      >
        All ({{ total_accounts }})
      </button>
      {% for category in kit.categories %}
        <button
          type="button"
          class="xkit-filter"
          data-xkit-filter="{{ category.id }}"
          aria-pressed="false"
        >
          {{ category.title }} ({{ category.accounts.size }})
        </button>
      {% endfor %}
    </div>
    <div class="xkit-actions">
      <button type="button" class="xkit-btn" data-xkit-copy>Copy handles</button>
      <button type="button" class="xkit-btn" data-xkit-reset hidden>Reset followed</button>
    </div>
  </div>

  <details class="xkit-guide">
    <summary>How to tune the For You feed</summary>
    <ol class="xkit-tips">
      {% for tip in kit.tips %}
        <li>{{ tip }}</li>
      {% endfor %}
    </ol>
  </details>

  <div class="xkit-sections">
    {% for category in kit.categories %}
      {% unless forloop.first %}
        <hr class="xkit-divider" data-xkit-divider-for="{{ category.id }}">
      {% endunless %}
      <section class="xkit-section" id="{{ category.id }}" data-xkit-section="{{ category.id }}">
        <header class="xkit-section__head">
          <h2>{{ category.title }}</h2>
          <p class="xkit-section__summary">{{ category.summary }}</p>
        </header>

        <ul class="xkit-grid">
          {% for person in category.accounts %}
            <li class="xkit-item" data-xkit-handle="{{ person.handle }}">
              <div class="xkit-item__top">
                <div class="xkit-item__identity">
                  <a
                    class="xkit-item__name"
                    href="https://x.com/{{ person.handle }}"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ person.name }}
                  </a>
                  <span class="xkit-item__meta">@{{ person.handle }} · {{ person.role }}</span>
                </div>
                <a
                  class="xkit-follow"
                  href="https://x.com/intent/follow?screen_name={{ person.handle }}"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-xkit-follow="{{ person.handle }}"
                  aria-label="Follow {{ person.name }} (@{{ person.handle }}) on X"
                >
                  Follow
                </a>
              </div>
              <p class="xkit-item__why">{{ person.why }}</p>
            </li>
          {% endfor %}
        </ul>
      </section>
    {% endfor %}

  </div>

  <p class="xkit-status" data-xkit-status aria-live="polite"></p>
</div>

<script>
  (() => {
    const root = document.querySelector("[data-xkit]");
    if (!root) return;

    const STORAGE_KEY = "x-starter-kit:followed";
    const filterButtons = Array.from(root.querySelectorAll("[data-xkit-filter]"));
    const sections = Array.from(root.querySelectorAll("[data-xkit-section]"));
    const dividers = Array.from(root.querySelectorAll("[data-xkit-divider-for]"));
    const items = Array.from(root.querySelectorAll("[data-xkit-handle]"));
    const followLinks = Array.from(root.querySelectorAll("[data-xkit-follow]"));
    const copyBtn = root.querySelector("[data-xkit-copy]");
    const resetBtn = root.querySelector("[data-xkit-reset]");
    const statusEl = root.querySelector("[data-xkit-status]");

    let activeFilter = "all";
    let followed = new Set();

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) {
        followed = new Set(saved.map((h) => String(h).toLowerCase()));
      }
    } catch {
      followed = new Set();
    }

    const persistFollowed = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(followed)));
      } catch {
        // Ignore storage errors in private browsing.
      }
    };

    const syncFollowedUI = () => {
      followLinks.forEach((link) => {
        const handle = (link.getAttribute("data-xkit-follow") || "").toLowerCase();
        const isDone = followed.has(handle);
        link.classList.toggle("is-followed", isDone);
        link.textContent = isDone ? "Opened" : "Follow";
      });

      if (resetBtn) {
        resetBtn.hidden = followed.size === 0;
      }

      if (statusEl) {
        statusEl.textContent =
          followed.size > 0
            ? `${followed.size} of ${items.length} follow links opened in this browser.`
            : "";
      }
    };

    const applyFilter = (target) => {
      activeFilter = target;

      filterButtons.forEach((btn) => {
        const isMatch = btn.getAttribute("data-xkit-filter") === target;
        btn.classList.toggle("is-active", isMatch);
        btn.setAttribute("aria-pressed", String(isMatch));
      });

      sections.forEach((section) => {
        const id = section.getAttribute("data-xkit-section");
        section.hidden = target !== "all" && id !== target;
      });

      dividers.forEach((divider) => {
        divider.hidden = target !== "all";
      });
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyFilter(btn.getAttribute("data-xkit-filter") || "all");
      });
    });

    followLinks.forEach((link) => {
      link.addEventListener("click", () => {
        const handle = (link.getAttribute("data-xkit-follow") || "").toLowerCase();
        if (!handle) return;
        followed.add(handle);
        persistFollowed();
        syncFollowedUI();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        followed.clear();
        persistFollowed();
        syncFollowedUI();
      });
    }

    if (copyBtn) {
      let copyTimer = null;
      copyBtn.addEventListener("click", async () => {
        const visibleHandles = items
          .filter((item) => !item.closest("[data-xkit-section]")?.hidden)
          .map((item) => "@" + item.getAttribute("data-xkit-handle"));
        const payload = visibleHandles.join("\n");

        try {
          await navigator.clipboard.writeText(payload);
          copyBtn.textContent = `Copied ${visibleHandles.length} handles`;
        } catch {
          copyBtn.textContent = "Copy failed";
        }

        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyBtn.textContent = "Copy handles";
        }, 2000);
      });
    }

    syncFollowedUI();
  })();
</script>
