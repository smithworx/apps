// Song bodies use a small ChordPro-style format:
//   # Heading          starts a section (a heading with "Chorus" gets chorus styling)
//   [G]Silent night    chord sits over the syllable that follows it
//   | C | Dm7 G7 |     chord chart, one cell per bar
//   > note             small italic note
//   @Chorus            repeats an earlier section by its heading
//
// Songs marked `copyrighted: true` ship with chords and structure only. Their lyrics
// are still under copyright, so the player adds their own (saved in their browser).
window.SONGBOOK = {
  title: "Christmas Songbook",
  sections: [
    {
      id: "reverent",
      title: "Reverent & Christ-Centered Carols",
      blurb: "Quiet, worshipful carols about the birth of the Savior.",
      songs: [
        {
          id: "silent-night",
          title: "Silent Night",
          key: "G",
          time: "3/4",
          strum: "D – D U D U (gentle waltz)",
          credit: "Words: Joseph Mohr · English: John F. Young · Music: Franz Gruber · As in Hymns no. 204",
          body: `
> Lyrics follow Hymns no. 204. Guitar-friendly key of G (transpose if you want the hymnal pitch).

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
          title: "Away in a Manger",
          key: "F",
          time: "3/4",
          strum: "D – D U D U (waltz)",
          credit: "Words: Anon., ca. 1883 · Music: William J. Kirkpatrick (Cradle Song) · As in Hymns no. 206",
          body: `
> Uses the Cradle Song tune from Hymns no. 206 (not the Murray / Mueller tune). Capo 3 with D shapes if F is awkward.

# Verse 1
A[F]way in a manger, no [Bb]crib for his [F]bed,
The [C7]little Lord Jesus laid [Bb]down his sweet [F]head;
The [F]stars in the heavens looked [Bb]down where he [F]lay,
The [Bb]little Lord [F]Jesus, a[C7]sleep on the [F]hay.

# Verse 2
The [F]cattle are lowing; the [Bb]poor baby [F]wakes,
But [C7]little Lord Jesus, no [Bb]crying he [F]makes.
I [F]love thee, Lord Jesus; look [Bb]down from the [F]sky
And [Bb]stay by my [F]cradle till [C7]morning is [F]nigh.

# Verse 3
Be [F]near me, Lord Jesus; I [Bb]ask thee to [F]stay
Close [C7]by me forever, and [Bb]love me, I [F]pray.
Bless [F]all the dear children in [Bb]thy tender [F]care,
And [Bb]fit us for [F]heaven to [C7]live with thee [F]there.
`,
        },
        {
          id: "joy-to-the-world",
          title: "Joy to the World",
          key: "C",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Words: Isaac Watts; alt. William W. Phelps · Music: arr. Lowell Mason · As in Hymns no. 201",
          body: `
> LDS hymnal text (Phelps), not the common “heaven and nature sing” wording.

# Verse 1
[C]Joy to the [F]world, the [G]Lord is [C]come;
Let [F]earth re[G]ceive her [C]King!
Let [C]ev'ry heart prepare him room,
And Saints and angels sing,
And [G]Saints and angels sing,
And [C]Saints, and [F]Saints [C]and [G]angels [C]sing.

# Verse 2
[C]Rejoice! Re[F]joice when [G]Jesus [C]reigns,
And [F]Saints their [G]songs em[C]ploy,
While [C]fields and floods, rocks, hills, and plains
Repeat the sounding joy,
Re[G]peat the sounding joy,
Re[C]peat, re[F]peat the [C]sound[G]ing [C]joy.

# Verse 3
[C]No more will [F]sin and [G]sorrow [C]grow,
Nor [F]thorns in[G]fest the [C]ground;
He'll [C]come and make the blessings flow
Far as the curse was found,
Far [G]as the curse was found,
Far [C]as, far [F]as, the [C]curse [G]was [C]found.

# Verse 4
[C]Rejoice! Re[F]joice in the [G]Most [C]High,
While [F]Israel [G]spreads a[C]broad
Like [C]stars that glitter in the sky,
And ever worship God,
And [G]ever worship God,
And [C]ever, and [F]ever [C]wor[G]ship [C]God.
`,
        },
        {
          id: "o-come-all-ye-faithful",
          title: "Oh, Come, All Ye Faithful",
          key: "G",
          time: "4/4",
          strum: "D – D U (steady and strong)",
          credit: "Attr. John F. Wade · English: Frederick Oakeley · As in Hymns no. 202",
          body: `
> Title and verse 3 follow Hymns no. 202 (“Son of the Father,” not “Word of the Father”).

# Verse 1
Oh, [G]come, all ye [D]faithful, [G]joyful and [D]triumphant!
Oh, [Em]come ye, oh [D]come ye to [A7]Bethle[D]hem.
[G]Come and be[D]hold him, [G]born the [C]King of [D]angels;

# Chorus
Oh, [G]come, let us adore him;
Oh, [G]come, let us a[D]dore him;
Oh, [G]come, let us a[C]dore [G]him,
[D]Christ, [D7]the [G]Lord.

# Verse 2
Sing, [G]choirs of [D]angels, [G]sing in [D]exultation;
Sing, [Em]all ye cit[D]izens of [A7]heav'n a[D]bove!
[G]Glory to [D]God, [G]glory [C]in the [D]highest;

@Chorus

# Verse 3
Yea, [G]Lord, we [D]greet thee, [G]born this [D]happy morning;
[Em]Jesus, to [D]thee be all [A7]glory giv[D]en.
[G]Son of the [D]Father, [G]now in [C]flesh ap[D]pearing;

@Chorus
`,
        },
        {
          id: "angels-we-have-heard-on-high",
          title: "Angels We Have Heard on High",
          key: "F",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "French carol · As in Hymns no. 203",
          body: `
> Three verses as in Hymns no. 203. Gloria chords follow the usual sung melisma.

# Verse 1
[F]Angels we have [C]heard on [F]high
[F]Sweetly singing [C]o'er the [F]plains,
[F]And the mountains [C]in re[F]ply
[F]Echoing their [C]joyous [F]strains.

# Chorus
[F]Glo - [Dm]o - [Gm]o - [C]o - [F]o - [Bb]o - [C]o - ria,
[F]In ex[Bb]celsis [C]De - [F]o!
[F]Glo - [Dm]o - [Gm]o - [C]o - [F]o - [Bb]o - [C]o - ria,
[F]In ex[Bb]celsis [C]De - [F]o!

# Verse 2
[F]Shepherds, why this [C]jubi[F]lee?
[F]Why your joyous [C]strains pro[F]long?
[F]What the gladsome [C]tidings [F]be
[F]Which inspire your [C]heav'nly [F]song?

@Chorus

# Verse 3
[F]Come to Bethle[C]hem and [F]see
[F]Him whose birth the [C]angels [F]sing;
[F]Come, adore on [C]bended [F]knee
[F]Christ the Lord, the [C]newborn [F]King.

@Chorus
`,
        },
        {
          id: "with-wondering-awe",
          title: "With Wondering Awe",
          key: "G",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Anon., Laudis Corona, Boston, 1885 · As in Hymns no. 210",
          body: `
> Lyrics follow Hymns no. 210.

# Verse 1
With [G]wond'ring awe the [D]wisemen saw
The [G]star in heaven [C]springing,
And [G]with delight, in [D]peaceful night,
They [G]heard the [D]angels [G]singing:

# Chorus
[G]Hosanna, ho[C]sanna, ho[G]sanna [D]to his [G]name!

# Verse 2
By [G]light of star they [D]traveled far
To [G]seek the lowly [C]manger,
A [G]humble bed wherein was [D]laid
The [G]wondrous [D]little [G]Stranger.

@Chorus

# Verse 3
And [G]still is found, the [D]world around,
The [G]old and hallowed [C]story,
And [G]still is sung in [D]ev'ry tongue
The [G]angels' [D]song of [G]glory:

@Chorus

# Verse 4
The [G]heav'nly star its [D]rays afar
On [G]ev'ry land is [C]throwing,
And [G]shall not cease till [D]holy peace
In [G]all the [D]earth is [G]growing.

@Chorus
`,
        },
        {
          id: "i-heard-the-bells-on-christmas-day",
          title: "I Heard the Bells on Christmas Day",
          key: "C",
          time: "4/4",
          strum: "D – D U (steady)",
          credit: "Words: Henry Wadsworth Longfellow, 1864 · Music: John Baptiste Calkin (WALTHAM), 1872 · As in Hymns no. 214",
          body: `
> Follows the Calkin hymn tune used in Hymns no. 214 (not the later Johnny Marks setting).

# Verse 1
[C]I heard the bells on [G7]Christmas day
Their [C]old fa[Am]miliar [Dm]carols [G7]play,
And [C]wild and [F]sweet the [E7]words re[Am]peat
Of [F]peace on [C]earth, good [G7]will to [C]men.

# Verse 2
I [C]thought how, as the [G7]day had come,
The [C]belfries [Am]of all [Dm]Christen[G7]dom
Had [C]rolled a[F]long the [E7]unbroken [Am]song
Of [F]peace on [C]earth, good [G7]will to [C]men.

# Verse 3
And [C]in despair I [G7]bowed my head:
“There [C]is no [Am]peace on [Dm]earth,” I [G7]said,
“For [C]hate is [F]strong, and [E7]mocks the [Am]song
Of [F]peace on [C]earth, good [G7]will to [C]men.”

# Verse 4
Then [C]pealed the bells more [G7]loud and deep:
“God [C]is not [Am]dead, nor [Dm]doth He [G7]sleep;
The [C]wrong shall [F]fail, the [E7]right pre[Am]vail,
With [F]peace on [C]earth, good [G7]will to [C]men.”

# Verse 5
Till, [C]ringing, singing [G7]on its way,
The [C]world re[Am]volved from [Dm]night to [G7]day,
A [C]voice, a [F]chime, a [E7]chant sub[Am]lime,
Of [F]peace on [C]earth, good [G7]will to [C]men.
`,
        },
        {
          id: "o-holy-night",
          title: "O Holy Night",
          key: "C",
          time: "12/8",
          strum: "Slow arpeggios or D – – D U – (two per bar)",
          credit: "Words: Placide Cappeau, 1847 · Music: Adolphe Adam · English: John Sullivan Dwight, 1855",
          body: `
> The high note on "O night divine" is a big reach in C. Use Transpose if it's too high for the group.

# Verse 1
O [C]holy night! The [F]stars are brightly [C]shining,
It is the night of the dear [G]Savior's [C]birth.
Long lay the world in [F]sin and error [C]pining,
Till He ap[Em]peared and the [B7]soul felt its [Em]worth.
A [G7]thrill of hope, the [C]weary world rejoices,
For [G7]yonder breaks a [C]new and glorious morn.
[Am]Fall on your [Em]knees! O [Dm]hear the angel [Am]voices!
O [C]ni[G]ght di[C]vi[F]ne, O [C]night [G]when Christ was [C]born;
O [G]night di[C]vi[F]ne, O [C]night, [G7]O night di[C]vine.

# Verse 2
[C]Led by the light of [F]faith serenely [C]beaming,
With glowing hearts by His [G]cradle we [C]stand.
So led by light of a [F]star sweetly [C]gleaming,
Here came the [Em]wise men from [B7]Orient [Em]land.
The [G7]King of kings lay [C]thus in lowly manger,
In [G7]all our trials [C]born to be our friend.
[Am]He knows our [Em]need, to our [Dm]weakness is no [Am]stranger;
Be[C]hold [G]your [C]King! [F]Be[C]fore [G]Him lowly [C]bend!
Be[G]hold your [C]King! [F]Be[C]fore Him [G7]lowly [C]bend!

# Verse 3
[C]Truly He taught us to [F]love one an[C]other;
His law is love and His [G]gospel is [C]peace.
Chains shall He break, for the [F]slave is our [C]brother;
And in His [Em]name all op[B7]pression shall [Em]cease.
Sweet [G7]hymns of joy in [C]grateful chorus raise we,
Let [G7]all within us [C]praise His holy name.
[Am]Christ is the [Em]Lord! O [Dm]praise His name for[Am]ever!
His [C]pow[G]er and [C]glo[F]ry [C]ever[G]more pro[C]claim!
His [G]power and [C]glo[F]ry [C]ever[G7]more pro[C]claim!
`,
        },
        {
          id: "still-still-still",
          title: "Still, Still, Still",
          key: "C",
          time: "4/4",
          strum: "D – D U (gentle), or fingerpick",
          credit: "Austrian carol, 1865 · English transl. & arr. © 2025 Intellectual Reserve · Hymns—For Home and Church no. 1207",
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
          copyrighted: true,
          body: `
> Chords follow Children's Songbook no. 38 (key of F). Lyrics are copyrighted — use Add lyrics, or restore from private/lyrics.json on localhost.

# Verses 1–2
| F | C7 | F | C7 |
| F | C7 | F | F |
| Em | A7 | Dm | G7 |
| C7 | F | A7 | A7 |
| Dm | A7 | F | C7 |
| F | Em | A7 | Dm |
| C7 | F | F | F |

# Verse 3
| F | Bb | F | C7 |
| F | Dm | Gm | C7 |
| F | Em | A7 | Dm |
| C7 | F | F | F |
`,
        },
        {
          id: "we-three-kings",
          title: "We Three Kings",
          key: "Em",
          time: "3/4",
          strum: "D – D U D U (steady waltz)",
          credit: "Words & music: John Henry Hopkins Jr., 1857",
          body: `
> Verses stay in E minor; the chorus lifts into G major (relative major) and should resolve on G — not Em.

# Verse 1
[Em]We three kings of [B7]Orient [Em]are;
[Em]Bearing gifts we [B7]traverse a[Em]far,
[Em]Field and [D]fountain, [G]moor and mountain,
[Am]Following yon[B7]der [Em]star.

# Chorus
O [D7]star of wonder, [G]star of [C]night,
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
          body: `
> Two verses as in Hymns no. 209 (includes “Son of Righteousness,” not the common “Sun”).

# Verse 1
[G]Hark! the herald [D]angels [G]sing
[C]Glory [G]to the [D]newborn [G]King!
[G]Peace on earth and [D]mercy [G]mild,
[C]God and [G]sinners [D]recon[G]ciled!
[G]Joyful, all ye [C]nations, [G]rise;
[G]Join the triumph [C]of the [G]skies;
[C]With th'angelic [D]host pro[G]claim
[D]Christ is [G]born in [D]Bethle[G]hem!

# Chorus
[C]Hark! the herald [D]angels [G]sing
[C]Glory [G]to the [D]newborn [G]King!

# Verse 2
[G]Hail the heav'n-born [D]Prince of [G]Peace!
[C]Hail the [G]Son of [D]Righteous[G]ness!
[G]Light and life to [D]all he [G]brings,
[C]Ris'n with [G]heal[D]ing in his [G]wings.
[G]Mild he lays his [C]glory [G]by,
[G]Born that man no [C]more may [G]die;
[C]Born to raise the [D]sons of [G]earth,
[D]Born to [G]give them [D]second [G]birth.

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
          body: `
# Verse 1
[Em]God rest you merry, [C]gentlemen, let [G]nothing you dis[D]may,
Re[Em]member Christ our [C]Savior was [G]born on Christmas [B7]Day
To [Am]save us all from [Em]Satan's pow'r when [G]we were gone a[D]stray.
O [G]tidings of [D]comfort and [Em]joy, comfort and [D]joy;
O [G]tidings of [D]comfort and [Em]joy.

# Verse 2
From [Em]God our heavenly [C]Father a [G]blessed angel [D]came,
And [Em]unto certain [C]shepherds brought [G]tidings of the [B7]same,
How [Am]that in Bethle[Em]hem was born the [G]Son of God by [D]name.
O [G]tidings of [D]comfort and [Em]joy, comfort and [D]joy;
O [G]tidings of [D]comfort and [Em]joy.

# Verse 3
"Fear [Em]not, then," said the [C]angel, "Let [G]nothing you [D]affright;
This [Em]day is born a [C]Savior of a [G]pure virgin [B7]bright,
To [Am]free all those who [Em]trust in Him from [G]Satan's pow'r and [D]might."
O [G]tidings of [D]comfort and [Em]joy, comfort and [D]joy;
O [G]tidings of [D]comfort and [Em]joy.

# Verse 4
Now [Em]to the Lord sing [C]praises, all [G]you within this [D]place,
And [Em]with true love and [C]brotherhood each [G]other now em[B7]brace;
This [Am]holy tide of [Em]Christmas all [G]others doth de[D]face.
O [G]tidings of [D]comfort and [Em]joy, comfort and [D]joy;
O [G]tidings of [D]comfort and [Em]joy.
`,
        },
      ],
    },
    {
      id: "festive",
      title: "Upbeat & Festive Family Favorites",
      blurb: "Bright, bouncy songs for the whole family to sing loud.",
      songs: [
        {
          id: "feliz-navidad",
          title: "Feliz Navidad",
          key: "C",
          time: "4/4",
          strum: "D – D U – U D U (upbeat)",
          credit: "Words & music: José Feliciano, 1970",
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
          id: "deck-the-halls",
          title: "Deck the Halls",
          key: "C",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Traditional Welsh melody · English words: Thomas Oliphant, 1862",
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
      title: "Warm & Cozy Acoustic Classics",
      blurb: "Slower songs that sound great on a single guitar or uke by the fire.",
      songs: [
        {
          id: "blue-christmas",
          title: "Blue Christmas",
          key: "C",
          time: "4/4",
          strum: "D – D U (slow swing)",
          credit: "Words & music: Billy Hayes and Jay W. Johnson, 1948 · Popularized by Elvis Presley, 1957",
          copyrighted: true,
          body: `
# Verse 1
| C | G7 | C | C |
| C | G7 | C | C |
| F | C | F | C |
| G7 | G7 | C | C |

# Verse 2
| C | G7 | C | C |
| C | G7 | C | C |
| F | C | F | C |
| G7 | G7 | C | C |

# Verse 3
| C | G7 | C | C |
| C | G7 | C | C |
| F | C | F | C |
| G7 | G7 | C | C |

> Slow and a little bluesy. Elvis sang it closer to E — use Transpose if you want that feel.
`,
        },
        {
          id: "breath-of-heaven",
          title: "Breath of Heaven",
          key: "G",
          time: "4/4",
          strum: "D – D U (slow), or fingerpick",
          credit: "Words & music: Chris Eaton and Amy Grant, 1992",
          copyrighted: true,
          body: `
# Verse
| G | C | Em | D |
| G | C | Em | D |
| Am | Em | C | D |
| G | C | Em | D |

# Chorus
| C | D | G | Em |
| C | D | Em | Em |
| C | D | G | Em |
| C | D | G | G |

# Bridge
| Am | Em | C | D |
| Am | Em | C | D |

> Quiet and prayerful. Hold the last G a little longer.
`,
        },
        {
          id: "white-christmas",
          title: "White Christmas",
          key: "C",
          time: "4/4",
          strum: "D – D U (slow and easy)",
          credit: "Words & music: Irving Berlin, 1942",
          copyrighted: true,
          body: `
# Verse 1
| C | C | Dm | G7 |
| F | G7 | C | C |
| C7 | C7 | F | Fm |
| C | Am | Dm | G7 |

# Verse 2
| C | C | Dm | G7 |
| F | G7 | C | C |
| C7 | C7 | F | Fm |
| C | Dm | G7 | C |

> If Fm is tricky, play F instead.
`,
        },
        {
          id: "the-first-noel",
          title: "The First Noel",
          key: "C",
          time: "3/4",
          strum: "D – D U D U (waltz)",
          credit: "Traditional English carol · As in Hymns no. 213",
          body: `
> Two verses as in Hymns no. 213.

# Verse 1
The [C]first No[G]el the [F]angel did [C]say
Was to [F]certain poor [C]shepherds in [F]fields as they [C]lay,
In [C]fields where they [G]lay [F]keeping their [C]sheep
On a [F]cold winter's [C]night that [F]was [G]so [C]deep.

# Chorus
No[C]el, No[G]el, No[F]el, No[C]el!
[F]Born is the [C]King of [F]Is[G]ra[C]el!

# Verse 2
They [C]looked up [G]and [F]saw a [C]star
[F]Shining in the [C]East be[F]yond them [C]far,
And [C]to the [G]earth it [F]gave great [C]light,
And [F]so it con[C]tinued [F]both [G]day and [C]night.

@Chorus
`,
        },
        {
          id: "have-yourself-a-merry-little-christmas",
          title: "Have Yourself a Merry Little Christmas",
          key: "C",
          time: "4/4",
          strum: "D – D U (slow), or fingerpick",
          credit: "Words & music: Hugh Martin and Ralph Blane, 1944",
          copyrighted: true,
          body: `
# Verse 1
| C Am | Dm G7 | C Am | Dm G7 |
| C Am | Dm G7 | E7 | Am G7 |

# Verse 2
| C Am | Dm G7 | C Am | Dm G7 |
| C Am | Dm G7 | Em A7 | Dm G7 |

# Bridge
| F | Em | Dm G7 | C |
| Am | E7 | Dm D7 | G7 |

# Verse 3
| C Am | Dm G7 | C Am | Dm G7 |
| C Am | Dm G7 | Em A7 | Dm G7 |
| C | C |

> These are simplified chords for a singalong. Jazz versions use richer chords.
`,
        },
        {
          id: "go-tell-it-on-the-mountain",
          title: "Go Tell It on the Mountain",
          key: "G",
          time: "4/4",
          strum: "D – D U – U D U (spirited)",
          credit: "African American spiritual · Verses: John Wesley Work Jr., 1907 · Also in Hymns—For Home and Church",
          body: `
# Chorus
[G]Go, tell it on the [C]moun[G]tain,
[D7]Over the hills and [G]everywhere;
[G]Go, tell it on the [C]moun[G]tain
That [A7]Jesus Christ is [D7]born.

# Verse 1
While [G]shepherds [C]kept their [G]watching
[D7]O'er silent flocks by [G]night,
Be[G]hold through[C]out the [G]heavens
There [A7]shone a holy [D7]light.

@Chorus

# Verse 2
The [G]shepherds [C]feared and [G]trembled
[D7]When lo! above the [G]earth
Rang [G]out the [C]angel [G]chorus
That [A7]hailed our Savior's [D7]birth.

@Chorus

# Verse 3
Down [G]in a [C]lowly [G]manger
The [D7]humble Christ was [G]born,
And [G]God sent [C]us sal[G]vation
That [A7]blessed Christmas [D7]morn.

@Chorus
`,
        },
      ],
    },
  ],
};
