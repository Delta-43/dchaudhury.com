---
title: MTG Azor
order: 1
dates: Jul 2026 – present
summary: "A self-hosted AI agent that answers Magic: The Gathering rules questions and checks every citation against its sources."
role: My own project. I designed and built it.
languages: [TypeScript, Python]
stack: [Docker, retrieval-augmented generation, tool calling]
demo:
  href: https://azor.delta43.net
  note: The live web app.
code:
  href: https://github.com/Delta-43/mtg-rules-agent
  note: The server that writes the answers. Licensed AGPL-3.0.
---

- The agent chooses between the Comprehensive Rules (retrieval-augmented generation), live Scryfall card data, official rulings and web search. Then it verifies every citation against the tool results.
- A streaming web app and a Discord bot (`/judge`) share one API.
- Runs on local models or hosted providers.
