// Splits the night's pages across the runners (4 shards on the pve01 runners). The shard is given as
// "<index>/<total>", the same form as node --test --test-shard, with index counted from 1.
export const DEFAULT_TOTAL = 4;

export function parseShard(value, fallbackTotal = DEFAULT_TOTAL) {
  const text = String(value || '').trim();
  if (!text) return { index: 1, total: 1 };
  const match = /^(\d+)\/(\d+)$/.exec(text);
  if (!match) throw new Error(`Shard "${text}" is not in the form <index>/<total>, for example 1/${fallbackTotal}.`);
  const index = Number(match[1]);
  const total = Number(match[2]);
  if (total < 1 || index < 1 || index > total) throw new Error(`Shard "${text}" is out of range.`);
  return { index, total };
}

// Every shard gets every total-th job, so each site and each kind of page is spread evenly.
export function pickShard(jobs, { index, total }) {
  return jobs.filter((_, i) => i % total === index - 1);
}
