# Manual test checklist

Run before each release. Serve locally (`npm run serve`, http://localhost:8080) or use the deployed GitHub Pages URL.
In Chrome DevTools use Application → Service Workers → "Unregister" and "Clear site data" to reset between runs.

## Offline and install
- [ ] First load online, then DevTools Network → Offline, reload: app loads, a Quick session works, history saves.
- [ ] Android Chrome/Edge: Install button appears (Home and Settings) and installs; installed app opens standalone.
- [ ] iPhone Safari: Home/Settings show the "Add to Home Screen" hint; added app opens fullscreen and works in airplane mode.
- [ ] Lighthouse (Chrome DevTools) PWA / installable checks pass.

## Updates
- [ ] Change a question file, bump `dataVersion`, deploy: reload online, new content appears; history intact.
- [ ] Change any file under `js/`, run `npm run build:sw`, deploy: the "New version available – Reload" banner appears; it never reloads on its own; clicking Reload loads the new version; history intact.

## Sessions
- [ ] Before answering: English only (no Vietnamese anywhere). After answering: translation, per-option why, PMI mindset appear and options lock.
- [ ] Quick (10), Medium slider (30–90), Long (175); when the bank has fewer questions, the toast says so and fewer questions are used.
- [ ] Topic filter: selecting a domain/tag limits questions; no selection means all.
- [ ] Start a session, close the tab, reopen: Home offers Resume at the same question.
- [ ] Mock Exam: timer counts down; no feedback during the exam; answers can change; Flag works; Pause keeps the clock running; Submit shows unanswered count; Result reveals explanations; expired timer auto-submits.

## Progress
- [ ] Wrong answers appear under "Review wrong answers"; answering a question correctly twice in a row removes it.
- [ ] Stats show domain accuracy, 6-week chart and streak.
- [ ] Export, Delete all progress, Import: data restored. Importing a non-export file is rejected with a message and changes nothing.
- [ ] Private/blocked-storage window: warning "Progress will not be saved" shown, quiz still works.
- [ ] Break a data file (invalid JSON): app still loads other domains and Settings lists the skipped file.
- [ ] Fresh browser profile with no network: friendly "connect once" message.

## Vocabulary
- [ ] Vocab tab shows the word count, the four level chips (default: everything except Mastered) and the level bar.
- [ ] Flashcards: tap flips the card; the meaning appears only after flipping; Know / Still learning change the level (check the bar on Vocab); the speaker button reads the term (hidden if the browser cannot speak); the summary offers "Study the unknown ones".
- [ ] Learn: four meanings per term; the answer locks after one tap; a missed word comes back at the end of the round; the round summary shows first-try correct; "Next round" starts a new round.
- [ ] Offline: with the network off the Vocab tab, Flashcards and Learn still work after one online visit.
- [ ] Export, delete all progress, import: vocabulary levels come back. An export file from before the vocabulary feature still imports.
- [ ] Home: only the 10 most common tags are shown with "Show more (N)"; a selected tag stays visible after "Show fewer".

## Progress, plan and links
- [ ] Home shows "N day(s) to the exam", today's word and question goals, and progress bars; the goal ticks (✓) once reached. On 13/12 and 20/12 a mock exam is suggested.
- [ ] Settings → Exam date changes the countdown and goals.
- [ ] Vocab: domain chips filter the deck (Flashcards and Learn use only that domain); "Practice questions with my weak words" starts a session; tapping a pattern shows its tip and a Practise button.
- [ ] Flashcard back and Learn answer show "Used in: <domain> … Practise".

## Sync (needs the Firebase config)
- [ ] Without a config: Settings → Sync says "Not configured" and nothing else changes.
- [ ] Sign in with Google on device A, learn some words, wait ~5 s or press Sync now. On device B sign in: the same words show their levels (a Vocab tab refresh may be needed).
- [ ] Study on both devices offline, go online: nothing is lost on either (levels are the newer of the two per word).
- [ ] Changing the exam date on one device shows on the other after a sync.
- [ ] Delete all progress while signed in asks about the cloud copy and removes it; the other device keeps its own data until it is deleted there too.
- [ ] Installed iOS PWA: if the Google popup is blocked the page redirects to sign in and comes back signed in.

## CI/CD
- [ ] A push to a feature branch runs the "test" job (green) and does not deploy.
- [ ] A push to main runs "test" then "deploy"; the live site shows the change a minute later.
- [ ] Break a test on a branch: the run fails and nothing is deployed.
