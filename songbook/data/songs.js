// Song bodies use a small ChordPro-style format:
//   # Heading          starts a section (a heading with "Chorus" gets chorus styling)
//   [G]Silent night    chord sits over the syllable that follows it
//   | C | Dm7 G7 |     chord chart, one cell per bar
//   > note             small italic note
//   @Chorus            repeats an earlier section by its heading
//
// Songs marked `copyrighted: true` ship with chords and structure only. Their lyrics
// are still under copyright, so the player adds their own (saved in their browser).
//
// certified: true — Matt verified the syllable chord hits. Keep this in sync with
// the certification table in AGENTS.md. The index shows a small mark on these songs.
//
// accuracy.grade — how well chords line up with the lyrics / source chart:
//   A  checked against an authoritative sheet (hymnal guitar chart, CS, HH&C, Hopkins)
//   B  solid standard arrangement; hymnal lyrics OK or common PD chart, not syllable-audited
//   C  workable singalong; simplified or approximate changes
//
// aka: other titles the song goes by; search matches them too.
//
// Collections are the books (Christmas here; Campfire in data/campfire.js, which loads after
// this file and pushes its own collection and sections). Each section names its collection; song and
// section ids must stay unique across every collection because links, saved settings,
// saved lyrics and share links are keyed by song id. To rename a song id, add the old id
// to `redirects` so existing links keep working.
// season: { from: "MM-DD", to: "MM-DD" } (may wrap the year end) or null for year-round.
// An in-season collection is featured at the top of the library; it is never hidden.
// theme: "winter" (snow, evergreen) or "campfire" (ember palette).
window.SONGBOOK = {
  title: "Songbook",
  collections: [
    {
      id: "christmas",
      title: "Christmas",
      blurb: "Carols and holiday favorites.",
      season: { from: "11-15", to: "01-06" },
      theme: "winter",
    },
  ],
  redirects: {},
  sections: [
    {
      id: "reverent",
      collection: "christmas",
      title: "Christ-Centered Carols",
      blurb: "Quiet, worshipful carols about the birth of the Savior.",
      songs: [
        {
          id: "silent-night",
          certified: true,
          title: "Silent Night",
          key: "G",
          time: "3/4",
          strum: "D – D U D U (gentle waltz)",
          credit: "Words: Joseph Mohr · English: John F. Young · Music: Franz Gruber · As in Hymns no. 204 / Hymns Made Easy",
          accuracy: { grade: "A", note: "Matched Hymns Made Easy (transposed Bb→G)" },
          body: `
> Lyrics and chord changes as in Hymns Made Easy (printed in Bb) and the simplified C chart — shown here in guitar-friendly G (same I–V7–IV pattern).

# Verse 1
[G]Silent night! Holy night!
[D7]All is calm, [G]all is bright
[C]Round yon virgin [G]mother and Child.
[C]Holy Infant, so [G]tender and mild,
[D7]Sleep in heavenly [G]peace;
[G]Sleep in [D7]heavenly [G]peace.

# Verse 2
[G]Silent night! Holy night!
[D7]Shepherds quake [G]at the sight!
[C]Glories stream from [G]heaven afar;
[C]Heav'nly hosts sing Al[G]leluia!
[D7]Christ, the Savior, is [G]born!
[G]Christ, the [D7]Savior, is [G]born!

# Verse 3
[G]Silent night! Holy night!
[D7]Son of God, [G]love's pure light
[C]Radiant beams from [G]thy holy face,
[C]With the dawn of re[G]deeming grace,
[D7]Jesus, Lord, at thy [G]birth;
[G]Jesus, [D7]Lord, at thy [G]birth.
`,
        },
        {
          id: "away-in-a-manger",
          certified: true,
          title: "Away in a Manger",
          key: "D",
          time: "3/4",
          strum: "D – D U D U (waltz)",
          credit: "Words: Anon., ca. 1883 · Music: William J. Kirkpatrick (Cradle Song) · Hymns no. 206 wording",
          accuracy: { grade: "A", note: "Matt’s D chart (G on the mid-line lift; line 4 A7–D–G–A7–D); same map on all verses; LDS Hymns wording" },
          body: `
> Cradle Song (Kirkpatrick), the tune in Hymns no. 206 — guitar chart in D. Chord hits per Matt’s correction. Capo 3 with B shapes if you want hymnal F pitch.

# Verse 1
[D]Away in a manger, no [G]crib for his [D]bed,
The [A7]little Lord Jesus laid [G]down his sweet [D]head;
The [D]stars in the heavens looked [G]down where he [D]lay,
The [A7]little Lord [D]Jesus, a[G]sleep on [A7]the [D]hay.

# Verse 2
[D]The cattle are lowing; the [G]poor baby [D]wakes,
But [A7]little Lord Jesus, no [G]crying he [D]makes.
I [D]love thee, Lord Jesus; look [G]down from the [D]sky
And [A7]stay by my [D]cradle till [G]morning [A7]is [D]nigh.

# Verse 3
[D]Be near me, Lord Jesus; I [G]ask thee to [D]stay
Close [A7]by me forever, and [G]love me, I [D]pray.
Bless [D]all the dear children in [G]thy tender [D]care,
And [A7]fit us for [D]heaven to [G]live with [A7]thee [D]there.
`,
        },
        {
          id: "joy-to-the-world",
          certified: true,
          title: "Joy to the World",
          key: "D",
          time: "2/4",
          strum: "D – D U – U D U",
          credit: "Words: Isaac Watts; alt. William W. Phelps · Music: Antioch, arr. Lowell Mason · Hymns no. 201 wording",
          accuracy: { grade: "A", note: "Standard Antioch guitar chart in D (D/G/A7); LDS Hymns / Phelps wording" },
          body: `
> Antioch (Mason), guitar chart in D — the usual I / IV / V7 carol map. Capo 3 with C shapes for hymnal C pitch. LDS Hymns no. 201 (Phelps) wording.

# Verse 1
[D]Joy to the world, the Lord [A7]is [D]come;
Let [G]earth re[A7]ceive her [D]King!
Let [D]ev'ry heart prepare him room,
And [D]Saints and angels sing,
And [A7]Saints and angels sing,
And [D]Saints, and [G]Saints, and [D]an[A7]gels [D]sing.

# Verse 2
[D]Rejoice! Rejoice when [A7]Jesus [D]reigns,
And [G]Saints their [A7]songs em[D]ploy,
While [D]fields and floods, rocks, hills, and plains
Re[D]peat the sounding joy,
Re[A7]peat the sounding joy,
Re[D]peat, re[G]peat the [D]sound[A7]ing [D]joy.

# Verse 3
[D]No more will sin and [A7]sorrow [D]grow,
Nor [G]thorns in[A7]fest the [D]ground;
He'll [D]come and make the blessings flow
Far [D]as the curse was found,
Far [A7]as the curse was found,
Far [D]as, far [G]as, the [D]curse [A7]was [D]found.

# Verse 4
[D]Rejoice! Rejoice in the [A7]Most [D]High,
While [G]Israel [A7]spreads a[D]broad
Like [D]stars that glitter in the sky,
And [D]ever worship God,
And [A7]ever worship God,
And [D]ever, and [G]ever [D]wor[A7]ship [D]God.
`,
        },
        {
          id: "o-come-all-ye-faithful",
          certified: true,
          title: "Oh, Come, All Ye Faithful",
          key: "G",
          time: "4/4",
          strum: "D – D U (steady and strong)",
          credit: "Attr. John F. Wade · English: Frederick Oakeley · Hymns no. 202 wording",
          accuracy: { grade: "A", note: "Matt’s Adeste Fideles hits in G; same map on all verses; LDS Hymns wording" },
          body: `
> Adeste Fideles in G — chord hits per Matt’s correction. LDS Hymns no. 202 wording (incl. “Son of the Father”).

# Verse 1
Oh, [G]come, all ye [D]faithful, [G]joyful and [D]triumphant!
Oh, [Em]come ye, oh, [D]come ye to [A7]Bethle[D]hem.
[G]Come and be[D7]hold [G]him, [D]born the King of angels;

# Chorus
Oh, [G]come, let us adore him;
Oh, [G]come, let us a[D]dore him;
Oh, [C]come, let us a[D]dore [C]him,
[G]Christ [D]the [G]Lord.

# Verse 2
Sing, [G]choirs of [D]angels, [G]sing in [D]exultation;
Sing, [Em]all ye [D]citizens of [A7]heav'n a[D]bove!
[G]Glory to [D7]God, [G]glory [D]in the highest;

@Chorus

# Verse 3
Yea, [G]Lord, we [D]greet thee, [G]born this happy [D]morning;
[Em]Jesus, to [D]thee be all [A7]glory [D]giv'n.
[G]Son of the [D7]Fa[G]ther, [D]now in flesh appearing;

@Chorus
`,
        },
        {
          id: "angels-we-have-heard-on-high",
          certified: true,
          title: "Angels We Have Heard on High",
          key: "F",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "French carol · English: James Chadwick · Hymns no. 203 wording",
          accuracy: { grade: "A", note: "Bells-style F hymn chart (Am verses; Gloria F–Dm–Gm–C7–F–Bb–C)" },
          body: `
> Gloria (French carol) in F — Bells Christmas Music guitar map. Three verses as in Hymns no. 203.

# Verse 1
[F]Angels [Am]we have [C]heard on [F]high
[F]Sweetly [Am]singing [C7]o'er the [F]plains,
[F]And the [Am]mountains [C]in re[F]ply
[F]Echoing [Am]their [C7]joyous [F]strains.

# Chorus
[F]Glo - [Dm]o - [Gm]o - [C7]o - [F]o - [Bb]o - [C]o - ria,
[F]In [C]ex[F]cel[Gm]sis [F]De - [C]o!
[F]Glo - [Dm]o - [Gm]o - [C7]o - [F]o - [Bb]o - [C]o - ria,
[F]In [C]ex[F]cel[Gm]sis [F]De - [C]o! [F]

# Verse 2
[F]Shepherds [Am]why this [C]jubi[F]lee?
[F]Why your [Am]joyous [C7]strains pro[F]long?
[F]What the [Am]gladsome [C]tidings [F]be
[F]Which in[Am]spire your [C7]heav'nly [F]song?

@Chorus

# Verse 3
[F]Come to [Am]Bethle[C]hem and [F]see
[F]Him whose [Am]birth the [C7]angels [F]sing;
[F]Come, a[Am]dore on [C]bended [F]knee
[F]Christ the [Am]Lord, the [C7]newborn [F]King.

@Chorus
`,
        },
        {
          id: "with-wondering-awe",
          certified: true,
          title: "With Wondering Awe",
          key: "G",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Anon., Laudis Corona, Boston, 1885 · Hymns no. 210 wording",
          accuracy: { grade: "A", note: "Matt’s G chart (D7 pickups; line 3 → C–Am); same map all verses; LDS Hymns wording" },
          body: `
> Laudis Corona tune in G (Hymns no. 210). Chord hits per Matt’s correction.

# Verse 1
[D7]With [G]wond'ring awe [D7]the [G]wisemen saw
The [C]star in heaven [G]springing,
[D7]And [G]with delight, in [C]peaceful [Am]night,
They [G]heard the [D]angels [G]singing:

# Chorus
[G]Hosanna, ho[C]sanna, ho[G]sanna [D]to his [G]name!

# Verse 2
[D7]By [G]light of star [D7]they [G]traveled far
To [C]seek the lowly [G]manger,
[D7]A [G]humble bed wherein [C]was [Am]laid
The [G]wondrous [D]little [G]Stranger.

@Chorus

# Verse 3
[D7]And [G]still is found, [D7]the [G]world around,
The [C]old and hallowed [G]story,
[D7]And [G]still is sung in [C]ev'ry [Am]tongue
The [G]angels' [D]song of [G]glory:

@Chorus

# Verse 4
[D7]The [G]heav'nly star [D7]its [G]rays afar
On [C]ev'ry land is [G]throwing,
[D7]And [G]shall not cease till [C]holy [Am]peace
In [G]all the [D]earth is [G]growing.

@Chorus
`,
        },
        {
          id: "i-heard-the-bells-on-christmas-day",
          certified: true,
          title: "I Heard the Bells on Christmas Day",
          key: "C",
          time: "4/4",
          strum: "D – D U (steady)",
          credit: "Words: Henry Wadsworth Longfellow, 1864 · Music: John Baptiste Calkin (WALTHAM), 1872 · As in Hymns no. 214",
          accuracy: { grade: "A", note: "Matt’s WALTHAM hits in C (line 3 F–C–E–Am; refrain C–G7–C); Hymns no. 214 wording" },
          body: `
> Follows the Calkin hymn tune used in Hymns no. 214 (not the later Johnny Marks setting). Chord hits per Matt’s correction.

# Verse 1
[C]I heard the bells on [G7]Christmas day
Their [C]old fa[Am]miliar [Dm]carols [G7]play,
And [F]wild and [C]sweet the [E]words re[Am]peat
Of [C]peace on earth, good [G7]will to [C]men.

# Verse 2
I [C]thought how, as the [G7]day had come,
The [C]belfries [Am]of all [Dm]Christen[G7]dom
Had [F]rolled a[C]long the [E]unbroken [Am]song
Of [C]peace on earth, good [G7]will to [C]men.

# Verse 3
And [C]in despair I [G7]bowed my head:
“There [C]is no [Am]peace on [Dm]earth,” I [G7]said,
“For [F]hate is [C]strong, and [E]mocks the [Am]song
Of [C]peace on earth, good [G7]will to [C]men.”

# Verse 4
Then [C]pealed the bells more [G7]loud and deep:
“God [C]is not [Am]dead, nor [Dm]doth He [G7]sleep;
The [F]wrong shall [C]fail, the [E]right pre[Am]vail,
With [C]peace on earth, good [G7]will to [C]men.”

# Verse 5
Till, [C]ringing, singing [G7]on its way,
The [C]world re[Am]volved from [Dm]night to [G7]day,
A [F]voice, a [C]chime, a [E]chant sub[Am]lime,
Of [C]peace on earth, good [G7]will to [C]men.
`,
        },
        {
          id: "o-holy-night",
          certified: true,
          title: "O Holy Night",
          key: "C",
          time: "12/8",
          strum: "Slow arpeggios or D – – D U – (two per bar)",
          credit: "Words: Placide Cappeau, 1847 · Music: Adolphe Adam · English: John Sullivan Dwight, 1855",
          accuracy: { grade: "A", note: "Matt’s Dwight/Adam hits in C; closing cadence C–G7–C–F / G7–C–F–C–G7–C on all verses" },
          body: `
> The high note on "O night divine" is a big reach in C. Use Transpose if it's too high for the group. Chord hits per Matt’s correction.

# Verse 1
O [C]holy night! The [F]stars are brightly [C]shining,
It is the night of the dear [G7]Savior's [C]birth.
Long lay the world in [F]sin and error [C]pining,
Till He ap[Em]peared and the [B7]soul felt its [Em]worth.
A [G7]thrill of hope, the [C]weary world rejoices,
For [G7]yonder breaks a [C]new and glorious morn.
[Am]Fall on your [Em]knees! O [Dm]hear the angel [Am]voices!
O [C]ni[G7]ght di[C]vine[F], O [C]night [G7]when Christ was [C]born;
O [G7]night di[C]vine[F], O [C]night[G7], O night di[C]vine!

# Verse 2
[C]Led by the light of [F]faith serenely [C]beaming,
With glowing hearts by His [G7]cradle we [C]stand.
So led by light of a [F]star sweetly [C]gleaming,
Here came the [Em]wise men from [B7]Orient [Em]land.
The [G7]King of kings lay [C]thus in lowly manger,
In [G7]all our trials [C]born to be our friend.
[Am]He knows our [Em]need, to our [Dm]weakness is no [Am]stranger;
Be[C]ho[G7]ld your [C]King[F]! Be[C]fore Him [G7]lowly [C]bend!
Be[G7]hold your [C]King[F]! Be[C]fore[G7] Him, lowly [C]bend!

# Verse 3
[C]Truly He taught us to [F]love one an[C]other;
His law is love and His [G7]gospel is [C]peace.
Chains shall He break, for the [F]slave is our [C]brother;
And in His [Em]name all op[B7]pression shall [Em]cease.
Sweet [G7]hymns of joy in [C]grateful chorus raise we,
Let [G7]all within us [C]praise His holy name.
[Am]Christ is the [Em]Lord! O [Dm]praise His name for[Am]ever!
His [C]pow'[G7]r and [C]glory[F], [C]ever [G7]more pro[C]claim!
His [G7]pow'r and [C]glory[F], [C]ever[G7]more, pro[C]claim!
`,
        },
        {
          id: "still-still-still",
          title: "Still, Still, Still",
          key: "C",
          time: "4/4",
          strum: "D – D U (gentle), or fingerpick",
          credit: "Austrian carol, 1865 · English transl. & arr. © 2025 Intellectual Reserve · Hymns—For Home and Church no. 1207",
          accuracy: { grade: "A", note: "Bar chart from Hymns—For Home and Church no. 1207" },
          copyrighted: true,
          body: `
> Chords follow Hymns—For Home and Church no. 1207 (key of C). English text is copyrighted — use Add lyrics, or restore from private/lyrics.json on localhost.

# Verse
| C | G/B | Am | C/E |
| Dm7 | G7 | C | C |
| F6 | Dm7 | Em | Am7 |
| F6 | Dm7 | Em | Am7 |
| Em/G | C | G/B | Am |
| C/E | Dm7 | G7 | C |

> Same form for all three verses (Still / Sleep / Love).
`,
        },
        {
          id: "when-joseph-went-to-bethlehem",
          title: "When Joseph Went to Bethlehem",
          key: "F",
          time: "4/4",
          strum: "D – D U (thoughtful)",
          credit: "Words: Bessie Saunders Spencer © 1960 IRI · Music: I. Reed Payne © 1977 IRI · Children's Songbook no. 38",
          accuracy: { grade: "A", note: "Bar chart from Children's Songbook no. 38" },
          copyrighted: true,
          body: `
> Chords follow Children's Songbook no. 38 (key of F). Lyrics are copyrighted — use Add lyrics, or restore from private/lyrics.json on localhost.

# Verses 1–2
| F | C | F | C7 |
| F | C7 | F | Em |
| A7 | Dm | G7 | C7 |
| F | A7 | Dm | A7 |
| F | C7 | F | Em |
| A7 | Dm | C7 | F |

# Verse 3
| F | Bb | F | C7 |
| F | Dm | Gm | C7 |
| F | Em | A7 | Dm |
| C7 | F |
`,
        },
        {
          id: "we-three-kings",
          title: "We Three Kings",
          key: "Em",
          time: "3/4",
          strum: "D – D U D U (steady waltz)",
          credit: "Words & music: John Henry Hopkins Jr., 1857",
          accuracy: { grade: "A", note: "Standard Hopkins Em/G chart (chorus D7–G–C–G)" },
          body: `
> Verses in E minor; chorus lifts to G major (relative major) and ends on G.

# Verse 1
[Em]We three kings of [B7]Orient [Em]are;
[Em]Bearing gifts we [B7]traverse a[Em]far,
[Em]Field and [D]fountain, [G]moor and mountain,
[Am]Following yon[B7]der [Em]star.

# Chorus
[D7]O, [G]star of wonder, [C]star of [G]night,
[G]Star with royal [C]beauty [G]bright,
[Em]Westward [D]leading, [C]still pro[D7]ceeding,
[G]Guide us to thy [C]perfect [G]light.

# Verse 2
[Em]Born a King on [B7]Bethlehem's [Em]plain,
[Em]Gold I bring to [B7]crown Him a[Em]gain,
[Em]King for[D]ever, [G]ceasing never
[Am]Over us [B7]all to [Em]reign.

@Chorus

# Verse 3
[Em]Frankincense to [B7]offer have [Em]I;
[Em]Incense owns a [B7]Deity [Em]nigh;
[Em]Prayer and [D]praising, [G]all men raising,
[Am]Worship Him, [B7]God on [Em]high.

@Chorus

# Verse 4
[Em]Myrrh is mine: its [B7]bitter per[Em]fume
[Em]Breathes a life of [B7]gathering [Em]gloom;
[Em]Sorrowing, [D]sighing, [G]bleeding, dying,
[Am]Sealed in the [B7]stone-cold [Em]tomb.

@Chorus

# Verse 5
[Em]Glorious now be[B7]hold Him a[Em]rise,
[Em]King and God and [B7]sacri[Em]fice;
[Em]Alle[D]luia, [G]Alleluia!
[Am]Sounds through the [B7]earth and [Em]skies.

@Chorus
`,
        },
        {
          id: "hark-the-herald-angels-sing",
          title: "Hark! The Herald Angels Sing",
          key: "G",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Words: Charles Wesley · Music: Felix Mendelssohn · As in Hymns no. 209",
          accuracy: {
            grade: "A",
            note: "Mendelssohn hymn-harmony guitar map (Em–A7 / Am–E7 turns); hymnal lyrics",
          },
          body: `
> Two verses as in Hymns no. 209 (includes “Son of Righteousness,” not the common “Sun”).
> Chords follow the usual Mendelssohn guitar chart in G (not in Hymns Made Easy). Capo 3 ≈ hymnal Bb.

# Verse 1
[G]Hark! the herald angels [D]sing,
[G]Glory [C]to the [G]new[D]born [G]King!
[G]Peace on earth, and [Em]mercy [A7]mild,
[D]God and sinners [A7]recon[D]ciled!
[G]Joyful, all ye [D7]na[G]tions, [D]rise;
[G]Join the triumph [D7]of [G]the [D]skies;
[C]With th'an[Am]gelic [E7]host pro[Am]claim,
[D7]Christ is [G]born in Beth[D]le[G]hem!

# Chorus
[C]Hark! the her[G]ald [Am]an[E7]gels [Am]sing,
[D7]Glory [G]to the new[D7]born [G]King!

# Verse 2
[G]Hail the heav'n-born Prince of [D]Peace!
[G]Hail the [C]Son of [G]Right[D]eous[G]ness!
[G]Light and life to [Em]all he [A7]brings,
[D]Ris'n with [A7]healing in his [D]wings.
[G]Mild he lays his [D7]glo[G]ry [D]by,
[G]Born that man no [D7]more [G]may [D]die;
[C]Born to [Am]raise the [E7]sons of [Am]earth,
[D7]Born to [G]give them [D]second [G]birth.

@Chorus
`,
        },
        {
          id: "god-rest-you-merry-gentlemen",
          title: "God Rest You Merry, Gentlemen",
          key: "Em",
          time: "4/4",
          strum: "D – D U – U D U (spirited)",
          credit: "Traditional English carol, published 1833",
          accuracy: { grade: "A", note: "Standard traditional Em chart (Em–C–B7 verses; G–B7 refrain)" },
          body: `
# Verse 1
[Em]God rest you merry, gentlemen, let [C]nothing you dis[B7]may,
Re[Em]member Christ our Savior was [C]born on Christmas [B7]Day
To [Am]save us all from [G]Satan's pow'r when [Em]we were gone a[D]stray.
O [G]tidings of [B7]comfort and [Em]joy, comfort and [D]joy;
O [G]tidings of [B7]comfort and [Em]joy.

# Verse 2
From [Em]God our heavenly Father a [C]blessed angel [B7]came,
And [Em]unto certain shepherds brought [C]tidings of the [B7]same,
How [Am]that in Bethle[G]hem was born the [Em]Son of God by [D]name.
O [G]tidings of [B7]comfort and [Em]joy, comfort and [D]joy;
O [G]tidings of [B7]comfort and [Em]joy.

# Verse 3
"Fear [Em]not, then," said the angel, "Let [C]nothing you af[B7]fright;
This [Em]day is born a Savior of a [C]pure virgin [B7]bright,
To [Am]free all those who [G]trust in Him from [Em]Satan's pow'r and [D]might."
O [G]tidings of [B7]comfort and [Em]joy, comfort and [D]joy;
O [G]tidings of [B7]comfort and [Em]joy.

# Verse 4
Now [Em]to the Lord sing praises, all [C]you within this [B7]place,
And [Em]with true love and brotherhood each [C]other now em[B7]brace;
This [Am]holy tide of [G]Christmas all [Em]others doth de[D]face.
O [G]tidings of [B7]comfort and [Em]joy, comfort and [D]joy;
O [G]tidings of [B7]comfort and [Em]joy.
`,
        },
        {
          id: "the-first-noel",
          title: "The First Noel",
          key: "C",
          time: "3/4",
          strum: "D – D U D U (waltz)",
          credit: "Traditional English carol · As in Hymns no. 213",
          accuracy: { grade: "A", note: "Stainer-style guitar map in C (Em on third Noel; G7 cadences)" },
          body: `
> Two verses as in Hymns no. 213. Chords follow the usual Stainer/hymn guitar chart (printed often in D).

# Verse 1
The [C]first No[G]el the [F]angel did [C]say
Was to [F]certain poor [C]shepherds in [G7]fields as they [C]lay;
In [C]fields where they [G]lay [F]keeping their [C]sheep,
On a [F]cold winter's [C]night that [G7]was so [C]deep.

# Chorus
No[C]el, No[Em]el, No[F]el, No[C]el!
[F]Born is the [C]King of [G7]Isra[C]el!

# Verse 2
They [C]looked up [G]and [F]saw a [C]star
[F]Shining in the [C]East be[G7]yond them [C]far,
And [C]to the [G]earth it [F]gave great [C]light,
And [F]so it con[C]tinued [G7]both day and [C]night.

@Chorus
`,
        },
        {
          id: "go-tell-it-on-the-mountain",
          certified: true,
          title: "Go Tell It on the Mountain",
          key: "F",
          time: "4/4",
          strum: "D – D U – U D U (spirited)",
          credit: "African American spiritual; vv. John W. Work II · As in Hymns—For Home and Church no. 1208",
          accuracy: { grade: "A", note: "Work/Brad F hymnal map; verses Bb on penultimate foot then F; ends Gm–C7; HH&C wording" },
          body: `
> Concert key F as in Hymns—For Home and Church no. 1208. Capo 3 with D shapes for the same pitch (chorus C = A shape). Verse hits follow Work / Brad Warden F harmony.

# Chorus
[F]Go, tell it on the [Bb]moun[F]tain,
[C]Over the hills and [F]ev'rywhere;
[F]Go, tell it on the [Bb]moun[F]tain
That [C]Jesus Christ [C7]is [F]born.

# Verse 1
[F]While shepherds kept [Bb]their [F]watching
[C]O'er silent flocks by [F]night,
[F]Behold, throughout [Bb]the [F]heavens
There [Gm]shone a holy [C7]light.

@Chorus

# Verse 2
[F]The shepherds feared [Bb]and [F]trembled
[C]When lo! above the [F]earth
[F]Rang out the [Bb]angel [F]chorus
That [Gm]hailed our Savior's [C7]birth.

@Chorus

# Verse 3
[F]Down in a [Bb]lowly [F]manger
The [C]humble Christ was [F]born,
[F]And God sent [Bb]us [F]salvation
That [Gm]blessed Christmas [C7]morn.

@Chorus
`,
        },
      ],
    },
    {
      id: "festive",
      collection: "christmas",
      title: "Festive Family Favorites",
      blurb: "Bright, bouncy songs for the whole family to sing loud.",
      songs: [
        {
          id: "feliz-navidad",
          certified: true,
          title: "Feliz Navidad",
          key: "C",
          time: "4/4",
          strum: "D – D U – U D U (upbeat)",
          credit: "Words & music: José Feliciano, 1970",
          accuracy: { grade: "A", note: "Standard Feliciano I–V–vi progression (chords-only)" },
          copyrighted: true,
          body: `
# Chorus
| F | G | C | Am |
| F | G | C | C |
| F | G | C | Am |
| F | G | C | C |

# Verse
| F | F | G | G |
| C | C | Am | Am |
| F | F | G | G |
| C | C | C | C |

> Go back and forth between the two parts as many times as you like, and end on C.
`,
        },
        {
          id: "mele-kalikimaka",
          title: "Mele Kalikimaka",
          key: "C",
          time: "4/4",
          strum: "D – D U – U D U (island strum, swing it)",
          credit: "Words & music: R. Alex Anderson, 1949",
          accuracy: { grade: "A", note: "Standard island-strum chart (chords-only)" },
          copyrighted: true,
          body: `
# Verse 1
| C | C | C | G7 |
| G7 | G7 | G7 | C |
| C7 | C7 | F | F |
| D7 | D7 | G7 | G7 |
| C | A7 | Dm | G7 |
| C | G7 | C | C |
`,
        },
        {
          id: "jingle-bells",
          title: "Jingle Bells",
          key: "G",
          time: "4/4",
          strum: "D U D U (bouncy)",
          credit: "Words & music: James Lord Pierpont, 1857",
          accuracy: { grade: "A", note: "Standard Pierpont singalong chart in G" },
          body: `
# Verse 1
[G]Dashing through the snow, in a one-horse open [C]sleigh,
[Am]O'er the fields we go, [D7]laughing all the [G]way.
[G]Bells on bobtail ring, making spirits [C]bright,
What [C]fun it is to [G]ride and sing a [A7]sleighing song to[D7]night! Oh!

# Chorus
[G]Jingle bells, jingle bells, jingle all the way!
[C]Oh, what fun it [G]is to ride in a [A7]one-horse open [D7]sleigh, hey!
[G]Jingle bells, jingle bells, jingle all the way!
[C]Oh, what fun it [G]is to ride in a [D7]one-horse open [G]sleigh!

# Verse 2
A [G]day or two ago, I thought I'd take a [C]ride,
And [Am]soon Miss Fanny Bright was [D7]seated by my [G]side;
The [G]horse was lean and lank, misfortune seemed his [C]lot,
He [C]got into a [G]drifted bank, and [A7]we, we got up[D7]set. Oh!

@Chorus
`,
        },
        {
          id: "up-on-the-housetop",
          title: "Up on the Housetop",
          key: "G",
          time: "4/4",
          strum: "D U D U (bouncy)",
          credit: "Words & music: Benjamin Hanby, 1864",
          accuracy: { grade: "A", note: "Syllable-audited from standard D chart (Guitar Scribble / Hanby), transposed to G" },
          body: `
# Verse 1
[G]Up on the housetop reindeer pause,
[C]Out jumps [G]good old [D]Santa Claus;
[G]Down through the chimney with lots of toys,
[C]All for the little [G]ones' [D7]Christmas [G]joys.

# Chorus
[C]Ho, ho, ho! [G]Who wouldn't go?
[D7]Ho, ho, ho! [G]Who wouldn't go?
[G]Up on the house[G7]top, [C]click, click, click,
[G]Down through the chimney with [D7]good Saint [G]Nick.

# Verse 2
[G]First comes the stocking of little Nell;
[C]Oh, dear [G]Santa, [D]fill it well;
[G]Give her a dolly that laughs and cries,
[C]One that will [G]open and [D7]shut her [G]eyes.

@Chorus

# Verse 3
[G]Next comes the stocking of little Will;
[C]Oh, just [G]see what a [D]glorious fill!
[G]Here is a hammer and lots of tacks,
[C]Also a [G]ball and a [D7]whip that [G]cracks.

@Chorus
`,
        },
        {
          id: "must-be-santa",
          title: "Must Be Santa",
          key: "G",
          time: "4/4",
          strum: "D – D U – U D U (lively)",
          credit: "Words & music: Hal Moore and Bill Fredericks, 1960",
          accuracy: { grade: "A", note: "Syllable-audited Moore/Fredericks call-and-response; chorus Am–D7–G–Em–C–D7–G (from C)" },
          copyrighted: true,
          body: `
> Call-and-response: question on G, answer on D back to G. After each pair of lines, stack another short tag on G (they pile up verse by verse), then the chorus.

# Call and response
| G | G | D | D |
| D | D | G | G |

# Tags (add one bar pair per verse; stay on G)
| G | G |

# Chorus
| Am | D7 | G | Em |
| C | D7 | G | G |

> Four verses in the usual set (beard, suit/cap, nose/ho-ho-ho, reindeer). Optional fifth verse modulates up (try A, then B) for the reindeer-name shout.
`,
        },
        {
          id: "frosty-the-snowman",
          title: "Frosty the Snowman",
          key: "C",
          time: "4/4",
          strum: "D – D U – U D U (bright swing)",
          credit: "Words & music: Steve Nelson and Jack Rollins, 1950",
          accuracy: { grade: "A", note: "Syllable-audited Nelson/Rollins C chart (common lead-sheet / Autry-style changes)" },
          copyrighted: true,
          body: `
# Verse
| C | F | C | C |
| F | G7 | C | Am |
| F | G7 | C | C |

# Bridge
| F | Em | Dm | G7 |
| C | C | G7 | E7 |
| Am | D7 | G7 | G7 |

# Verse (into bridge)
| C | F | C | C |
| F | G7 | C | Am |
| F | G7 | C | C7 |

@Bridge

# Closing verse
| C | F | C | C |
| F | G7 | C | Am |
| F | G7 | C | C |

# Thumpety tag
| C | C | C | G7 |
| C | C | G7 | C |

> Play Verse → Bridge → Verse (end C7) → Bridge → Closing verse → Thumpety. Capo 2 with Bb shapes if you want a brighter key.
`,
        },
        {
          id: "santa-claus-is-coming-to-town",
          title: "Santa Claus Is Coming to Town",
          key: "C",
          time: "4/4",
          strum: "D U D U (bouncy swing)",
          credit: "Words: Haven Gillespie · Music: J. Fred Coots, 1934",
          accuracy: { grade: "A", note: "Syllable-audited Coots/Gillespie C lead sheet (C7–F–Fm verse; C7–F / D7–G bridge)" },
          copyrighted: true,
          body: `
# Verse
| C | C7 | F | Fm |
| C | C7 | F | Fm |
| C | Am | Dm7 | G7 |
| C | G7 |

# Bridge
| C7 | F | C7 | F |
| D7 | G | Am | D7 |
| G7 | G7 |

# Verse (ending)
| C | C7 | F | Fm |
| C | C7 | F | Fm |
| C | Am | Dm7 | G7 |
| C | C |

> Fm is the color chord on “cry / why / nice”; if it's awkward, play F. End cold on C, or add a final G7–C tag.
`,
        },
        {
          id: "im-gettin-nothin-for-christmas",
          certified: true,
          title: "I'm Gettin' Nothin' for Christmas",
          aka: ["Nuttin' for Christmas"],
          key: "F",
          time: "4/4",
          strum: "D – D U – U D U (bouncy swing)",
          credit: "Words & music: Sid Tepper and Roy C. Bennett, 1955 · Also known as Nuttin' for Christmas · Popularized by Barry Gordon with Art Mooney",
          accuracy: { grade: "A", note: "Published key F; Matt's capo-5 verse and chorus hits transposed back" },
          copyrighted: true,
          body: `
> Original sheet is in F. Capo 5 with C shapes if Bb is awkward. Verse and chorus hits per Matt's correction.

# Intro
| F | C7 | F | C7 |

# Verse
| F | Bb | F | C7 F |
| F | Bb | F | C7 F |
| F | Bb | C7 | F |
| Dm | Gm | C7 | F |

# Chorus
| C7 F | C7 | F | C7 F |
| F | C7 | F | F |

@Verse

@Chorus

@Verse

@Chorus

# Coda
| Bb | Am | Gm | G7 |
| Gm | C7 | F | C7 F |

> Three verses, chorus after each, then the warning coda. Some arrangements open on the chorus.
`,
        },
        {
          id: "deck-the-halls",
          title: "Deck the Halls",
          key: "C",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Traditional Welsh melody · English words: Thomas Oliphant, 1862",
          accuracy: { grade: "A", note: "Standard traditional singalong chart in C" },
          body: `
# Verse 1
[C]Deck the halls with [G7]boughs of [C]holly,
[F]Fa la la la [C]la, la [G7]la la [C]la!
[C]'Tis the season [G7]to be [C]jolly,
[F]Fa la la la [C]la, la [G7]la la [C]la!
[G]Don we now our [C]gay apparel,
[C]Fa la la, [Am]la la la, [D7]la la [G]la.
[C]Troll the ancient [G7]Yuletide [C]carol,
[F]Fa la la la [C]la, la [G7]la la [C]la!

# Verse 2
[C]See the blazing [G7]Yule be[C]fore us,
[F]Fa la la la [C]la, la [G7]la la [C]la!
[C]Strike the harp and [G7]join the [C]chorus,
[F]Fa la la la [C]la, la [G7]la la [C]la!
[G]Follow me in [C]merry measure,
[C]Fa la la, [Am]la la la, [D7]la la [G]la.
[C]While I tell of [G7]Yuletide [C]treasure,
[F]Fa la la la [C]la, la [G7]la la [C]la!

# Verse 3
[C]Fast away the [G7]old year [C]passes,
[F]Fa la la la [C]la, la [G7]la la [C]la!
[C]Hail the new, ye [G7]lads and [C]lasses,
[F]Fa la la la [C]la, la [G7]la la [C]la!
[G]Sing we joyous, [C]all together,
[C]Fa la la, [Am]la la la, [D7]la la [G]la.
[C]Heedless of the [G7]wind and [C]weather,
[F]Fa la la la [C]la, la [G7]la la [C]la!
`,
        },
        {
          id: "we-wish-you-a-merry-christmas",
          title: "We Wish You a Merry Christmas",
          key: "G",
          time: "3/4",
          strum: "D – D U D U (lively waltz)",
          credit: "Traditional English carol",
          accuracy: { grade: "A", note: "Standard traditional waltz chart in G" },
          body: `
# Verse 1
We [G]wish you a merry [C]Christmas,
We [A7]wish you a merry [D]Christmas,
We [B7]wish you a merry [Em]Christmas,
And a [C]happy [D7]New [G]Year!

# Chorus
Good [G]tidings we [D]bring to [A7]you and your [D]kin;
Good [G]tidings for [D]Christmas and a [C]happy [D7]New [G]Year!

# Verse 2
Oh, [G]bring us some figgy [C]pudding,
Oh, [A7]bring us some figgy [D]pudding,
Oh, [B7]bring us some figgy [Em]pudding,
And a [C]cup of [D7]good [G]cheer!

@Chorus

# Verse 3
We [G]won't go until we [C]get some,
We [A7]won't go until we [D]get some,
We [B7]won't go until we [Em]get some,
So [C]bring some [D7]out [G]here!

@Chorus

@Verse 1
`,
        },
      ],
    },
    {
      id: "cozy",
      collection: "christmas",
      title: "Cozy Classics",
      blurb: "Slower songs that sound great on a single guitar or uke by the fire.",
      songs: [
        {
          id: "blue-christmas",
          title: "Blue Christmas",
          key: "C",
          time: "4/4",
          strum: "D – D U (slow swing)",
          credit: "Words & music: Billy Hayes and Jay W. Johnson, 1948 · Popularized by Elvis Presley, 1957",
          accuracy: { grade: "A", note: "Elvis-style chart transposed to C (C7–F–D7 turn; original often E)" },
          copyrighted: true,
          body: `
# Verse 1
| C | G7 | C | C |
| C7 | F | D7 | G7 |

# Verse 2
| C | G7 | C | C |
| C7 | F | D7 | G7 |
| C | C |

# Tag
| C7 | F | D7 | G7 |
| C | G7 | C | C |

> Slow and a little bluesy. Elvis recorded it in E — Transpose +4 (or capo 4 with these shapes) for that key.
`,
        },
        {
          id: "breath-of-heaven",
          title: "Breath of Heaven",
          key: "Bm",
          time: "4/4",
          strum: "D – D U (slow), or fingerpick",
          credit: "Words & music: Chris Eaton and Amy Grant, 1992",
          accuracy: { grade: "B", note: "Amy Grant–style chart in Bm (common guitar transcription; chords-only)" },
          copyrighted: true,
          body: `
# Verse
| Bm | G | Em | Bm |
| Bm | A | D | D |
| Em | Bm7 | G | G |
| A | G | A | Bm |

# Pre-chorus
| A | G | A | D |

# Chorus
| D | G | D | D |
| G | F#7 | Bm | A |
| D | G | D | D |
| G | F#7 | Bm | Em7 |
| A | Bm | G | Em |

> Quiet and prayerful. Capo 2 with Am shapes if Bm is awkward. Hold the last Bm a little longer.
`,
        },
        {
          id: "white-christmas",
          title: "White Christmas",
          key: "C",
          time: "4/4",
          strum: "D – D U (slow and easy)",
          credit: "Words & music: Irving Berlin, 1942",
          accuracy: { grade: "A", note: "Berlin lead-sheet harmony in C (C7–F–Fm; D7 into turnaround)" },
          copyrighted: true,
          body: `
# Verse 1
| C | Dm | G7 | F |
| G7 | C | C7 | F |
| Fm | C | Am | D7 |
| Dm | G7 | C | C |

# Verse 2
| C | Dm | G7 | F |
| G7 | C | C7 | F |
| Fm | C | Dm | G7 |
| C | C |

> If Fm is tricky, play F instead. Optional C#dim before the final Dm–G7 cadence.
`,
        },

        {
          id: "have-yourself-a-merry-little-christmas",
          title: "Have Yourself a Merry Little Christmas",
          key: "C",
          time: "4/4",
          strum: "D – D U (slow), or fingerpick",
          credit: "Words & music: Hugh Martin and Ralph Blane, 1944",
          accuracy: { grade: "B", note: "Standard Martin/Blane changes with 7ths (still a singalong, not full jazz)" },
          copyrighted: true,
          body: `
# Verse 1
| C Am7 | Dm7 G7 | C Am7 | Dm7 G7 |
| C Am7 | Dm7 G7 | E7 A7 | D7 G7 |

# Verse 2
| C Am7 | Dm7 G7 | C Am | Dm7 G7 |
| C Am | Dm7 E7 | Am | Am |

# Bridge
| Fmaj7 | Em7 | Dm7 G7 | Cmaj7 |
| Am | B7 | Em | G |
| Am7 | Dm7 | G7 | G7 |

# Verse 3
| C Am7 | Dm7 G7 | C Am7 | Dm7 G7 |
| C Am7 | Dm7 G7 | E7 Am | G7 |
| Fmaj7 | Dm7 G7 | C | C |

> Singalong chart with the usual 7ths. Jazz versions add more substitutions.
`,
        },

      ],
    },
  ],
};
