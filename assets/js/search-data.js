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
        },{id: "news-i-will-be-attending-neurips-2026-in-sydney-and-welcome-discussions-and-potential-research-collaborations",
          title: 'I will be attending NeurIPS 2026 in Sydney and welcome discussions and potential...',
          description: "",
          section: "News",},{id: "projects-glee-agent-competition",
          title: 'GLEE Agent Competition',
          description: "Bargaining agents for the GLEE Competition at the NeurIPS 2026 IAB Workshop.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/glee-agent/";
            },},{id: "projects-learn-english-skill-for-agents",
          title: 'learn-english skill for agents',
          description: "Vocabulary mnemonics, sentence analysis, and bilingual explanations for English learners.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/learn-english-skill-for-agents/";
            },},{id: "projects-openresource-wiki",
          title: 'OpenResource Wiki',
          description: "An open knowledge base for AI tools, prompts, and agent skills, developed from material shared on Xiaohongshu.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/openresource-wiki/";
            },},{id: "projects-trendr",
          title: 'TrendR',
          description: "An agent workflow for literature review, trend monitoring, and organising research notes in Obsidian.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/trendr/";
            },},{id: "projects-waic-2026-agent-skill-competition",
          title: 'WAIC 2026 Agent Skill Competition',
          description: "One-click Knowledge Base Skill, a reusable knowledge-base skill for AI agents.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/waic-agent-skill/";
            },},{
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
