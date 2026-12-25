---
title: "Moving local AI work off my laptop with a rented InstaBox GPU"
publishDate: "2026-12-24"
image: "../../assets/blog/moving-local-ai-work-to-a-cloud-gpu-cover.png"
imageAlt: "Cover schematic of local tools reaching a rented InstaBox L4 GPU through an SSH tunnel on port 11434"
tags:
  - "AI"
  - "Cloud"
  - "Developer Tools"
metaTitle: "Moving local AI work to InstaBox"
metaDescription: "Move a local AI model from your laptop to an InstaBox GPU, keep tools on localhost, run batch jobs, and know when to leave work at home."
---

If you run AI models on your own machine, you know what happens when one is too big for it. The fans come on, memory fills up, your editor stutters and the next job waits for this one. You can buy a bigger laptop, or you can rent a bigger computer for the hour you need it.

I'm a [front-end developer](/about) applying to InstaBox's ambassador programme, and this post is my answer to its three questions. I'm not an ambassador. I haven't run this demo yet either, so read it as a plan you can follow. The commands and prices come from the [InstaBox docs](https://instabox.sh/docs) and were correct on 25 December 2026.

## What would my first InstaBox demo look like?

I'd take a model that struggles on a laptop, run it on a rented NVIDIA L4, and keep every tool pointed at `localhost`. Then I'd give the same machine a batch job so the laptop can do something else.

![Two setups. In the first, your tools and the model both run on the laptop. In the second, your tools stay on the laptop and reach the model on a rented GPU through an SSH tunnel on localhost port 11434](../../assets/blog/moving-local-ai-work-to-a-cloud-gpu-diagram.png)

GPU machines need a paid plan. The cheapest is Pro at $20 a month, which includes $20 of usage credit.

**Start the machine.**

```bash
npx instabox@latest
instabox create --name llm --gpu l4 --auto-suspend 10m
instabox max-run llm 120
instabox exec llm -- nvidia-smi
```

The first command signs you in, installs the CLI and adds InstaBox skills to your coding agents. `--auto-suspend` pauses the machine after ten idle minutes. `max-run` pauses it after two hours whether it's busy or not, which is my protection against forgetting about it.

**Install Ollama on it.**

I use the manual Linux install from the [Ollama docs](https://docs.ollama.com/linux). It doesn't set up a system service, so models download to your home directory, which is on the machine's large `/data` disk.

```bash
instabox exec llm --timeout 600 -- 'sudo apt-get update && sudo apt-get install -y zstd'
instabox exec llm --timeout 600 -- 'curl -fsSL https://ollama.com/download/ollama-linux-amd64.tar.zst | sudo tar --zstd -xf - -C /usr'
instabox exec --background llm -- ollama serve
instabox exec llm --timeout 600 -- ollama pull qwen3:14b
```

The quotes matter. Without them the pipe runs on your laptop instead of the rented machine.

**Point your laptop at it.**

Quit any local Ollama first so the port is free, then open the tunnel and leave it running:

```bash
instabox port-forward llm 11434
```

In another terminal, the request you'd send to a local model works unchanged:

```bash
curl http://localhost:11434/api/generate -d '{
  "model": "qwen3:14b",
  "prompt": "Explain what an SSH tunnel does in two sentences.",
  "stream": false
}'
```

Editors and scripts that talk to Ollama on `localhost:11434` don't need to know anything moved. There's no public URL, which matters because Ollama's API has no password on it.

**Hand it a batch job.**

This is the part that fixes the queue. Say you have a folder of meeting notes to summarise. Save this as `summarise.sh`:

```bash title="summarise.sh"
#!/usr/bin/env bash
set -euo pipefail
mkdir -p out

for file in notes/*.txt; do
  name=$(basename "$file" .txt)
  ollama run qwen3:14b --think=false --nowordwrap \
    "Summarise the text above in five bullet points." < "$file" > "out/$name.md"
  echo "done: $name"
done
```

Copy it up with the `notes` folder, start it in the background and follow the log. Inside a git repository, pushing a folder skips untracked files unless you add `--all`.

```bash
instabox push llm summarise.sh
instabox push llm notes --all
instabox exec --background llm -- bash summarise.sh
instabox jobs ls llm
instabox jobs logs llm <job-id> -f
```

The job runs on the rented machine, not in your terminal, so you can close the laptop lid. If it reaches the two hour limit the machine pauses, and `instabox resume llm` picks it up. When it finishes, fetch the results and pause the machine:

```bash
instabox pull llm /data/home/out
instabox suspend llm
```

Here is roughly how the two terminals would look. It's a drawing I made, not output from a real run.

![Mock-up of two laptop terminals: one holds the port-forward tunnel open, the other sends a request to localhost and then follows a batch job summarising three text files](../../assets/blog/moving-local-ai-work-to-a-cloud-gpu-mock.png)

## Which features would I use, and why?

**GPU machines billed by the second.** An L4 with its share of CPU and memory is $0.765 an hour. A T4 is $0.572, and there are bigger cards up to an H100 at $3.68. You pick the card for the job instead of owning one card for everything.

**Port forwarding.** The model runs somewhere else and your tools keep the same address for it, so there's no client code to edit and no public endpoint to secure.

**Background jobs.** A plain `exec` is stopped after 60 seconds by default, and you can raise that to ten minutes at most. A background job has no time limit of its own and you can read its log later.

**Pause and a maximum run time.** A paused GPU machine holds no GPU, so you pay only for its disk. I'd still run `instabox suspend` by hand when I finish. I haven't checked whether an idle `ollama serve` job counts as activity, so I wouldn't rely on the ten minute pause alone.

**Snapshots.** Installing Ollama and downloading a model is a one-off. Save the result and start the next machine from it. If you've paused `llm`, resume it first:

```bash
instabox snapshot save llm --name ollama-base --restart
instabox create --name batch --snapshot ollama-base --queue
```

`--restart` is needed because a running GPU machine can't be saved live, so it stops, saves and starts again. Start `ollama serve` again afterwards, and on the new machine too. `--queue` waits in line if every L4 is taken, where the command would otherwise fail. Watch the disk: a GPU machine comes with 200 GiB, which is all of Pro's included storage, so a second one costs an extra $0.08 per GiB a month until you delete it.

When you're finished for good, delete both with `instabox rm llm` and `instabox rm batch`. Disks are counted until a machine is deleted.

## What would my audience learn from it?

How to move one slow or noisy piece of AI work off their own computer without rebuilding their setup. The pattern is small enough to copy: rent the machine, install the tool, forward the port, run the job, fetch the files, switch it off. Swap Ollama for another server and the steps stay the same.

They'd also learn what it costs before spending anything. At $0.765 an hour, two hours a day for twenty working days is 40 hours, or $30.60 of usage. On Pro the first $20 comes out of the included credit, so that month's bill would be about $30.60, made up of the $20 plan and $10.60 of usage. The same machine left running for a 730 hour month would use about $558. That is arithmetic on list prices, and egress or extra disk would be on top.

And they'd learn when not to bother.

**Move the work when.**

The model doesn't fit in your memory, or only fits if you close everything else. A job runs long enough that you're waiting on it, or the next job is. You want to try a bigger model before you buy hardware for it. Several machines from one snapshot would get through the work sooner than one laptop.

**Keep it local when.**

A small model already answers fast enough and you use it in short bursts. The data isn't allowed to leave your machine, because a rented GPU is someone else's computer and a private tunnel doesn't change that. Check your contract and the provider's terms first. You're often offline. Uploading the files would take longer than processing them. You only need answers from a hosted model, in which case an API is simpler than running your own.

On privacy and cost, the hardware you already own wins. My rule would be to start local and rent a machine only for the job that no longer fits.
