# Christmas Songbook

Lyrics and chords for a family Christmas singalong with guitar, ukulele, banjo, or mandolin. Where a carol is in the hymnbook, the app prefers that wording and (when possible) that harmony.

Live: <https://apps.smithworx.com/songbook>

## Why this exists

I built the Christmas Songbook so our family could sing from phones instead of juggling hymnals, printouts, and half-remembered chords. One shared book on every device: lyrics large enough to read across the room, optional chords and finger charts for whoever’s playing, and keys that can move to fit the group.

Where a carol lives in the hymnbook (or Children’s Songbook / new hymnal), I wanted the words — and when possible the harmony — to match what we already know from church, not a random internet chart. Copyrighted favorites stay chords-only in the public site; lyrics load privately so we can still sing them together without putting protected text on GitHub Pages.

It’s a small static app on purpose: open the link, pick a song, sing. No accounts, no app store, nothing to install before the first verse.

## Run it

No build step and no dependencies. Serve the `apps/` folder and visit `/songbook/`:

```bash
cd apps
python3 -m http.server 8000
# http://localhost:8000/songbook/
```

Opening `index.html` straight from disk also works.

## Features

- **View**: defaults to **Lyrics only**. Open **Settings** on a song to switch to **Chords** (chord names above the lyrics). Guitar, ukulele, banjo, and mandolin only affect the **Finger charts** (diagrams). Banjo uses open G (gDGBD); mandolin uses GDAE. Choose **Hide** under Finger charts to keep chord names without diagrams. After you scroll past the big charts, a slim right-hand rail underlays every shape in the song (active ones stay emphasized). Settings stay collapsed until you open them, and your choices are saved in the browser.
- **Transpose**: move any song up or down by half steps. Chord spelling follows the new key (for example, Bb in F, not A#).
- **Capo**: optional for fretted instruments. When a key has hard chords, Auto suggests a capo and shows the easier shapes. For example, Angels We Have Heard on High in F becomes capo 3 with D shapes. Concert pitch stays the song key, so everyone without a capo can still follow.
- **Auto-scroll**, adjustable text size, and light and dark themes. The screen stays awake while a song is open, in browsers that support it.
- **Certified mark**: a small check on the song list marks charts whose syllable hits Matt has verified.
- **Print the songbook**: prints a cover with a table of contents, then one song per page, using your current view, charts, key, and capo settings.
- Keyboard: `←` and `→` go to the previous or next song, and `S` starts or stops scrolling.

Settings are saved in `localStorage`.

## Copyrighted songs

These songs ship with chord charts and structure only (no lyrics in the public repo):

- Feliz Navidad, Mele Kalikimaka, Must Be Santa, Frosty the Snowman, Santa Claus Is Coming to Town, I'm Gettin' Nothin' for Christmas, Blue Christmas, Breath of Heaven, White Christmas, Have Yourself a Merry Little Christmas
- **Still, Still, Still** (English transl. & arr. © 2025 IRI — *Hymns—For Home and Church* no. 1207)
- **When Joseph Went to Bethlehem** (Children’s Songbook no. 38)

On those songs, **Add lyrics** opens an editor where you can type your own words. They stay in that browser only. Do not commit lyrics for these songs to this repo.

### Loading lyrics on everyone’s phones

Easiest for a group: once **you** have the lyrics on a phone or laptop, open the home page and tap **Share lyrics link**. Text or AirDrop that link. Everyone else opens it once — all copyrighted lyrics load into their browser, and they’re done.

Fallback: **Download lyrics file** / **Load from file** moves the same pack as `songbook-lyrics.json`.

Your master copy can live in `songbook/private/lyrics.json` (gitignored). On `localhost`, the app loads that file automatically. On the live site, restore from file once (or open a share link), then use **Share lyrics link** for everyone else.

The remaining songs are public-domain carols; several are aligned to *Hymns* wording.

## Song data

Songs live in [`data/songs.js`](data/songs.js) as `window.SONGBOOK`: `collections` (books, such as Christmas) and `sections` that each name their collection. Song ids are unique across every collection and never change; `redirects` maps a retired id to its new one so old links still work. Song bodies use a small ChordPro-style format:

```text
# Verse 1             section heading ("Chorus" in the name gets chorus styling)
[G]Silent night       chord goes right before the syllable it lands on
| C | Dm7 G7 |        chord chart, one cell per bar
> A note              small italic note
@Chorus               repeats an earlier section by its heading
```

After editing, check that every chord parses and has a guitar, ukulele, banjo, and mandolin diagram in all 12 keys, that collections and the certification list in `AGENTS.md` line up, and that `private/` stays out of git:

```bash
node songbook/tools/validate.mjs
```

## Files

- `js/chords.js`: chord parsing, transposition, fretted voicings, capo suggestions, and SVG diagrams
- `js/sheet.js`: parser for the song format
- `js/app.js`: views (home, song, print), controls, the lyrics editor, and backup
