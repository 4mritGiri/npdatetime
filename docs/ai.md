---
title: Use npdatetime with AI assistants
description: A prompt and an llms.txt guide so that an AI assistant adds Nepali date fields correctly.
---

# AI assistants

Assistants often invent options or write their own BS month tables, which are wrong. Give them the facts instead.

## With a prompt

1. Open the [playground](/npdatetime/playground/) and choose your settings.
2. Under "Copy the settings" choose **AI prompt**, and copy it.
3. Paste it into your assistant, in your project.

## With the guide

[`llms.txt`](llms.txt) has the rules, every option with its Django name, and examples. Add a line such as this to
`CLAUDE.md`, `AGENTS.md` or the rules file of your editor:

```text
For Nepali (BS) dates use npdatetime. Read https://4mritgiri.github.io/npdatetime/llms.txt before writing code for it.
```

## Check the result

Choose a date in the finished form and look at what the server receives. It should be `YYYY-MM-DD` in the calendar
you asked for.
