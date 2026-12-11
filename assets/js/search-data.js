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
  },{id: "nav-blog",
          title: "blog",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/blog/";
          },
        },{id: "nav-publications",
          title: "Publications",
          description: "Research on AI agents, government guidance funds, and industrial investment funds.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/publications/";
          },
        },{id: "nav-projects",
          title: "Projects",
          description: "Workshop contributions, independent study projects, and tools, skills, and prompts for AI agents.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/projects/";
          },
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
    },{ id: "projects-learn-english-skill-for-agents", title: "learn-english skill for agents", description:
    "Vocabulary mnemonics, sentence analysis, and bilingual explanations for English learners.", titleZh: "面向智能体的英语学习技能", descriptionZh: "为英语学习者提供词汇助记、长难句解析和双语讲解。",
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
    },{ id: "projects-waic-2026-agent-skill-competition", title: "WAIC 2026 Agent Skill Competition", description:
    "One-click Knowledge Base Skill, a reusable knowledge-base skill for AI agents.", titleZh: "WAIC 2026 智能体技能竞赛", descriptionZh: "One-click Knowledge Base Skill，一项可供 AI 智能体重复使用的知识库技能。",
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
