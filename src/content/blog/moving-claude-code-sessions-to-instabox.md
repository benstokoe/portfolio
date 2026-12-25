---
title: "Moving long Claude Code sessions to InstaBox with T3 Code"
publishDate: "2026-12-24"
image: "../../assets/blog/moving-claude-code-sessions-to-instabox-cover.png"
imageAlt: "Cover schematic of an asleep laptop and phone client connected to an InstaBox server running T3 Code sessions"
tags:
  - "Claude Code"
  - "T3 Code"
  - "Cloud"
metaTitle: "Claude Code on InstaBox with T3 Code"
metaDescription: "Run T3 Code on an InstaBox machine so Claude Code threads keep working when your laptop sleeps, and know what cannot move."
---

T3 Code is an open source app by T3 Tools that puts a single interface on Claude Code, Codex and other coding agents. It is a control plane, not an agent: the agents are the CLIs you are already signed in to. The key detail for moving compute is where its server runs. If the server runs on your laptop, the agents run on your laptop too. When the lid closes, they stop.

I'm applying to InstaBox's ambassador programme and have not run this setup. The details here come from the [T3 Code docs](https://github.com/pingdotgg/t3code) and the [InstaBox T3 Code page](https://instabox.sh/docs/use-cases/ade/t3-code), correct on 25 December 2026.

## What the demo shows

One InstaBox Linux machine runs the T3 Code server. T3 Code on my laptop and phone connect to it as an environment. A Claude Code thread started there keeps running while my laptop sleeps, and I approve the next step from the phone.

![Two setups. On the left the T3 Code server, Claude Code and the threads sit on the laptop, so closing it stops the work. On the right they sit on an InstaBox machine, and the laptop and phone are clients watching the same threads](../../assets/blog/moving-claude-code-sessions-to-instabox-diagram.png)

There are two parts to moving this: starting the server on the machine, and being honest about which sessions come with you.

### Create the machine and pair T3 Code

The `t3` template comes with the server running and agents work in `/data/workspace`. The default machine size of 4 vCPUs and 8 GiB is enough for text agents.

```bash
instabox create --name t3-dev --template t3
```

Sign the agent CLIs in on the machine, from a shell inside it:

```bash
instabox ssh t3-dev
claude auth login
codex login
exit
```

In the InstaBox dashboard, open the machine, choose **Integrations → T3 Code** and select **Get pairing link**. T3 Code asks you to confirm the machine as an environment. After that, **Settings → Environments** shows it as connected and the project lives on the machine.

If you prefer the CLI, the documented route is two commands that make a pairing code and publish the server's port. It needs `jq` on your laptop. The pairing code works once, for five minutes, for whoever opens the link first.

```bash
code=$(instabox exec t3-dev -- sh -c 't3 pair --base-dir "$HOME/.t3-instabox/$(cat /etc/machine-id)" --label "Instabox client"' | sed -n 's/^Token: //p')
url=$(instabox port publish t3-dev 3774 --json | jq -r .url)
open "t3code://pair?$(jq -rn --arg u "$url/pair#token=$code" '"pairingUrl=" + ($u|@uri)')"
```

T3 Code on the desktop shows the machine in its environment list. Desktop, web and phone are all clients of the same server, so a thread started at the desk is the same thread on the phone.

### What cannot move

This is the part to get right before relying on it. A started thread belongs to the environment that owns its files, provider session and conversation history. Its Claude Code session lives on the disk of the machine running the server. There is no drag of a live session from your laptop to the machine, and I haven't tried the newer cross-machine move work in T3 Code, so I wouldn't plan around it.

The practical handoff is to finish the local session, commit and push the work, open the repository on the machine, and start the next thread there with a short note about what the previous one decided. That loses the native Claude conversation, but it keeps the code and the reasoning you wrote down.

For the same reason, don't snapshot a machine after signing in to Claude if you share the snapshot. The login is a credential. Delete the machine when the work is done.

## Which features matter

The `t3` template is the main one. It turns the "server plus agent CLIs" setup into one create command, and agents work in `/data/workspace`. Other InstaBox templates have the tools but not the T3 server running.

Pairing over a published port is the second. A pairing link is a one-time code, not a permanent password, and the environment shows up beside your laptop in T3 Code. Removing it in **Settings → Environments** unpairs it.

The machine's auto-pause fits the T3 Code model. The InstaBox docs say the machine stays awake while T3 Code is connected and wakes when it reconnects. I haven't verified what counts as connected for a long idle thread, so I'd still check the machine's state before relying on an overnight run.

## What the reader learns

Where agent work actually runs, and why the computer running T3 Code's server is the one doing the work. Once that clicks, moving it becomes a create command and a pairing link.

They also learn what a move cannot carry: the provider's own session state, and anything tied to the old machine's disk. Keeping the code in git and a short decision note in the next thread's first message is the part that survives a migration.

The cost is small for a text agent. The instance is billed by the second while it runs, and it can pause when idle. That is the trade: a few cents an hour and a pairing link, to keep Claude Code moving while the laptop is shut.
