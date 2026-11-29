// Per-item merge used by sync. Newer wins; an item missing on one side is copied there. Nothing is ever deleted.
// Returns { merged, push, pull }: push = items the remote should receive, pull = items local should receive.
export function mergeMaps(local, remote, key = 'lastSeen') {
  const merged = {};
  const push = {};
  const pull = {};
  for (const id of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const l = local[id];
    const r = remote[id];
    if (!r) { merged[id] = l; push[id] = l; continue; }
    if (!l) { merged[id] = r; pull[id] = r; continue; }
    const lt = l[key] ?? 0;
    const rt = r[key] ?? 0;
    if (lt > rt) { merged[id] = l; push[id] = l; } else if (lt < rt) { merged[id] = r; pull[id] = r; } else merged[id] = l;
  }
  return { merged, push, pull };
}

// Attempts are an append-only history keyed by id.
export function mergeAttempts(local, remote) {
  const l = new Set(local.map((a) => a.id));
  const r = new Set(remote.map((a) => a.id));
  return {
    push: local.filter((a) => !r.has(a.id)),
    pull: remote.filter((a) => !l.has(a.id)),
  };
}

// Settings ({ examDate, updatedAt }): the newer updatedAt wins.
export function mergeSettings(local, remote) {
  if (!remote) return { winner: local, push: !!local, pull: false };
  if (!local) return { winner: remote, push: false, pull: true };
  if ((local.updatedAt ?? 0) > (remote.updatedAt ?? 0)) return { winner: local, push: true, pull: false };
  if ((local.updatedAt ?? 0) < (remote.updatedAt ?? 0)) return { winner: remote, push: false, pull: true };
  return { winner: local, push: false, pull: false };
}
