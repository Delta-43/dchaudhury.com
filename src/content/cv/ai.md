---
label: AI
order: 2
title: AI engineer
description: CV of Debadeep Chaudhury, AI engineer in Warsaw. Tool-calling AI agents with retrieval-augmented generation, evaluation and monitoring, plus 5 years of machine learning and research programming.
summary: Scientist turned AI engineer. I build and run AI agents that real people use, with evaluation and monitoring in place. Before that, I spent 5 years on research programming as a bioinformatician, including machine-learning models on sequencing data.
pdf: DChaudhury_CV_AI.pdf
---

## Experience

### Independent Software Developer

Warsaw · Jan 2026 – present

My own projects, alongside the 42 Warsaw core curriculum.

- **MTG Azor:** a self-hosted, tool-calling AI agent that answers Magic: The Gathering rules questions, used by 10+ players. It chooses between retrieval-augmented generation over the Comprehensive Rules in a ChromaDB vector store, live card data, official rulings and web search, and checks every citation against its tool results before it answers. One API serves a streaming web app and a Discord bot, on local models or hosted providers. TypeScript, Python, Docker.
- **Evaluating and running Azor:** answer checks run the real agent against cases with expected tools and cited rules (98 of 98 pass, median 4.6 s on staging), plus a 29-question docket of rare rules interactions. In production it has Prometheus SLO alerts (99.5% availability; first token within 3 s for 95% of answers), per-tool and per-LLM-call metrics, Discord paging and monthly backup restores.
- **Pebble agents:** a research agent that turns a voice note from a Pebble Index 01 ring into a tagged Obsidian note through n8n and 2 custom MCP servers; and Delta Notes, a Pebble watch app in C on the Pebble Appstore that sends dictated notes to Obsidian.
- **Warsaw Geeks meetup bot:** a Python Discord bot that the whole 100+ member community uses for its events and onboarding.
- **Homelab:** the agents run on my own Ubuntu server: Ollama for local embeddings, PostgreSQL 18, n8n, SearXNG and 29 Docker containers in 19 Compose stacks, behind Caddy and Cloudflare Tunnels.

### Hackathons, team manager in all five

2026

- **HackNation 2026: semifinalist, top 5 in the Radar Innowacji track.** Pomysłownik!, an innovation radar. AI reads PDFs (Claude API) and translates cards, but the 5 scores come from a fixed formula over stored evidence, never from the model. I managed the team of 6 and built the whole backend, with 160 pytest tests.
- **Warsaw Open Data Hackathon 2026: top 10, Challenge 1.** Find YOUR way: a language model picks an outing from the user's words, with OSRM street routing and a Streamable HTTP MCP server for AI agents. Team of 5; 104 pytest tests.
- **HackYeah 2026: top 10, Artificial Intelligence track.** GdzieZamieszkać: language-model reports on Kraków's districts, with a guard that drops any number not in the source facts. Team of 3.
- **Codaro Coding Challenge II: 1st in Track B, 2nd overall** (Arbor, team of 5), and **42 Warsaw Hacks 2026: 3rd place** (ft_WarsawStories). See the [Software CV](/cv/software).

### Workshop instructor (volunteer), 42 Warsaw

Sept – Nov 2026

- Designed and taught the Guided Coding Workshop on AI-assisted development for 12 participants: one app built three times, with a web chat, an editor agent and a command-line agent.
- Designed and presented the Co-operative Coding Workshop for 15+ attendees: two of us, each with our own Claude Code, built a live quiz on stage through a shared API contract, issues, pull requests and CI.

### Bioinformatician, Doctoral Researcher, Nencki Institute of Experimental Biology

Warsaw · Sept 2021 – Dec 2025

- Trained machine-learning models with PyTorch and scikit-learn (random forest, logistic regression, a convolutional neural network) to recognise open-chromatin regions in ATAC-seq data across species; classified scRNA-seq data with generalised linear models in R.
- Built Python, R and Bash pipelines for multi-terabyte sequencing data, run on Slurm clusters at Cornell University and in Poznań, with data in AWS S3.
- Co-author of 3 peer-reviewed papers. Supervised 4 interns.

### Earlier research roles

- Doctoral Intern, Max Planck Institute for Molecular Genetics, Berlin · Oct – Nov 2024
- Junior Research Fellow (Bioinformatician), JNCASR, Bengaluru · Aug 2020 – Jul 2021

## Education

- **Software engineering, Core Curriculum,** 42 Warsaw · June 2026 – present
- **AI/ML Discovery Piscine,** 42 Warsaw · Oct – Nov 2026: an expert system, the 8-puzzle with BFS and A*, a weather assistant on OpenRouter and a genetic algorithm
- **M.Sc. Bioinformatics and Biotechnology,** Institute of Bioinformatics and Applied Biotechnology (IBAB), Bengaluru · 2020
- **B.Tech. Biotechnology,** Neotia Institute of Technology, Management and Science, Kolkata · 2018

## Skills

- **Building agents:** tool-calling AI agents, retrieval-augmented generation over a ChromaDB vector store, MCP servers, prompt engineering, n8n; Gemini API, Claude API, OpenRouter and local models with Ollama
- **Testing and running them:** LLM evaluation with answer checks against the real agent, output guards against invented numbers, pytest; Docker, GitHub Actions, Prometheus monitoring and SLO alerts, Linux
- **Machine learning:** PyTorch, scikit-learn, generalised linear models in R, statistics; classical AI (A* search, genetic algorithms, rule-based expert systems)
- **Programming languages:** Python, TypeScript, SQL, R, Bash, C, Rust
- **Backend and data:** FastAPI, contract-first REST APIs (OpenAPI), PostgreSQL, PostGIS, SQLite, ETL pipelines

## Languages

English (C2), Bengali and Hindi (native), Polish (B1), French and German (elementary).
