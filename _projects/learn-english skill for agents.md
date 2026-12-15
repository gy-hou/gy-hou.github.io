---
layout: project
permalink: /projects/learn-english-skill-for-agents/
title: English Learning Skill
title_zh: 英语学习 Skill
description: Vocabulary mnemonics, sentence analysis, and bilingual explanations for English learners.
description_zh: 为英语学习者提供词汇助记、长难句解析和双语讲解。
contribution:
  en: I adapted the original Mr.G prompts into an agent skill with vocabulary review scheduling and practice based on previous mistakes.
  zh: 我将早期的 Mr.G 提示词整理为智能体技能，加入了词汇复习安排和基于错题的练习。
result:
  en: Learners can generate vocabulary cards, break down complex sentences, and revisit earlier mistakes.
  zh: 学习者可以生成词汇卡片、拆解复杂句，并复习之前的错题。
status:
  en: Both the original prompt collection and the packaged learn-eng skill are publicly available.
  zh: 原始提示词库和已打包的 learn-eng 技能均已公开。
preview: /assets/img/projects/learn-english-skill.webp
preview_alt:
  en: "Sample output from the English Learning Skill showing structured definition, pronunciation, etymological mnemonic, collocations, and usage notes for 'Cosmology'."
  zh: 英语学习 Skill 实际运行输出截图：展示 Cosmology 的释义、音标、词根助记、常见搭配与易混辨析。
resources:
  - { en: Agent skill, zh: 智能体技能, url: "https://github.com/gy-hou/learn-eng-skill" }
  - { en: Original Mr.G prompts, zh: Mr.G 原始提示词, url: "https://github.com/EmbraceAGI/Mr.G-Your-AI-English-all-language-Tutor" }
english_notes:
  en: Original prompt guide (English)
  zh: 早期提示词指南（英文原文）
importance: 3
category: tools-resources
card:
  id: english-learning-skill
  variant: tool
  title:
    en: English Learning Skill
    zh: 英语学习 Skill
  type:
    en: Learning tool
    zh: 学习工具
  status:
    en: Code available
    zh: 代码已公开
  description:
    en: Vocabulary mnemonics, sentence analysis, and bilingual explanations.
    zh: 词汇助记、句子分析与双语解释。
  selected_output:
    en: A reusable agent skill for English learners.
    zh: 面向英语学习者的可复用智能体技能。
  preview:
    kind: language-notes
  credit:
    en: "Original prompts: Mr.G"
    zh: "原始提示词：Mr.G"
    href: "https://github.com/EmbraceAGI/Mr.G-Your-AI-English-all-language-Tutor"
  links:
    - { kind: primary, en: View project, zh: 查看项目, href: /projects/learn-english-skill-for-agents/, external: false }
    - { kind: secondary, en: Code, zh: 代码, href: "https://github.com/gy-hou/learn-eng-skill", external: true }
---

## Abstract

This project presents a prompt-engineered framework for agent-assisted English learning. The design objective is to improve vocabulary retention efficiency through rapid mnemonic generation, sentence-level interpretation, and bilingual explanation pipelines. This guide describes the original prompt protocol.

## Community Contribution Protocol

The original guide invited ChatGPT Plus subscribers to share vocabulary lists generated with GPT-4 in the repository’s issues. Learners without access to GPT-4 could then use those lists.

## System Modules

| Module                        | Function                                              |
| ----------------------------- | ----------------------------------------------------- |
| Sentence Analyze (2024-04-06) | Structured analysis of sentence grammar and semantics |
| Chinese Version               | Chinese instructional prompt set                      |
| English Version               | English instructional prompt set                      |
| Result-EnglishVersion         | Output archive for English-mode responses             |
| Result-ChineseVersion         | Output archive for Chinese-mode responses             |
| Partial Result                | Demonstration subset for quick inspection             |

The demonstration output is designed for direct migration into spaced-repetition tools (e.g., Anki), where mnemonic variants can be reviewed as cards.

## Prerequisites and Usage Boundary

- Minimum learner level: A1 English proficiency.
- The original guide recommended GPT-4 for generating mnemonics and language explanations.
- If you do not have access to GPT-4, use the examples stored in `/GRE`, `/TOEFL`, and related folders.
- Avoid running GPT-4-specific prompts on lower-capability models when accuracy is critical.

## Quick Start

### I. What Is Mr.G?

Mr.G is a prompt series for English learning with three major functions:

- Automatic generation and switching of mnemonic strategies for hard vocabulary (targeting one-minute memorization cycles).
- Analysis of difficult vocabulary, sentences, and paragraphs.
- Repository-based restoration of mnemonic corpora for GRE, TOEFL, IELTS, and Duolingo-style preparation.

### II. Operational Procedure

1. Open the `/prompts` directory and select the prompt file aligned with your task.
2. Input target vocabulary, phrasal verbs, sentences, or short paragraphs.
3. Run the corresponding model variant:
   - Use prompts labeled for GPT-3.5 when operating on GPT-3.5.
   - Use `GPT3.5-API` versions when token conservation is required.
   - Use the GPT-4 prompts with GPT-4.
4. Export outputs to Anki, Notion, or Obsidian for long-term review and traceability.

### III. Extended Function

- `G-GPT4.md`: grouped-vocabulary processing workflow (updated).

## Recommended Note-Taking Stack

- Anki
- Notion
- Obsidian

These tools support structured storage, iterative review, and contribution back to the shared corpus.
