# TNet-Cube-Tasks

**Drag a cube into Today. Let your schedule move when life does.**

A free desktop task board with ALO from [Transformaiton.net](https://www.transformaiton.net/tools/tnet-cubetasks). Choose your work in Tasks, then organize it in Plan my day.

![The Tasks board with Today above the two buckets](docs/screenshot.png)

## Install

Paste this into Claude Code, Codex, Cursor, Gemini CLI or another coding assistant with local terminal access.

```
Setup github.com/transformaiton-ai/tnet-cube-tasks
```

Your assistant follows [AGENTS.md](AGENTS.md), downloads the app, creates a desktop shortcut and opens it. For future releases, use **UPDATE TO LATEST** beside Help.

**Windows** · PowerShell

```powershell
irm https://raw.githubusercontent.com/transformaiton-ai/tnet-cube-tasks/main/install.ps1 | iex
```

**macOS and Linux** · Terminal

```sh
curl -fsSL https://raw.githubusercontent.com/transformaiton-ai/tnet-cube-tasks/main/install.sh | bash
```

Prefer to inspect the files first? [Download the ZIP](https://github.com/transformaiton-ai/tnet-cube-tasks/archive/refs/heads/main.zip), extract it and double-click **Setup-Windows.cmd** on Windows or run **bash install.sh** on macOS and Linux. For a quick trial, open TNet-Cube-Tasks.html in your browser. The browser edition keeps its own separate plan.

## How it works

Click **+** between the buckets. Add a title and duration, then drag your cube into **Today**. Open **Plan my day** to choose a start time. A yellow outline marks your selection. The red line marks the current minute.

![Drag a cube into Today and extend a task around a locked appointment](docs/demo.gif)

### From the bucket to the timeline

![The selected cube with a yellow outline, ALO countdown and live timeline](docs/plan.png)

1. **Choose today’s work** — Drag cubes from the bucket into Today. In Plan my day, only unscheduled cubes wait on the left. Drag one onto the timeline or back to the left to free its slot.
2. **Plan from now** — Auto arrange starts at the current minute or when working hours begin. Manual drops can use earlier slots.
3. **Auto arrange** — Reorder the work you picked for today using priority and duration preferences.
4. **Protect appointments** — Lock a repeat so an extended meeting can’t move school pickup.
5. **Split around a lock** — A one-hour task at 2:30 PM pauses for a 3–4 PM appointment and resumes at 4 PM.
6. **Move to Now** — Select a cube and bring it forward. Flexible work moves out of its way.
7. **Resize in quarter hours** — Pull a block’s lower edge to add or remove 15 minutes.
8. **Swap two blocks** — Shift-drag to swap blocks. Drag flexible tasks anywhere in working hours, including earlier today. Auto arrange starts from now.
9. **Take a break** — Add a break after a task and drag either edge to adjust its length.
10. **Set an exact gap** — Leave ten minutes between tasks, even on a 15-minute grid.

### When the day changes

![A newsletter split around a locked school pickup](docs/split.png)

11. **Choose work hours** — Set the start and end of your day. A warning tells you if the plan won’t fit.
12. **Follow the clock** — The timeline opens near the present and marks the current minute in red.
13. **Stay focused** — See the active task and its remaining minutes beside ALO.
14. **Extend a task** — Click +15 min as often as needed. Later tasks follow along.
15. **Finish early** — Complete the active cube to bring the next task forward.
16. **Set repeat days** — Look for the repeat arrows on cubes and timeline blocks. Drag a flexible repeat to move it just for today. Edit the repeat rule to change a locked time.
17. **Move work to tomorrow** — Carry a one-time cube forward and avoid tomorrow’s scheduled repeats.
18. **Catch unfinished tasks** — Yesterday’s unfinished one-time cubes return to the bucket automatically.
19. **Filter the bucket** — Switch between All tasks, Tomorrow and This week. Filter by project. In the cube editor, open Project to choose or create a project. Click × to remove a project, then move its tasks to Personal or delete them. Personal is always available.
20. **Read priority and duration at a glance** — Low is light cream, Medium is blue and High is charcoal. Change the three colors in Settings. Each choice applies everywhere, including existing cubes. Choose 15 min, 30 min, 1 hr, 2 hrs or 4 hrs. In Settings, choose an increasing cube width for each duration. Other durations keep their exact times.

### Make the board yours

21. **Zoom your cubes** — The app opens maximized. Use Narrow or Wide to change the layout. Use the magnifiers to zoom the board and A− or A+ to change just the cube text.
22. **Recognize a task at a glance** — Attach a picture and preview it before saving.
23. **Capture a spoken title** — Use the microphone with Windows voice typing or a compatible browser. Review the text before saving.
24. **Break work into steps** — Paste a paragraph or press Enter to add lines inside a step. Click **Add step** for another checkbox. Check each step there or in Plan my day. The last check saves the task and moves it to Completed. Repeating cubes start fresh each day.
25. **Clear today safely** — Return tasks to the bucket without deleting them. Repeat rules stay intact.
26. **Undo a change** — Recover a cube after an accidental drop, completion or deletion.
27. **Celebrate with ALO** — Watch ALO glide across the screen with fireworks and a short tune. Music can be muted.
28. **Get a warning** — ALO brings an alarm clock at the start and end, with a ten-second countdown. The speaker icon mutes an individual task. When two tasks touch, only the ending chime plays. Keep the app open.
29. **Review completed work** — Collect finished cubes in their own small bucket and restore one when needed.
30. **Ask your assistant** — A local coding assistant can add repeats, resize tasks and arrange today through the desktop CLI.

## Updates

In the installed desktop app, click **UPDATE TO LATEST** beside Help. Version 1.2.0 calls this button **UPDATE**. Click it once to get the new version. The button turns yellow when a newer version is available. Choose **Update and restart** or **Later**. Finish any active work before restarting.

The installed app checks its public GitHub version on startup and once a day while open. No task content, usage history, scan results or account credentials are sent to GitHub. It downloads app files from one commit and checks their Git blob hashes before replacing the installed copy. Local user data stays in place. The previous app files remain under `~/.transformaiton/updates` for recovery.

Already using an older version without the button? Run the setup command above once. Repeat setup if the shared Electron runtime changes. Browser previews and source checkouts cannot replace local desktop files.

## Privacy

The desktop plan stays in `~/.tnet-cube-tasks/tasks.json`. The browser version uses local storage. Export a JSON snapshot from Settings. There is no analytics service or TNet login. Optional dictation may send speech to your operating system or browser provider. Assistants can read information you give them permission to access.

## Requirements

- Windows, macOS or Linux with a desktop environment. The first installation downloads and verifies the shared Electron runtime.
- Optional assistant commands require Node.js 22+ and a compatible local host. See [assistant setup](docs/assistant.md). Ask it to “Add a two-hour LinkedIn cube for 10 AM every weekday.” The assistant uses its own account and limits. No app API key is required.
- Keep the app open for alerts. Speech recognition and system notifications depend on device permissions and platform support.

## Uninstall

From the extracted repository run `bash install.sh --uninstall` or `powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -Uninstall`. The local plan is retained.

## For developers

Run `node --test`, then `node build.mjs` to rebuild the browser edition. Install Python Playwright and Chromium for `python tests/browser.py`. Set CHROME to use an existing Chromium executable. Change the files under app/ and rebuild after editing.

## About

Explore [more free TNet tools](https://www.transformaiton.net/tools) or meet the marketing team at [AdvertiseRobot.com](https://advertiserobot.com). Code is [MIT licensed](LICENSE). Transformaiton retains its branding and ALO artwork. Included fonts have their own license files.
