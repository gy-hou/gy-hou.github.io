---
layout: post
title: Where Agent Memory Systems Are Headed
title_zh: Agent 记忆系统的未来方向
date: 2026-04-07
body_language: en
original_only: true
description: A research assistant can remember every version of a search query and still run the wrong one. I use the leaked Claude Code build to examine how an agent carries decisions between sessions, revises stale notes, and hands work to another agent.
description_zh: 研究助手可能记住了每一版检索式，却选错该用的那一版。我结合 Claude Code 泄漏版中的调度工具、记忆架构和 Dream System，讨论如何传承决策、修订旧记录，以及向另一个智能体交接任务。
tags:
  - Agent Memory
  - Multi-Agent
categories:
  - Agents & Systems
featured: true
related_posts: false
toc:
  beginning: true
---

Imagine asking a research assistant to find papers on negotiation between language models. My first query, “agent negotiation,” also turns up work on human agents negotiating contracts. By the third revision, I have a query that gives me a useful set of papers. A month later, I ask the assistant to update the review. Which query will it run? If I broaden the review to include human negotiators, will it know which restriction to lift?

A context window can hold all three revisions and my reasons for making them, until that conversation falls out of context. A vector search can retrieve all three because they mean much the same thing. A file can preserve the exact query, but someone has to mark which version is current. Each approach solves part of the problem. I want an agent that can recover a decision, explain when it applies, and retire it when the evidence changes.

## Inside the leaked Claude Code runtime

In my OpenResource Wiki analysis of the leaked Claude Code build, I examined how task scheduling and durable memory share a runtime. A planner can divide work among agents. A worker can carry out a task, save its state, and leave another worker enough information to resume it. Background sessions, skills and plugins, and bridges to an IDE or a remote client extend where that work can happen. Permissions still matter at each handoff. Being able to resume a task says nothing by itself about which files the next worker should read.

### Workers, tasks, and scheduling

These are the tools identified in that analysis.

| Tool                                    | Role in the runtime                                            |
| --------------------------------------- | -------------------------------------------------------------- |
| `AgentTool`                             | Starts a worker for a delegated task.                          |
| `SendMessageTool`                       | Carries messages between agents.                               |
| `TeamCreateTool`, `TeamDeleteTool`      | Create or disband a team of workers.                           |
| `TaskCreateTool`, `TaskUpdateTool`      | Record a task and update its status as work progresses.        |
| `EnterPlanModeTool`, `ExitPlanModeTool` | Separate the planning stage from execution.                    |
| `EnterWorktreeTool`, `ExitWorktreeTool` | Let a worker use an isolated Git worktree for changes.         |
| `SleepTool`                             | Lets an active session wait until it has a reason to continue. |
| `CronCreateTool`                        | Registers a scheduled trigger.                                 |
| `RemoteTriggerTool`                     | Provides an entry point for an external event.                 |
| `SyntheticOutputTool`                   | Returns structured output that another component can consume.  |

The command interface exposes several of the same boundaries. `/tasks` surfaces work in progress, `/resume` returns to a saved session, and `/desktop` and `/mobile` point to cross-device handoffs. `/compact` condenses the current conversation. `/memory` gives the user an entry point to inspect memory. `/mcp` concerns connections to external tools.

### What the feature flags suggest

Names in a build can reveal a design under development. They cannot establish which features were enabled for a particular user. I read the reported flags as follows.

| Flag                       | Capability suggested by the name and surrounding analysis                                 |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `KAIROS`                   | A long-running assistant session.                                                         |
| `PROACTIVE`                | Work that can pause and resume on a trigger, in conjunction with `SleepTool`.             |
| `COORDINATOR_MODE`         | A coordinator that delegates work to other agents.                                        |
| `BG_SESSIONS`              | Sessions that continue in the background.                                                 |
| `KAIROS_GITHUB_WEBHOOKS`   | GitHub events, such as activity on a pull request, reaching the assistant.                |
| `BRIDGE_MODE` and `DAEMON` | A bridge for remote control and a process that can remain available between interactions. |

## How a decision reaches the next session

I distinguish four jobs in the memory architecture. **Working memory** holds the conversation and the latest tool results. **Compaction** summarizes a long conversation so the current task can continue within its context budget. **Extraction** identifies a fact, preference, or decision worth keeping. **Persistence and sharing** give that record a durable home and, where policy permits, make it available to a later session or another worker.

{% include agent_memory_architecture.liquid %}

The module names in the analysis help explain how those jobs fit together.

| Component                | Responsibility                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `context.ts`             | Assembles system and user context for a session. The recall path scans note headers, selects relevant records, and can prefetch and deduplicate attachments before injection. |
| `compact/`               | Decides when to shorten an active context and preserves the state needed to continue the task.                                                                                |
| `extractMemories/`       | Extracts reusable notes from interactions. A turn boundary gives the runtime an opportunity to consider what is worth retaining.                                              |
| `memdir/`                | Manages the location of persistent memory. A short `MEMORY.md` index can point readers towards more detailed topic files.                                                     |
| `teamMemorySync/`        | Suggests a route for synchronizing selected records within a team.                                                                                                            |
| `remoteManagedSettings/` | Concerns remotely managed settings, a separate consideration from which memories a team may share.                                                                            |

The user-facing memory command and settings controls give the operator a way to inspect and configure this machinery. For a research assistant, I would want to use that interface to examine a saved exclusion rule and correct its scope.

## Following one query through the memory pipeline

Suppose today's search produces a useful batch of papers. While I screen them, the current session can use tool results and corrections directly. If the conversation gets long, a compacted note such as “three queries tested, first batch screened” is enough to resume the afternoon's work. Six weeks later, I need the exact query, the scope of the review, and the reason for the exclusion. Those details belong in an extracted record.

{% include agent_memory_pipeline.liquid %}

Once stored, the record can be recalled when a later session builds its context. The index helps the assistant find the relevant topic file without rereading the whole archive. A second worker might receive the same record through team synchronization if the project allows that sharing. A private preference can stay local. This feedback path explains why the quality of yesterday's note affects tomorrow's first tool call.

## What the Dream System adds

The part of the analysis called the **Dream System** concerns upkeep between interactions. I read it as a four-stage maintenance pass.

1. **Survey.** Inspect the index and identify entries that overlap, conflict, or have grown too broad.
2. **Gather.** Revisit the sessions or records that give those entries their meaning. A more recent instruction may apply to just one project.
3. **Consolidate.** Merge genuine duplicates, reconcile corrections, and preserve the reason a decision changed.
4. **Prune.** Shorten the working index and retire stale entries so that an old instruction does not keep resurfacing.

Maintenance has its own rules and task state. In my reading, the value of “self-improvement” here is observable in the next session. With a corrected note, the same model can make a better choice. For example, two independent screening sessions may yield the same exclusion rule. One record can serve both. If I later broaden the review to include human negotiators, the old rule should cease to be the default while the original review remains reproducible.

## What happens when another worker takes over?

A weekly literature update brings four parts of the runtime into view.

| Part            | What it contributes to the update                                                                                           |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Task management | A scheduler starts the update, delegates screening, and records where work stopped. A later session can resume it.          |
| Memory          | The worker retrieves the last validated query. New decisions can be extracted, compacted, stored, or shared as appropriate. |
| Tools           | The search tool retrieves papers. A reference manager records their bibliographic details.                                  |
| Control         | Permissions determine which sources the worker can read, which records it may change, and where an output can be shared.    |

A scheduler can run perfectly on time and still repeat last week's mistake if the worker loads a superseded query. This is the practical reason to design task state and memory together.

For a research assistant such as **TrendR**, I would keep the search queries that found relevant work and the reasons particular papers deserved priority. I would also retain the classification scheme that survived several reviews, the verification rules that caught recurring errors, and preferences specific to the current project. For instance, a rule to check a citation against the paper can travel across projects. A decision to include only simulated negotiations belongs to one review.

## Hot, warm, and cold memory

My prediction is that agent memory will develop tiers much like a database. The active query and the last screening decision belong in **hot memory** while the review is under way. A classification scheme I reuse across projects belongs in **warm memory**. The original queries and screening results can move to **cold storage**, where I can still reconstruct how a review selected its papers.

Those tiers need a form of **garbage collection**. Duplicate notes can be merged. Obsolete rules can leave the retrieval index. When the research record calls for it, a superseded decision can keep its date and rationale. A month later, I would ask the assistant which query we should run today. Then I would ask why we used a different one in April. I would trust an assistant that could answer both.
