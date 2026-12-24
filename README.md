# Getting a poke

A web game for children ages 3 to 6 who cannot read yet. A child walks through a clinic visit with a character: getting dressed, waiting, meeting the doctor, getting a poke, and going home. Along the way they notice feelings and practice ways to cope.

This is an early prototype. It has not been reviewed by a clinician or tested with families yet.

## Play

Download the code and open `game/index.html` in a browser. There is nothing to install. Turn the sound on.

`game/preview.html` plays single movements on their own, for checking animation. Its labels are in Chinese.

## Files

Everything is plain JavaScript and SVG, with no libraries and no build step. Code comments are in Chinese.

| File | What it holds |
| --- | --- |
| `game/lines.js` | All spoken lines |
| `game/act1.js` to `game/act6.js` | The six acts |
| `game/engine.js` | Timing, voice, speech bubbles, taps, backgrounds |
| `game/rig.js` | How people stand, walk, sit, and hold things |
| `game/ink.js`, `game/art.js` | The watercolor look, clothes, toys, books |
| `game/art/` | Background pictures |

## Rules for changes

- Nothing is collected: no login, names, photos, recordings, or health information. Data stays in the browser.
- Spoken lines, pause, and replay must always work. No countdowns, no flashing, and large tap areas.
- Never say "It won't hurt," "Don't cry," or "Be brave." Say "poke" rather than "shot."
- Feelings are never right or wrong, and there are no scores. A child can use a coping tool and still feel scared.
- No mini-games that are not about preparing or coping.
