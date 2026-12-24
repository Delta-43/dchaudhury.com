export const site = {
  name: 'Debadeep Chaudhury',
  handle: 'delta_43',
  url: 'https://dchaudhury.com',
  location: 'Warsaw, Poland',
  email: { user: 'contact', domain: 'dchaudhury.com' },
  discord: '@delta._.43',
  repo: 'https://github.com/Delta-43/dchaudhury.com',
  profiles: {
    linkedin: 'https://www.linkedin.com/in/dchaudhury',
    github: 'https://github.com/Delta-43',
    orcid: 'https://orcid.org/0000-0002-9089-732X',
    scholar: 'https://scholar.google.com/citations?user=zDcS-78AAAAJ',
  },
} as const;

/** The pages after the first one, in reading order. Each one ends with a link to the next. */
export const pages = [
  { href: '/work', label: 'Work', about: 'My own projects' },
  { href: '/hackathons', label: 'Hackathons', about: 'Five in 2026' },
  { href: '/upcoming', label: 'Upcoming', about: "What I'm building now" },
  { href: '/homelab', label: 'Homelab', about: 'Two servers, with live status' },
  { href: '/research', label: 'Research', about: '3 papers and 5 years of research programming' },
  { href: '/teaching', label: 'Teaching', about: 'Two workshops, students and interns' },
  { href: '/cv', label: 'CV', about: 'Software, AI and data' },
] as const;
