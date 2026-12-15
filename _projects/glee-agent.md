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
importance: 1
category: research-systems
card:
  id: glee-agents
  variant: research
  title:
    en: GLEE Agents
    zh: GLEE Agents
  subtitle:
    en: Strategy & payoff evaluation
    zh: 策略与收益评估
  type:
    en: Research project
    zh: 研究项目
  status:
    en: Paper accepted
    zh: 论文已接收
  description:
    en: How agent strategies shape execution and payoffs in economic games.
    zh: 研究经济博弈中智能体的策略如何影响执行与收益。
  my_contribution:
    en: Co-developed bargaining and persuasion agents and evaluated execution and payoffs.
    zh: 共同开发谈判与说服智能体，评估其执行表现与收益。
  selected_output:
    en: "430,964 matches · 4.31M decisions"
    zh: "430,964 场比赛 · 431 万次决策"
  summary_line:
    en: "430,964 matches · NeurIPS 2026 IAB (PMLR)"
    zh: "430,964 场对局 · NeurIPS 2026 IAB（PMLR 接收）"
  output_qualifier:
    en: Project evaluation scale
    zh: 项目总体评估规模
  context:
    en: "NeurIPS 2026 IAB Workshop · Paper accepted for publication in PMLR"
    zh: "NeurIPS 2026 IAB Workshop · 论文已获接收，将收录于 PMLR"
  preview:
    kind: game-role-tiles
  links:
    - { kind: primary, en: View project, zh: 查看项目, href: /projects/glee-agent/, external: false }
    - { kind: secondary, en: Paper, zh: 论文, href: /assets/pdf/hou2026-glee-camera-ready.pdf, external: false }
---

<h2 id="related-publication">{% include bilingual.liquid en='Related publication' zh='相关论文' %}</h2>

Guangyu Hou, Khanh Chi Giang, and Huaduo Li (2026). [Which Strategy Changes Matter? Evaluating Execution and Payoffs in GLEE Agent Development]({{ '/publications/' | relative_url }}#hou2026strategy).

<p>{% include bilingual.liquid en='I am the first author. The manuscript linked above is the author version dated 17 November 2026.' zh='我是第一作者。上方链接提供的是 2026 年 11 月 17 日的作者定稿。' %}</p>

<p class="project-preview-credit"><a href="{{ '/assets/pdf/hou2026-glee-camera-ready.pdf' | relative_url }}#page=2">{% include bilingual.liquid en='The preview adapts the three game branches from Figure 1 on page 2 of the author manuscript.' zh='预览图根据作者定稿第 2 页图 1 简化绘制，展示三类游戏及其参与角色。' %}</a></p>
