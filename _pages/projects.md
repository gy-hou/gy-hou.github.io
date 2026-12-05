---
layout: page
title: Projects
title_zh: 项目
permalink: /projects/
description: Workshop contributions, independent study projects, and tools, skills, and prompts for AI agents.
description_zh: 学术工作坊、自主研修项目，以及面向 AI 智能体的工具、技能与提示词。
nav: true
nav_order: 3
---

<div class="projects">
{% if site.enable_project_categories %}
  {% for section in site.data.project_sections %}
    {% assign entries = site.projects | where: "category", section.id | sort: "importance" %}
    {% if entries.size > 0 or site.preview_empty_projects %}
      <section aria-labelledby="{{ section.id }}">
        {% assign labels = site.data.homepage[section.id] %}
        {% assign section_zh = labels.zh | default: section.title_zh %}
        <h2 class="category" id="{{ section.id }}">{% include bilingual.liquid en=section.title zh=section_zh %}</h2>
        {% if entries.size > 0 %}
          {% include project_cards.liquid entries=entries %}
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
