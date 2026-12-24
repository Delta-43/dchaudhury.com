---
title: Pomysłownik!
order: 5
dates: Nov 2026
event: HackNation 2026, Bydgoszcz · Semifinalist, top 5 in the Radar Innowacji track
kind: hackathon
summary: An innovation radar. It collects Polish innovations from open sources and turns each one into a card you can check.
role: I managed the team of 6 and was its only backend and data engineer.
languages: [Python, SQL]
stack: [FastAPI, PostgreSQL, Docker Compose, GitHub Actions, Claude API, Next.js]
figure:
  value: "160"
  label: pytest tests, run on a real PostgreSQL
demo:
  href: https://delta-43.github.io/ft_marvins-pomyslownik/
  note: A static copy with 6 cards and no sign-in.
code:
  href: https://github.com/Delta-43/ft_marvins-pomyslownik
  note: Licensed EUPL-1.2.
---

- Every value on a card is either a confirmed fact with its source and quote, or a labelled estimate with its method.
- It collects in three ways: through APIs, with a crawler that obeys `robots.txt`, and by reading PDF documents with a language model. The model never sets a score; a fixed formula does.
- At the end of the event: 28 cards from 67 sources.
- The frontend is by Philip Warda and Alban Billiette. Karrie and Andrei did the research, and Przemek drew the logo.
