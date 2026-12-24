import { getCollection } from 'astro:content';

const all = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order);

export const projects = (kind?: 'hackathon' | 'upcoming') => all.filter(({ data }) => data.kind === kind);

export const project = (id: string) => {
  const entry = all.find((one) => one.id === id);
  if (!entry) throw new Error(`No project ${id}`);
  return entry;
};
