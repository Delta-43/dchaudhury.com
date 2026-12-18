---
label: Software
order: 1
title: Software developer
description: CV of Debadeep Chaudhury, software developer in Warsaw. AI agents, data APIs and full-stack web apps, plus 5 years of research programming.
summary: I build software for messy, real data. In 2026 I managed five hackathon teams (3rd place, 1st in track, top 5 in track, top 10 in track twice) and built my own AI agents, data APIs and a home server. Before that, I spent 5 years on research programming as a bioinformatician.
pdf: DChaudhury_CV_Software.pdf
---

## Experience

### Independent Software Developer

Warsaw · Jan 2026 – present

My own projects, alongside the 42 Warsaw core curriculum.

- **MTG Azor:** used by 10+ players, a self-hosted, tool-calling AI agent that answers Magic: The Gathering rules questions. It chooses between retrieval-augmented generation over the Comprehensive Rules, live card data, official rulings and web search, then verifies every citation. A streaming web app and a Discord bot share one API. TypeScript, Python, Docker.
- **Design library:** 17 design systems (all WCAG AA in both themes), a dashboard, a browser capture extension and an MCP connector with OAuth. Python, JavaScript, TypeScript.
- **Pebble apps:** Delta Notes, a watch app in C and PebbleKit JS on the Pebble Appstore; and a research agent that turns voice notes from a Pebble Index 01 ring into Obsidian notes through n8n and MCP servers.
- **Warsaw Geeks meetup bot:** a Python Discord bot that the whole 100+ member community uses for its events and onboarding. Meetup events with sign-up buttons, a waitlist, reminders and calendar files, and an onboarding gate for new members. discord.py.
- **rustic-pi dashboard:** a touch dashboard on a Raspberry Pi that watches my servers and controls my smart-home devices through Home Assistant. Python and pygame, drawn straight to the framebuffer.
- **RustInker-X3:** open-source Rust firmware (`no_std`, ESP32-C3) that turns the Xteink X3 e-reader into an offline article reader and Magic: The Gathering token display, fed by my own Rust server (axum, SQLite, Docker). 220 host tests; 3,162 simulated power cuts during writes, all recovered.
- **Homelab:** an Ubuntu server with 29 Docker containers in 19 Docker Compose stacks, Caddy, Cloudflare Tunnels and Tailscale.

### Warsaw in Numbers, team project

Sept 2026 – present

- In progress: a web app to compare city districts for renting or buying. I coordinate a team of 3 with a locked `main` branch, pull request review and validation gates. Python ETL, Supabase PostgreSQL migrations, FastAPI.

### Hackathons, team manager in all five

2026

- **HackNation 2026: semifinalist, top 5 in the Radar Innowacji track.** Pomysłownik!, an innovation radar that turns Polish innovations from public APIs, a crawler that obeys robots.txt and AI-read PDFs (Claude API) into sourced, scored cards. I managed the team of 6 and built the whole backend: contract-first OpenAPI with 26 paths, PostgreSQL full-text search, scores from a fixed formula rather than the model, and 160 pytest tests.
- **Warsaw Open Data Hackathon 2026: top 10, Challenge 1 (Warsaw 2076).** Find YOUR way, a calm, guided walk through Warsaw on open data. I managed the team of 5 through GitHub issues and reviewed pull requests over 24 hours, and owned the architecture, API contract and integration. FastAPI backend with 104 pytest tests: OSRM street routing with an offline route cache, a language model that picks an outing from the user's words, a SQLite store of city layers and an MCP server for AI agents.
- **HackYeah 2026: top 10, Artificial Intelligence track.** GdzieZamieszkać compares Kraków's 18 districts on 51 measures from public data. I coordinated the team of 3 and built the backend, data layer and city service: a FastAPI data API (16 operations, 161 offline tests), PostgreSQL with PostGIS (22 migrations), and language-model reports with a guard that drops any number not in the source facts.
- **Codaro Coding Challenge II: 1st in Track B, 2nd overall.** Arbor, a config-driven booking engine. I managed the team of 5 and co-developed the backend with Alban Billiette. Next.js 14, FastAPI, Supabase PostgreSQL with row-level security, JWT verification through JWKS.
- **42 Warsaw Hacks 2026: 3rd place.** ft_WarsawStories, a live community dashboard for 42 Warsaw. Cache-first FastAPI and SQLite backend with scheduled sync jobs, React 19 and TypeScript frontend, deployed with GitHub Actions.

### Workshop instructor (volunteer), 42 Warsaw

Sept – Nov 2026

- Designed and taught the Guided Coding Workshop on AI-assisted development for 12 participants.
- Designed and presented the Co-operative Coding Workshop for 15+ attendees, a follow-up showcase on team coding with AI agents. A volunteer and I, each with our own Claude Code, built a live room quiz on stage (React, TypeScript, Cloudflare Workers) through a shared API contract, issues, pull requests and CI, and the room played it on their phones.

### Bioinformatician, Doctoral Researcher, Nencki Institute of Experimental Biology

Warsaw · Sept 2021 – Dec 2025

- Built pipelines (Python, R, Bash) and in-house databases to catalogue, process and analyse multi-terabyte sequencing data.
- Built a pipeline to separate sequencing data from several species grown together in one culture.
- Co-author of 3 peer-reviewed papers. Supervised 4 interns.

### Earlier research roles

- Doctoral Intern, Max Planck Institute for Molecular Genetics, Berlin · Oct – Nov 2024
- Junior Research Fellow (Bioinformatician), JNCASR, Bengaluru · Aug 2020 – Jul 2021

## Education

- **Software engineering, Core Curriculum,** 42 Warsaw · June 2026 – present
- **Piscine** (4-week selection bootcamp in C and Shell), 42 Warsaw · Feb 2026
- **M.Sc. Bioinformatics and Biotechnology,** Institute of Bioinformatics and Applied Biotechnology (IBAB), Bengaluru · 2020
- **B.Tech. Biotechnology,** Neotia Institute of Technology, Management and Science, Kolkata · 2018

## Skills

- **Programming languages:** Python, TypeScript, JavaScript, SQL, C, R, Bash; C++ and Java (training)
- **Backend:** FastAPI, Pydantic, REST, OpenAPI, Next.js, JWT and JWKS authentication, SQLite
- **Frontend:** React 19, Vite, Recharts, HTML and CSS
- **Data:** PostgreSQL, PostGIS, Supabase (row-level security, migrations), ETL pipelines
- **Geo and open data:** OpenStreetMap, OSRM street routing, GeoJSON, GTFS timetables, MapLibre GL JS
- **AI:** tool-calling agents, retrieval-augmented generation, MCP servers (including Streamable HTTP), OpenRouter, Ollama, n8n
- **Infrastructure:** Docker, Linux (Ubuntu), Caddy, Cloudflare Tunnel, Cloudflare Access and WARP, Tailscale, DNS, GitHub Actions, Railway, Vercel, Git, Kubernetes (basic)

## Languages

English (C2), Bengali and Hindi (native), Polish (B1), French and German (elementary).
