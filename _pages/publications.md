---
layout: default
permalink: /publications/
title: Publications
title_zh: 研究论文
description: Research on AI agents, government guidance funds, and industrial investment funds.
description_zh: 关于人工智能体、政府引导基金与产业投资基金的研究。
nav: true
nav_order: 2
publication_mode: catalogue
---

{% capture publication_count %}{% bibliography_count %}{% endcapture %}
{% assign publication_count = publication_count | plus: 0 %}

<article class="post publication-catalogue" data-publication-catalogue>
  <header class="post-header">
    <div class="publication-heading">
      <h1 class="post-title">{% include bilingual.liquid en=page.title zh=page.title_zh %}</h1>
      <p id="publication-count" class="publication-count" aria-live="polite" aria-atomic="true">
        <span data-publication-total>{{ publication_count }}</span>
        <span data-lang-only="en" lang="en" data-publication-count-unit>{% if publication_count == 1 %}publication{% else %}publications{% endif %}</span>
        <span data-lang-only="zh" lang="zh-CN">篇论文</span>
      </p>
    </div>
    <p class="post-description">{% include bilingual.liquid en=page.description zh=page.description_zh %}</p>
  </header>

{% include bib_search.liquid %}

<div class="publications paper-list">
  {% bibliography %}
</div>

</article>
