// Saves Delta's GitHub contributions per week to src/data/contributions.json.
// The site reads that file at build time, so the browser never calls GitHub.
//
// Usage: GITHUB_TOKEN=<token> pnpm contributions   (falls back to `gh auth token`)
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const LOGIN = 'Delta-43';
const WEEKS = 20;
const OUT = new URL('../src/data/contributions.json', import.meta.url);

const token = process.env.GITHUB_TOKEN ?? execSync('gh auth token', { encoding: 'utf8' }).trim();

const query = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query, variables: { login: LOGIN } }),
});
if (!res.ok) throw new Error(`GitHub returned ${res.status}`);

const json = await res.json();
const today = new Date().toISOString().slice(0, 10);
// Whole weeks only, Sunday to Saturday, as GitHub counts them.
const weeks = json.data.user.contributionsCollection.contributionCalendar.weeks
  .map((week) => week.contributionDays)
  .filter((days) => days.length === 7 && days[6].date < today)
  .slice(-WEEKS)
  .map((days) => [days[0].date, days.reduce((sum, day) => sum + day.contributionCount, 0)]);

writeFileSync(OUT, `${JSON.stringify({ source: `https://github.com/${LOGIN}`, weeks })}\n`);
console.log(`Saved ${weeks.length} weeks, from ${weeks[0][0]}.`);
