// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-about",
    title: "about",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-publications",
          title: "Publications",
          description: "Research on AI agents, strategic interaction, and finance.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/publications/";
          },
        },{id: "nav-projects",
          title: "Projects",
          description: "Research systems, agent tools, and open resources I build.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/projects/";
          },
        },{id: "nav-notes",
          title: "Notes",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/notes/index.html";
          },
        },{ id: "inline_news-founded-agent-ecology-lab", title: "Founded Agent Ecology Lab", description:
    "", titleZh: "成立 Agent Ecology Lab", descriptionZh: null,
    section: "News",
    handler: () => { window.location.href = "/news/#inline-news-agent-ecology-lab-2026"; },
    },{ id: "inline_news-neurips-2026-in-sydney", title: "NeurIPS 2026 in Sydney", description:
    "", titleZh: "悉尼 NeurIPS 2026", descriptionZh: null,
    section: "News",
    handler: () => { window.location.href = "/news/#inline-news-neurips-sydney-2026"; },
    },{ id: "inline_news-contributed-talk-at-the-aaai-2027-loyal-agents-workshop", title: "Contributed Talk at the AAAI 2027 Loyal Agents Workshop", description:
    "", titleZh: "AAAI 2027 忠诚智能体工作坊报告", descriptionZh: null,
    section: "News",
    handler: () => { window.location.href = "/news/#inline-news-loyal-agents-aaai-2027"; },
    },{ id: "projects-glee-agent-competition", title: "GLEE Agent Competition", description:
    "Bargaining agents for the GLEE Competition at the NeurIPS 2026 IAB Workshop.", titleZh: "GLEE 智能体竞赛", descriptionZh: "为 NeurIPS 2026 IAB 工作坊的 GLEE 竞赛开发谈判智能体。",
    section: "Projects",
    handler: () => { window.location.href = "/projects/glee-agent/"; },
    },{ id: "projects-english-learning-skill", title: "English Learning Skill", description:
    "Vocabulary mnemonics, sentence analysis, and bilingual explanations for English learners.", titleZh: "英语学习 Skill", descriptionZh: "为英语学习者提供词汇助记、长难句解析和双语讲解。",
    section: "Projects",
    handler: () => { window.location.href = "/projects/learn-english-skill-for-agents/"; },
    },{ id: "projects-openresource-wiki", title: "OpenResource Wiki", description:
    "An open knowledge base for AI tools, prompts, and agent skills, developed from material shared on Xiaohongshu.", titleZh: "OpenResource Wiki 开放资源库", descriptionZh: "从小红书分享发展而来的开放知识库，收录 AI 工具、提示词和智能体技能。",
    section: "Projects",
    handler: () => { window.location.href = "/projects/openresource-wiki/"; },
    },{ id: "projects-trendr", title: "TrendR", description:
    "An agent workflow for literature review, trend monitoring, and organising research notes in Obsidian.", titleZh: "TrendR", descriptionZh: "面向文献综述、趋势追踪与 Obsidian 研究笔记整理的智能体工作流。",
    section: "Projects",
    handler: () => { window.location.href = "/projects/trendr/"; },
    },{ id: "projects-one-click-knowledge-base", title: "One-click Knowledge Base", description:
    "A reusable knowledge-base skill for AI agents, developed for the WAIC 2026 Agent Skill Competition.", titleZh: "一键知识库 Skill", descriptionZh: "面向 AI 智能体的可复用知识库技能（WAIC 2026 智能体技能竞赛参赛作品）。",
    section: "Projects",
    handler: () => { window.location.href = "/projects/waic-agent-skill/"; },
    },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
