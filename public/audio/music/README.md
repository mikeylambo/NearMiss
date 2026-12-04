# Soundtrack slots

Drop your tracks in this folder (MP3 or M4A, 44.1/48 kHz) and list them in `tracks.json`:

```json
{ "menu": ["menu-theme.mp3"], "match": ["match-1.mp3", "match-2.mp3"], "final": ["final-minute.mp3"] }
```

- **menu**: home and settings screens, loops.
- **match**: in-match; one is picked per match and loops. Ducks under crowd peaks and dips into a low-pass during near-miss bullet time.
- **final**: optional; crossfades in for the last 30 seconds.

With an empty list the game keeps its built-in procedural underscore, so nothing breaks before the tracks exist.
