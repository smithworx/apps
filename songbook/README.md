# Christmas Songbook

Lyrics and chords for 15 Christmas songs, made for a family singalong with guitar, ukulele, or banjo.

Live: <https://smithworx.github.io/apps/songbook>

## Run it

No build step and no dependencies. Serve the `apps/` folder and visit `/songbook/`:

```bash
cd apps
python3 -m http.server 8000
# http://localhost:8000/songbook/
```

Opening `index.html` straight from disk also works.

## Features

- **View**: **Chords** shows chord names above the lyrics; **Lyrics only** hides them. Guitar, ukulele, and banjo only affect the **Finger charts** (diagrams). Banjo uses open G tuning (gDGBD); charts show strings 4 to 1 with the short 5th string ringing open. Choose **Hide** under Finger charts to keep chord names without diagrams.
- **Transpose**: move any song up or down by half steps. Chord spelling follows the new key (for example, Bb in F, not A#).
- **Capo**: optional for guitar or banjo. When a key has hard chords, Auto suggests a capo and shows the easier shapes. For example, Angels We Have Heard on High in F becomes capo 3 with D shapes. Concert pitch stays the song key, so everyone without a capo can still follow.
- **Auto-scroll**, adjustable text size, and light and dark themes. The screen stays awake while a song is open, in browsers that support it.
- **Print the songbook**: prints a cover with a table of contents, then one song per page, using your current view, charts, key, and capo settings.
- Keyboard: `←` and `→` go to the previous or next song, and `S` starts or stops scrolling.

Settings are saved in `localStorage`.

## Copyrighted songs

Feliz Navidad, Mele Kalikimaka, White Christmas, and Have Yourself a Merry Little Christmas are still under copyright. The app includes only their chord charts and song structure. On those songs, **Add lyrics** opens an editor where you can type your own words. They are saved only in that browser, and **Back up my lyrics** and **Restore lyrics** on the home page move them between devices with a JSON file. Do not commit lyrics for these songs to this repo.

Your copy of those lyrics lives in `songbook/private/lyrics.json`, which is gitignored. When you run the app on `localhost`, it loads that file automatically for any song that doesn't have lyrics yet. On the live site, or on a phone, open the home page, tap **Restore lyrics**, and pick that file. You only need to do this once per device and browser.

The other 11 songs are in the public domain.

## Song data

Songs live in [`data/songs.js`](data/songs.js) as `window.SONGBOOK`, grouped into sections. Song bodies use a small ChordPro-style format:

```text
# Verse 1             section heading ("Chorus" in the name gets chorus styling)
[G]Silent night       chord goes right before the syllable it lands on
| C | Dm7 G7 |        chord chart, one cell per bar
> A note              small italic note
@Chorus               repeats an earlier section by its heading
```

After editing, check that every chord parses and has a guitar, ukulele, and banjo diagram in all 12 keys:

```bash
node songbook/tools/validate.mjs
```

## Files

- `js/chords.js`: chord parsing, transposition, guitar, ukulele, and banjo voicings, capo suggestions, and SVG diagrams
- `js/sheet.js`: parser for the song format
- `js/app.js`: views (home, song, print), controls, the lyrics editor, and backup
