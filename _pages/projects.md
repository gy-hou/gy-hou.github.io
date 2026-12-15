---
layout: default
title: Projects
title_zh: 项目
permalink: /projects/
description: Research systems, agent tools, and open resources I build.
description_zh: 我参与构建的研究系统、智能体工具与开放资源。
nav: true
nav_order: 2
---

<div class="projects projects-redesign">
  <header class="pr-intro">
    <h1>{% include bilingual.liquid en=page.title zh=page.title_zh %}</h1>
    <p>{% include bilingual.liquid en=page.description zh=page.description_zh %}</p>
  </header>

{% if site.enable_project_categories %}
{% for section in site.data.project_sections %}
{% assign entries = site.projects | where: "category", section.id | sort: "importance" %}
{% if entries.size > 0 or site.preview_empty_projects %}
<section class="pr-section" aria-labelledby="{{ section.id }}">
{% if forloop.first %}<span id="workshops" class="pr-anchor"></span>{% endif %}
{% assign labels = site.data.homepage[section.id] %}
{% assign section_zh = labels.zh | default: section.title_zh %}
<h2 id="{{ section.id }}">{% include bilingual.liquid en=section.title zh=section_zh %}</h2>
{% if entries.size > 0 %}
{% include project_cards.liquid entries=entries variant=section.variant %}
{% else %}
<p class="project-empty">{% include bilingual.liquid en='No projects published yet.' zh='暂无公开项目。' %}</p>
{% endif %}
</section>
{% endif %}
{% endfor %}
{% else %}
{% assign entries = site.projects | sort: "importance" %}
{% include project_cards.liquid entries=entries %}
{% endif %}

</div>
