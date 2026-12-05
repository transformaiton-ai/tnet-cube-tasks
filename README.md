# TNet-Cube-Tasks

**Make a cube. Drag it into today. Give yourself another 15 minutes when you need them.**

A free desktop task board with ALO. When a call runs long, the rest of your day follows. Protect school pickup and your work splits around it. From [Transformaiton.net](https://www.transformaiton.net/tools).

![TNet-Cube-Tasks with ALO](docs/screenshot.png)

[Watch a cube move into today](docs/TNet-Cube-Tasks-demo.mp4)

## Install

Paste this into Claude Code, Codex or another coding assistant with local terminal access.

```
Setup github.com/transformaiton-ai/tnet-cube-tasks
```

Already downloaded the ZIP? Extract it and open the folder in your assistant. Ask it to follow [AGENTS.md](AGENTS.md). You can also run the installer from that folder yourself.

- **Windows** — `powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1`
- **macOS or Linux** — `bash install.sh`

Setup downloads the shared Electron runtime on first use, verifies its checksum, creates a shortcut and opens the app. You need an internet connection for the initial download. Linux needs a graphical desktop with the usual Electron libraries.

**Try it immediately** by opening TNet-Cube-Tasks.html in a desktop browser. This edition keeps a separate plan in that browser. Keep the file at the same path. The AI command line works with the installed desktop edition.

## Your first minute

1. Drag **Record a demo** from My cubes to the timeline. Watch the times on the right. A new cube joins the queue after the last flexible task, filling available time before future repeats. Click **Today →** for the same result.
2. Drag a block up or down. Pull its lower edge to change its length. Each step is 15 minutes. Drag by the six dots over another flexible block to swap their positions. Escape cancels a drag. Undo reverses the last change.
3. Select **+15 min** twice and watch how the remaining work moves. Dark blue means a repeat. A lock means the time is protected. Resizing or moving it changes this occurrence. Edit the cube to change its whole series.
4. Click **Complete** to bring the next flexible task forward. Choose **Add gap** to insert a break and drag either edge to change its length. Use **Set start time** for a precise minute.
5. Click **Clear samples** in the right column. Set working hours and a default gap at the top. Midnight as an end time means the end of today. Changes that would overflow your working hours are refused.
6. Use **New cube** for a thumbnail, checklist, project, due date and repeat days. Dictate saves a spoken title in browsers that provide speech recognition. You can also use system dictation in the title field.
7. Use **Tasks** to find your projects, view a list, restore completed cubes and check tomorrow. In the timeline, arrow keys move a focused block and Shift plus an arrow resizes it.

## An example with school pickup

Make a time-sensitive repeat from 3 to 4 PM. Set a one-hour cube to 2:30 PM. You get 30 minutes before pickup and 30 minutes afterward. Both blocks belong to one task. Move a one-time task to tomorrow and it keeps its time when possible. A conflicting repeat takes priority.

**Auto arrange** tries to fit available cubes around scheduled work. Adjust its weighted preferences in Settings. Priority and duration categories overlap. Percentages guide selection and the actual mix depends on the cubes that fit. Alerts need the app running and device permissions. Countdown alerts apply to each segment.

## Work with your AI assistant

Use a local assistant with Node.js 22 or later and permission to work in your home folder. It can read [the instructions](skills/tnet-cube-tasks/SKILL.md) and use the installed CLI. Try asking it to “Add a two-hour LinkedIn cube every day at 10 AM” or “My recording ran late. Give it 30 more minutes and show me where my next call lands.”

The assistant interprets the request under your existing account and usage limits. The app has no AI key or built-in paid model. A chat without local tool access cannot write to the plan. For use across projects see [assistant setup](docs/assistant.md).

## Privacy and removal

Desktop data lives in `~/.tnet-cube-tasks/tasks.json`. Export JSON from Settings for a snapshot. Keep it private. The app has no analytics. Your assistant can see the data you let it read. Browser dictation may send speech to its provider. Use typed entry to avoid that. Use images you have rights to share.

Run `bash install.sh --uninstall` or `powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -Uninstall` from the extracted folder. Your desktop plan remains on disk. Browser data stays in that browser.

## Development

Run `node --test` from the repository root. Run `node build.mjs` after changing the UI to regenerate the portable HTML. For browser regression tests install Python Playwright and its Chromium browser, then run `python tests/browser.py`. Set CHROME to use a local Chromium executable. See [validation notes](docs/validation.md).

## About

Explore [more Transformaiton tools](https://www.transformaiton.net/tools) and [AdvertiseRobot](https://advertiserobot.com). Code uses the [MIT license](LICENSE). ALO and Transformaiton branding belong to Transformaiton.
