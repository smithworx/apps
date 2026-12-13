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
          credit: "Words: Joseph Mohr, 1818 · Music: Franz Xaver Gruber · English: John Freeman Young",
          body: `
# Verse 1
[G]Silent night, holy night,
[D7]All is calm, [G]all is bright.
[C]Round yon virgin [G]mother and child,
[C]Holy infant so [G]tender and mild,
[D7]Sleep in heavenly [G]peace,
[G]Sleep in [D7]heavenly [G]peace.

# Verse 2
[G]Silent night, holy night,
[D7]Shepherds quake [G]at the sight;
[C]Glories stream from [G]heaven afar,
[C]Heavenly hosts sing Al[G]leluia!
[D7]Christ the Savior is [G]born!
[G]Christ the [D7]Savior is [G]born!

# Verse 3
[G]Silent night, holy night,
[D7]Son of God, [G]love's pure light;
[C]Radiant beams from [G]Thy holy face,
[C]With the dawn of re[G]deeming grace,
[D7]Jesus, Lord, at Thy [G]birth,
[G]Jesus, [D7]Lord, at Thy [G]birth.
`,
        },
        {
          id: "away-in-a-manger",
          title: "Away in a Manger",
          key: "G",
          time: "3/4",
          strum: "D – D U D U (waltz)",
          credit: "Words: Anonymous, 1885 (v. 3 attr. John T. McFarland) · Music: William J. Kirkpatrick, 1895",
          body: `
# Verse 1
A[G]way in a manger, no [C]crib for a [G]bed,
The [D7]little Lord Jesus laid [C]down His sweet [G]head.
The [G]stars in the bright sky looked [C]down where He [G]lay,
The [C]little Lord [G]Jesus, a[D7]sleep on the [G]hay.

# Verse 2
The [G]cattle are lowing, the [C]Baby a[G]wakes,
But [D7]little Lord Jesus, no [C]crying He [G]makes;
I [G]love Thee, Lord Jesus! Look [C]down from the [G]sky,
And [C]stay by my [G]cradle till [D7]morning is [G]nigh.

# Verse 3
Be [G]near me, Lord Jesus, I [C]ask Thee to [G]stay
Close [D7]by me forever, and [C]love me, I [G]pray.
Bless [G]all the dear children in [C]Thy tender [G]care,
And [C]fit us for [G]heaven to [D7]live with Thee [G]there.
`,
        },
        {
          id: "joy-to-the-world",
          title: "Joy to the World",
          key: "C",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Words: Isaac Watts, 1719 · Music: arr. Lowell Mason, 1839",
          body: `
# Verse 1
[C]Joy to the [F]world! The [G]Lord is [C]come;
Let [F]earth re[G]ceive her [C]King;
Let [C]every heart prepare Him room,
And heaven and nature sing,
And [G]heaven and nature sing,
And [C]heaven, and [F]heaven, [C]and [G]nature [C]sing.

# Verse 2
[C]Joy to the [F]earth! The [G]Savior [C]reigns;
Let [F]men their [G]songs em[C]ploy;
While [C]fields and floods, rocks, hills, and plains
Repeat the sounding joy,
Re[G]peat the sounding joy,
Re[C]peat, re[F]peat, the [C]sound[G]ing [C]joy.

# Verse 3
[C]No more let [F]sins and [G]sorrows [C]grow,
Nor [F]thorns in[G]fest the [C]ground;
He [C]comes to make His blessings flow
Far as the curse is found,
Far [G]as the curse is found,
Far [C]as, far [F]as, the [C]curse [G]is [C]found.

# Verse 4
[C]He rules the [F]world with [G]truth and [C]grace,
And [F]makes the [G]nations [C]prove
The [C]glories of His righteousness,
And wonders of His love,
And [G]wonders of His love,
And [C]wonders, [F]wonders, [C]of [G]His [C]love.
`,
        },
        {
          id: "o-come-all-ye-faithful",
          title: "O Come, All Ye Faithful",
          key: "G",
          time: "4/4",
          strum: "D – D U (steady and strong)",
          credit: "Latin hymn attr. John Francis Wade, c. 1743 · English: Frederick Oakeley, 1841",
          body: `
# Verse 1
O [G]come, all ye [D]faithful, [G]joyful and [D]triumphant,
O [Em]come ye, O [D]come ye to [A7]Bethle[D]hem;
[G]Come and be[D]hold Him, [G]born the [C]King of [D]angels;

# Chorus
O [G]come, let us adore Him,
O [G]come, let us a[D]dore Him,
O [G]come, let us a[C]dore [G]Him,
[D]Christ [D7]the [G]Lord.

# Verse 2
Sing, [G]choirs of [D]angels, [G]sing in [D]exultation;
Sing, [Em]all ye cit[D]izens of [A7]heaven a[D]bove!
[G]Glory to [D]God, all [G]glory [C]in the [D]highest;

@Chorus

# Verse 3
Yea, [G]Lord, we [D]greet Thee, [G]born this [D]happy morning;
[Em]Jesus, to [D]Thee be all [A7]glory giv[D]en;
[G]Word of the [D]Father, [G]now in [C]flesh ap[D]pearing;

@Chorus
`,
        },
        {
          id: "angels-we-have-heard-on-high",
          title: "Angels We Have Heard on High",
          key: "F",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Traditional French carol · English: James Chadwick, 1862",
          body: `
# Verse 1
[F]Angels we have [C]heard on [F]high,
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
[F]Which inspire your [C]heavenly [F]song?

@Chorus

# Verse 3
[F]Come to Bethle[C]hem and [F]see
[F]Him whose birth the [C]angels [F]sing;
[F]Come, adore on [C]bended [F]knee
[F]Christ the Lord, the [C]newborn [F]King.

@Chorus

# Verse 4
[F]See Him in a [C]manger [F]laid,
[F]Whom the choirs of [C]angels [F]praise;
[F]Mary, Joseph, [C]lend your [F]aid,
[F]While our hearts in [C]love we [F]raise.

@Chorus
`,
        },
        {
          id: "with-wondering-awe",
          title: "With Wondering Awe",
          key: "G",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Anon., Laudis Corona, Boston, 1885",
          body: `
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
          credit: "Words: Henry Wadsworth Longfellow, 1864 · Music: John Baptiste Calkin (WALTHAM), 1872",
          body: `
> These chords follow the older Calkin hymn tune (public domain), not the later Johnny Marks setting.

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
          key: "G",
          time: "3/4",
          strum: "D – D U D U (gentle waltz)",
          credit: "Traditional Austrian carol · English words: various",
          body: `
# Verse 1
[G]Still, still, [D]still,
[G]One can hear the falling snow.
For Jo[C]seph gathers [G]Joseph gathers
[Am]Mary and her [D]child so [G]dear.
[G]Still, still, [D]still,
[G]One can hear the falling snow.

# Verse 2
[G]Sleep, sleep, [D]sleep,
[G]Holy Infant gently sleep.
While [C]angels in the [G]heavens keep
Their [Am]loving watch a[D]round the [G]sheep.
[G]Sleep, sleep, [D]sleep,
[G]Holy Infant gently sleep.

# Verse 3
[G]Dream, dream, [D]dream,
[G]Of the joyous day to come.
While [C]guardian angels [G]through the night
Keep [Am]watch beside Thee [D]till the [G]light.
[G]Dream, dream, [D]dream,
[G]Of the joyous day to come.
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
# Verse 1
[Em]We three kings of [D]Orient [Em]are;
[Em]Bearing gifts we [D]traverse a[Em]far,
Field and [G]fountain, [D]moor and [G]mountain,
[Am]Following yon[B7]der [Em]star.

# Chorus
O [D]star of wonder, [G]star of [D]night,
[G]Star with royal [D]beauty bright,
[Em]Westward [D]leading, [C]still pro[G]ceeding,
[Am]Guide us to thy [B7]perfect [Em]light.

# Verse 2
[Em]Born a King on [D]Bethlehem's [Em]plain,
[Em]Gold I bring to [D]crown Him a[Em]gain,
King for[G]ever, [D]ceasing [G]never
[Am]Over us [B7]all to [Em]reign.

@Chorus

# Verse 3
[Em]Frankincense to [D]offer have [Em]I;
[Em]Incense owns a [D]Deity [Em]nigh;
Prayer and [G]praising, [D]all men [G]raising,
[Am]Worship Him, [B7]God on [Em]high.

@Chorus

# Verse 4
[Em]Myrrh is mine: its [D]bitter per[Em]fume
[Em]Breathes a life of [D]gathering [Em]gloom;
Sorrowing, [G]sighing, [D]bleeding, [G]dying,
[Am]Sealed in the [B7]stone-cold [Em]tomb.

@Chorus

# Verse 5
[Em]Glorious now be[D]hold Him a[Em]rise,
[Em]King and God and [D]sacri[Em]fice;
Alle[G]luia, [D]Alle[G]luia!
[Am]Sounds through the [B7]earth and [Em]skies.

@Chorus
`,
        },
        {
          id: "hark-the-herald-angels-sing",
          title: "Hark! the Herald Angels Sing",
          key: "G",
          time: "4/4",
          strum: "D – D U – U D U",
          credit: "Words: Charles Wesley, 1739 · Music: Felix Mendelssohn, 1840 · Adapt. William H. Cummings",
          body: `
# Verse 1
[G]Hark! the herald [D]angels [G]sing,
[C]"Glory [G]to the [D]newborn [G]King!
[G]Peace on earth and [D]mercy [G]mild,
[C]God and [G]sinners [D]recon[G]ciled!"
[G]Joyful, all ye [C]nations, [G]rise,
[G]Join the triumph [C]of the [G]skies;
[C]With th'angelic [D]host pro[G]claim,
[D]"Christ is [G]born in [D]Bethle[G]hem!"
[C]Hark! the herald [D]angels [G]sing,
[C]"Glory [G]to the [D]newborn [G]King!"

# Verse 2
[G]Christ, by highest [D]heaven a[G]dored;
[C]Christ, the [G]ever[D]lasting [G]Lord!
[G]Late in time be[D]hold Him [G]come,
[C]Offspring [G]of the [D]virgin's [G]womb.
[G]Veiled in flesh the [C]Godhead [G]see;
[G]Hail th'incarnate [C]Dei[G]ty,
[C]Pleased as man with [D]men to [G]dwell,
[D]Jesus, [G]our Em[D]manu[G]el.
[C]Hark! the herald [D]angels [G]sing,
[C]"Glory [G]to the [D]newborn [G]King!"

# Verse 3
[G]Hail the heaven-born [D]Prince of [G]Peace!
[C]Hail the [G]Sun of [D]Righteous[G]ness!
[G]Light and life to [D]all He [G]brings,
[C]Risen [G]with [D]healing in His [G]wings.
[G]Mild He lays His [C]glory [G]by,
[G]Born that man no [C]more may [G]die,
[C]Born to raise the [D]sons of [G]earth,
[D]Born to [G]give them [D]second [G]birth.
[C]Hark! the herald [D]angels [G]sing,
[C]"Glory [G]to the [D]newborn [G]King!"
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
          credit: "Traditional English carol, published 1823",
          body: `
# Verse 1
The [C]first No[G]el, the [F]angel did [C]say,
Was to [F]certain poor [C]shepherds in [F]fields as they [C]lay;
In [C]fields where they [G]lay [F]keeping their [C]sheep,
On a [F]cold winter's [C]night that [F]was [G]so [C]deep.

# Chorus
No[C]el, No[G]el, No[F]el, No[C]el,
[F]Born is the [C]King of [F]Is[G]ra[C]el.

# Verse 2
They [C]looked up [G]and [F]saw a [C]star
[F]Shining in the [C]east, be[F]yond them [C]far;
And [C]to the [G]earth it [F]gave great [C]light,
And [F]so it con[C]tinued [F]both [G]day and [C]night.

@Chorus

# Verse 3
And [C]by the [G]light of [F]that same [C]star
Three [F]Wise Men [C]came from [F]country [C]far;
To [C]seek for a [G]King was [F]their in[C]tent,
And to [F]follow the [C]star wher[F]ev[G]er it [C]went.

@Chorus

# Verse 4
Then [C]let us [G]all with [F]one ac[C]cord
Sing [F]praises [C]to our [F]heavenly [C]Lord;
That [C]hath made [G]heaven and [F]earth of [C]naught,
And [F]with His [C]blood man[F]kind [G]hath [C]bought.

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
          credit: "African American spiritual · Verses: John Wesley Work Jr., 1907",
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
