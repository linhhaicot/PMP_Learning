export function createMemoryStorage() {
  let attempts = [];
  let answers = [];
  let stats = {};
  let active = null;
  const clone = (x) => structuredClone(x);

  return {
    async saveAttempt(a) { attempts = attempts.filter((x) => x.id !== a.id).concat(clone(a)); },
    async listAttempts() { return clone(attempts); },
    async saveAnswers(list) { answers = answers.concat(clone(list)); },
    async listAnswers() { return clone(answers); },
    async getStats() { return clone(stats); },
    async putStats(map) { stats = { ...stats, ...clone(map) }; },
    async getActiveSession() { return active ? clone(active) : null; },
    async saveActiveSession(s) { active = clone(s); },
    async clearActiveSession() { active = null; },
    async exportAll() { return clone({ attempts, answers, stats }); },
    async importAll(d) { attempts = clone(d.attempts); answers = clone(d.answers); stats = clone(d.stats); },
    async clearAll() { attempts = []; answers = []; stats = {}; active = null; },
  };
}
