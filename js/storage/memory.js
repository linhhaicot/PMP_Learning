export function createMemoryStorage() {
  let attempts = [];
  let answers = [];
  let stats = {};
  let vocab = {};
  let active = null;
  const clone = (x) => structuredClone(x);

  return {
    async saveAttempt(a) { attempts = attempts.filter((x) => x.id !== a.id).concat(clone(a)); },
    async listAttempts() { return clone(attempts); },
    async saveAnswers(list) { answers = answers.concat(clone(list)); },
    async listAnswers() { return clone(answers); },
    async getStats() { return clone(stats); },
    async putStats(map) { stats = { ...stats, ...clone(map) }; },
    async getVocabProgress() { return clone(vocab); },
    async putVocabProgress(map) { vocab = { ...vocab, ...clone(map) }; },
    async getActiveSession() { return active ? clone(active) : null; },
    async saveActiveSession(s) { active = clone(s); },
    async clearActiveSession() { active = null; },
    async exportAll() { return clone({ attempts, answers, stats, vocab }); },
    async importAll(d) { attempts = clone(d.attempts); answers = clone(d.answers); stats = clone(d.stats); vocab = clone(d.vocab ?? {}); },
    async clearAll() { attempts = []; answers = []; stats = {}; vocab = {}; active = null; },
  };
}
