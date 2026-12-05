---
layout: project
title: GLEE Agent Competition
title_zh: GLEE 智能体竞赛
card_title: NeurIPS 2026 IAB Workshop
card_title_zh: NeurIPS 2026 IAB 工作坊
description: Bargaining agents for the GLEE Competition at the NeurIPS 2026 IAB Workshop.
description_zh: 为 NeurIPS 2026 IAB 工作坊的 GLEE 竞赛开发谈判智能体。
contribution_anchor: agent-evaluation
contribution:
  en: I co-developed bargaining and persuasion agents and evaluated how their decisions affected execution and payoffs across 430,964 matches and 4.31 million decisions.
  zh: 我参与开发谈判与说服智能体，并通过 430,964 场比赛和 431 万次决策，分析策略如何影响执行与收益。
result:
  en: Our agent lucas-agent4 ranked 27th on the final leaderboard.
  zh: 我们的智能体 lucas-agent4 在最终排行榜上位列第 27。
status:
  en: The workshop paper was accepted for publication in PMLR. The author manuscript is available below.
  zh: 工作坊论文已获接收，将收录于 PMLR。下方可下载作者定稿。
preview: /assets/img/projects/glee-agent.webp
preview_alt:
  en: "Simplified routing from Figure 1: bargaining uses proposer and responder roles, negotiation uses buyer and seller roles, and persuasion uses seller and buyer roles."
  zh: 图 1 的游戏分支简图：讨价还价由提议方和回应方参与，议价谈判由买方和卖方参与，说服任务由卖方和买方参与。
resources:
  - { en: Workshop paper, zh: 工作坊论文, url: "https://glee-competition.com/papers/2026/38" }
  - { en: Author manuscript (PDF), zh: 作者定稿（PDF）, url: /assets/pdf/hou2026-glee-camera-ready.pdf }
  - { en: OpenReview, zh: OpenReview, url: "https://openreview.net/forum?id=ILmFfE0ZkH" }
  - { en: Competition website, zh: 竞赛官网, url: "https://glee-competition.com/" }
  - {
      en: Manuscript on GitHub,
      zh: GitHub 上的定稿,
      url: "https://github.com/gy-hou/gy-hou.github.io/blob/main/assets/pdf/hou2026-glee-camera-ready.pdf",
    }
importance: 0
category: workshops
---

<h2 id="related-publication">{% include bilingual.liquid en='Related publication' zh='相关论文' %}</h2>

Guangyu Hou, Khanh Chi Giang, and Huaduo Li (2026). [Which Strategy Changes Matter? Evaluating Execution and Payoffs in GLEE Agent Development]({{ '/publications/' | relative_url }}#hou2026strategy).

<p>{% include bilingual.liquid en='I am the first author. The manuscript linked above is the author version dated 17 November 2026.' zh='我是第一作者。上方链接提供的是 2026 年 11 月 17 日的作者定稿。' %}</p>

<p class="project-preview-credit"><a href="{{ '/assets/pdf/hou2026-glee-camera-ready.pdf' | relative_url }}#page=2">{% include bilingual.liquid en='The preview adapts the three game branches from Figure 1 on page 2 of the author manuscript.' zh='预览图根据作者定稿第 2 页图 1 简化绘制，展示三类游戏及其参与角色。' %}</a></p>
