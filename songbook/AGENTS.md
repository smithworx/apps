# Songbook — Agent Notes

Live: https://apps.smithworx.com/songbook  
Data: [`data/songs.js`](data/songs.js) (title, Christmas) · [`data/campfire.js`](data/campfire.js) (Campfire) · [`data/hymns.js`](data/hymns.js) (Hymns) · [`data/shanties.js`](data/shanties.js) (Sea Shanties) · validate with `node tools/validate.mjs`  
Local: serve `apps/` (e.g. `python3 -m http.server 8765`) → `/songbook/`

## Rules

- Prefer LDS *Hymns* / Children’s Songbook / HH&C wording when the song is in those books.
- Copyrighted songs stay chords-only in the public repo; lyrics live in `private/lyrics.json` (gitignored). Do not commit that folder.
- Full public lyrics only for traditional songs whose words were published before 1931, using the old verse set with no modern added verses; the `credit` names the source and year. Everything else is `copyrighted: true`. When in doubt, chords only.
- Song ids are permanent: links, saved settings, saved lyrics and share links are keyed by them. If an id must change, add the old id to `redirects` in `data/songs.js`.
- Every section names its `collection` (Christmas in `data/songs.js`, Campfire in `data/campfire.js`, Hymns in `data/hymns.js`, Sea Shanties in `data/shanties.js`); every song needs a row (certified or pending) in the inventory below.
- After editing a `data/*.js` file, bump the `?v=` on its `<script>` in `index.html`, run validate, then commit/deploy only when asked.
- When Matt corrects ChordPro, apply his exact hits and propagate the same map to other verses that share the melody.

## Chord certification

**Certified** means Matt painstakingly verified syllable chord hits against how the family actually sings the song. Do not “improve” a certified chart from a generic internet sheet without his go-ahead.

Ordering below matches the data files (collection, then section, then song order). Headings are `### <Collection> — <Section>`; numbering restarts per collection.

### Christmas — Christ-Centered Carols

| # | id | Title | Status |
|---|----|-------|--------|
| 1 | `silent-night` | Silent Night | **certified** |
| 2 | `away-in-a-manger` | Away in a Manger | **certified** |
| 3 | `joy-to-the-world` | Joy to the World | **certified** |
| 4 | `o-come-all-ye-faithful` | Oh, Come, All Ye Faithful | **certified** |
| 5 | `angels-we-have-heard-on-high` | Angels We Have Heard on High | **certified** |
| 6 | `with-wondering-awe` | With Wondering Awe | **certified** |
| 7 | `i-heard-the-bells-on-christmas-day` | I Heard the Bells on Christmas Day | **certified** |
| 8 | `o-holy-night` | O Holy Night | **certified** |
| 9 | `still-still-still` | Still, Still, Still | pending |
| 10 | `when-joseph-went-to-bethlehem` | When Joseph Went to Bethlehem | pending |
| 11 | `we-three-kings` | We Three Kings | pending |
| 12 | `hark-the-herald-angels-sing` | Hark! The Herald Angels Sing | pending |
| 13 | `god-rest-you-merry-gentlemen` | God Rest You Merry, Gentlemen | pending |
| 14 | `the-first-noel` | The First Noel | pending |
| 15 | `go-tell-it-on-the-mountain` | Go Tell It on the Mountain | **certified** |

### Christmas — Festive Family Favorites

| # | id | Title | Status |
|---|----|-------|--------|
| 16 | `feliz-navidad` | Feliz Navidad | **certified** |
| 17 | `mele-kalikimaka` | Mele Kalikimaka | pending |
| 18 | `jingle-bells` | Jingle Bells | pending |
| 19 | `up-on-the-housetop` | Up on the Housetop | pending |
| 20 | `must-be-santa` | Must Be Santa | pending |
| 21 | `frosty-the-snowman` | Frosty the Snowman | pending |
| 22 | `santa-claus-is-coming-to-town` | Santa Claus Is Coming to Town | pending |
| 23 | `im-gettin-nothin-for-christmas` | I'm Gettin' Nothin' for Christmas | **certified** |
| 24 | `deck-the-halls` | Deck the Halls | pending |
| 25 | `we-wish-you-a-merry-christmas` | We Wish You a Merry Christmas | pending |

### Christmas — Cozy Classics

| # | id | Title | Status |
|---|----|-------|--------|
| 26 | `blue-christmas` | Blue Christmas | pending |
| 27 | `breath-of-heaven` | Breath of Heaven | pending |
| 28 | `white-christmas` | White Christmas | pending |
| 29 | `have-yourself-a-merry-little-christmas` | Have Yourself a Merry Little Christmas | pending |

### Campfire — Singalong Favorites

| # | id | Title | Status |
|---|----|-------|--------|
| 1 | `oh-susanna` | Oh! Susanna | pending |
| 2 | `clementine` | Oh My Darling, Clementine | pending |
| 3 | `shell-be-coming-round-the-mountain` | She'll Be Coming 'Round the Mountain | pending |
| 4 | `daisy-bell` | Daisy Bell | pending |
| 5 | `take-me-out-to-the-ball-game` | Take Me Out to the Ball Game | pending |
| 6 | `row-row-row-your-boat` | Row, Row, Row Your Boat | pending |

### Campfire — Cowboy & Folk Ballads

| # | id | Title | Status |
|---|----|-------|--------|
| 7 | `home-on-the-range` | Home on the Range | pending |
| 8 | `red-river-valley` | Red River Valley | pending |
| 9 | `down-in-the-valley` | Down in the Valley | pending |
| 10 | `shenandoah` | Shenandoah | pending |

### Campfire — Spirituals

| # | id | Title | Status |
|---|----|-------|--------|
| 11 | `swing-low-sweet-chariot` | Swing Low, Sweet Chariot | pending |
| 12 | `michael-row-the-boat-ashore` | Michael, Row the Boat Ashore | pending |
| 13 | `down-by-the-riverside` | Down by the Riverside | pending |
| 14 | `wade-in-the-water` | Wade in the Water | pending |

### Hymns — Grace & Praise

| # | id | Title | Status |
|---|----|-------|--------|
| 1 | `amazing-grace` | Amazing Grace | pending |
| 2 | `come-thou-fount` | Come, Thou Fount of Every Blessing | pending |
| 3 | `be-thou-my-vision` | Be Thou My Vision | pending |
| 4 | `it-is-well-with-my-soul` | It Is Well with My Soul | pending |
| 5 | `for-the-beauty-of-the-earth` | For the Beauty of the Earth | pending |
| 6 | `joyful-joyful-we-adore-thee` | Joyful, Joyful, We Adore Thee | pending |

### Hymns — Faith & Comfort

| # | id | Title | Status |
|---|----|-------|--------|
| 7 | `nearer-my-god-to-thee` | Nearer, My God, to Thee | pending |
| 8 | `abide-with-me` | Abide with Me! | pending |
| 9 | `i-need-thee-every-hour` | I Need Thee Every Hour | pending |
| 10 | `how-firm-a-foundation` | How Firm a Foundation | pending |
| 11 | `sweet-hour-of-prayer` | Sweet Hour of Prayer | pending |

### Hymns — Pioneer & Restoration Hymns

| # | id | Title | Status |
|---|----|-------|--------|
| 12 | `come-come-ye-saints` | Come, Come, Ye Saints | pending |
| 13 | `the-spirit-of-god` | The Spirit of God | pending |
| 14 | `a-poor-wayfaring-man-of-grief` | A Poor Wayfaring Man of Grief | pending |
| 15 | `redeemer-of-israel` | Redeemer of Israel | pending |

### Sea Shanties — Work & Capstan Shanties

| # | id | Title | Status |
|---|----|-------|--------|
| 1 | `drunken-sailor` | What Shall We Do with a Drunken Sailor? | pending |
| 2 | `leave-her-johnny` | Leave Her, Johnny | pending |
| 3 | `santiana` | Santiana | pending |
| 4 | `south-australia` | South Australia | pending |
| 5 | `blow-the-man-down` | Blow the Man Down | pending |
| 6 | `haul-away-joe` | Haul Away, Joe | pending |

### Sea Shanties — Tall-Ship & Voyage Songs

| # | id | Title | Status |
|---|----|-------|--------|
| 7 | `spanish-ladies` | Spanish Ladies | pending |
| 8 | `rio-grande` | Rio Grande | pending |
| 9 | `sloop-john-b` | The John B. Sails | pending |
| 10 | `the-mermaid` | The Mermaid | pending |
| 11 | `sailing-sailing` | Sailing, Sailing | pending |

### Sea Shanties — Harbor & Homeward Ballads

| # | id | Title | Status |
|---|----|-------|--------|
| 12 | `the-skye-boat-song` | The Skye Boat Song | pending |
| 13 | `my-bonnie-lies-over-the-ocean` | My Bonnie Lies Over the Ocean | pending |
| 14 | `the-water-is-wide` | The Water Is Wide | pending |

When Matt certifies another song, flip its row to **certified** in this file, set `certified: true` on that song in its data file, bump that file's `?v=`, and only then treat the chart as locked. The song lists show a small certified mark from that flag.
