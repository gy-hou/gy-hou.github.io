---
layout: project
title: OpenResource Wiki
title_zh: OpenResource Wiki 开放资源库
description: An open knowledge base for AI tools, prompts, and agent skills, developed from material shared on Xiaohongshu.
description_zh: 从小红书分享发展而来的开放知识库，收录 AI 工具、提示词和智能体技能。
contribution:
  en: I organized the prompt collection and edited guides for readers who want to try the tools themselves.
  zh: 我整理了提示词库，并编辑了供读者实际操作的工具指南。
result:
  en: Readers can browse practical guides, reusable prompts, and automation templates on the public wiki.
  zh: 读者可以在公开的 Wiki 中查阅实操指南、可复用的提示词和自动化模板。
status:
  en: The wiki is live on GitHub Pages and welcomes contributions.
  zh: 已在 GitHub Pages 上线，欢迎贡献内容。
preview: /assets/img/projects/openresource-wiki.webp
preview_alt:
  en: Homepage of OpenResource Wiki in Cosmos mode, featuring the glowing eclipse emblem and navigation across articles, projects, ideas, and the toolbox.
  zh: OpenResource Wiki 宇宙模式首页截图，展示日食环形 G 标识及文章、项目、想法与工具库导航。
resources:
  - { en: Open the wiki, zh: 浏览知识库, url: "https://gy-hou.github.io/openresource-wiki/" }
  - { en: Source code, zh: 源代码, url: "https://github.com/gy-hou/openresource-wiki" }
importance: 1
category: tools-resources
card:
  id: openresource-wiki
  variant: tool
  title:
    en: OpenResource Wiki
    zh: OpenResource Wiki
  type:
    en: Open resource
    zh: 开放资源
  status:
    en: Public wiki
    zh: 公开知识库
  description:
    en: Practical guides, prompts, and reusable agent skills in one place.
    zh: 集中整理实用指南、提示词与可复用的智能体技能。
  selected_output:
    en: Public guides and reusable automation templates.
    zh: 公开实操指南与可复用的自动化模板。
  preview:
    kind: resource-index
  links:
    - { kind: primary, en: Open wiki, zh: 浏览知识库, href: "https://gy-hou.github.io/openresource-wiki/", external: true }
    - { kind: secondary, en: Details, zh: 详情, href: /projects/openresource-wiki/, external: false }
giscus_comments: true
related_publications: false
repository:
  - gy-hou/openresource-wiki
---

<h2 id="whats-inside">{% include bilingual.liquid en='Inside the wiki' zh='知识库内容' %}</h2>

<div data-lang-only="en" lang="en">
  <p>The tools section includes reviews and usage guides. The prompt library collects tested examples, and the skills library includes templates for automating tasks.</p>
</div>
<div data-lang-only="zh" lang="zh-CN">
  <p>工具栏目提供评测与使用指南，提示词库收录已试用的示例，技能库则提供可用于自动化任务的模板。</p>
</div>

<p id="motivation">{% include bilingual.liquid en='I wanted readers to find tested tools and prompts in one place, even when the original examples were scattered across platforms.' zh='实用的工具和提示词往往分散在不同平台，我希望读者可以在同一个地方找到经过试用的示例。' %}</p>

<p id="contributing">{% include bilingual.liquid en='Contributors can suggest a tool, improve a prompt, or add a skill through an issue or pull request.' zh='欢迎通过 GitHub 议题或拉取请求推荐工具、改进提示词或补充技能。' %}</p>
<p class="project-preview-credit">
  {% include bilingual.liquid en='Homepage screenshot from' zh='首页截图来自' %}
  <a href="https://gy-hou.github.io/openresource-wiki/">OpenResource Wiki</a> · © gy-hou ·
  <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
</p>
