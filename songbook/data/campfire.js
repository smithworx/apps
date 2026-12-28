// Campfire collection. Same song format and rules as data/songs.js.
//
// Rights: only traditional songs whose words were published before 1931 carry full lyrics
// here, and each credit names the source and year. Anything newer is `copyrighted: true`
// (chords only, lyrics in private/lyrics.json). When in doubt, chords only.
window.SONGBOOK.collections.push({
  id: "campfire",
  title: "Campfire",
  blurb: "Folk songs, cowboy ballads and spirituals for a guitar circle.",
  season: null,
  theme: "campfire",
});

window.SONGBOOK.sections.push(
  {
    id: "campfire-singalongs",
    collection: "campfire",
    title: "Singalong Favorites",
    blurb: "Big, easy choruses that everyone already knows.",
    songs: [
      {
        id: "oh-susanna",
        title: "Oh! Susanna",
        key: "G",
        time: "2/4",
        strum: "D – D U (bouncy two-step)",
        credit: "Words & music: Stephen Foster, 1848 · Public domain · Usual modern verse set; the minstrel-dialect verse is left out",
        accuracy: { grade: "B", note: "Standard I–IV–V7 singalong chart; not yet checked by Matt" },
        body: `
# Verse 1
I [G]come from Alabama with my [D7]banjo on my [G]knee,
I'm [G]going to Louisiana, my [D7]true love for to [G]see.
It [G]rained all night the day I left, the [D7]weather it was [G]dry;
The [G]sun so hot I froze to death; Su[D7]sanna, don't you [G]cry.

# Chorus
Oh, Su[C]sanna, oh, [G]don't you cry for [D7]me,
For I [G]come from Alabama with my [D7]banjo on my [G]knee.

# Verse 2
I [G]had a dream the other night, when [D7]everything was [G]still;
I [G]thought I saw Susanna a-[D7]coming down the [G]hill.
The [G]buckwheat cake was in her mouth, the [D7]tear was in her [G]eye;
Says [G]I, I'm coming from the South, Su[D7]sanna, don't you [G]cry.

@Chorus

# Verse 3
I [G]soon will be in New Orleans, and [D7]then I'll look a[G]round,
And [G]when I find Susanna, I will [D7]fall upon the [G]ground.
But [G]if I do not find her, then I [D7]surely will [G]die,
And [G]when I'm dead and buried, oh, Su[D7]sanna, don't you [G]cry.

@Chorus
`,
      },
      {
        id: "clementine",
        title: "Oh My Darling, Clementine",
        aka: ["Clementine"],
        key: "G",
        time: "3/4",
        strum: "D – D U D U (waltz)",
        credit: "Words & music: Percy Montrose, 1884 · Public domain",
        accuracy: { grade: "B", note: "Standard two-chord singalong chart; not yet checked by Matt" },
        body: `
# Verse 1
In a [G]cavern, in a canyon, excavating for a [D7]mine,
Dwelt a [D7]miner, forty-[G]niner, and his [D7]daughter Clemen[G]tine.

# Chorus
Oh my [G]darling, oh my darling, oh my darling Clemen[D7]tine,
You are [D7]lost and gone for[G]ever, dreadful [D7]sorry, Clemen[G]tine.

# Verse 2
Light she [G]was and like a fairy, and her shoes were number [D7]nine;
Herring [D7]boxes, without [G]topses, sandals [D7]were for Clemen[G]tine.

@Chorus

# Verse 3
Drove she [G]ducklings to the water ev'ry morning just at [D7]nine;
Hit her [D7]foot against a [G]splinter, fell in[D7]to the foaming [G]brine.

@Chorus

# Verse 4
Ruby [G]lips above the water, blowing bubbles soft and [D7]fine;
But, a[D7]las, I was no [G]swimmer, so I [D7]lost my Clemen[G]tine.

@Chorus
`,
      },
      {
        id: "shell-be-coming-round-the-mountain",
        title: "She'll Be Coming 'Round the Mountain",
        key: "G",
        time: "2/4",
        strum: "D – D U (driving)",
        credit: "Traditional American · As in Carl Sandburg, The American Songbag, 1927 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 singalong chart; not yet checked by Matt" },
        body: `
> Each verse follows the same pattern. Add the shouts after each line if your group likes them.

# Verse 1
She'll be [G]coming 'round the mountain when she comes,
She'll be coming 'round the mountain when she [D7]comes,
She'll be [G]coming 'round the mountain, she'll be [C]coming 'round the mountain,
She'll be [D7]coming 'round the mountain when she [G]comes.

# Verse 2
She'll be [G]driving six white horses when she comes,
She'll be driving six white horses when she [D7]comes,
She'll be [G]driving six white horses, she'll be [C]driving six white horses,
She'll be [D7]driving six white horses when she [G]comes.

# Verse 3
Oh, we'll [G]all go out to meet her when she comes,
Oh, we'll all go out to meet her when she [D7]comes,
Oh, we'll [G]all go out to meet her, oh, we'll [C]all go out to meet her,
Oh, we'll [D7]all go out to meet her when she [G]comes.

# Verse 4
We will [G]kill the old red rooster when she comes,
We will kill the old red rooster when she [D7]comes,
We will [G]kill the old red rooster, we will [C]kill the old red rooster,
We will [D7]kill the old red rooster when she [G]comes.

# Verse 5
And we'll [G]all have chicken and dumplings when she comes,
And we'll all have chicken and dumplings when she [D7]comes,
And we'll [G]all have chicken and dumplings, and we'll [C]all have chicken and dumplings,
And we'll [D7]all have chicken and dumplings when she [G]comes.
`,
      },
      {
        id: "daisy-bell",
        title: "Daisy Bell",
        aka: ["Bicycle Built for Two", "Daisy, Daisy"],
        key: "G",
        time: "3/4",
        strum: "D – D U D U (waltz)",
        credit: "Words & music: Harry Dacre, 1892 · Public domain",
        accuracy: { grade: "C", note: "Simplified singalong chart for the chorus; not yet checked by Matt" },
        body: `
> Most circles sing just the chorus, twice.

# Chorus
[G]Daisy, Daisy, [C]give me your answer, [G]do.
[D]I'm half [G]crazy, [A7]all for the love of [D]you.
It [D7]won't be a [G]stylish marriage, I [C]can't afford a [G]carriage,
But you'll [C]look sweet up[G]on the [D7]seat
Of a [G]bicycle [D7]built for [G]two.
`,
      },
      {
        id: "take-me-out-to-the-ball-game",
        title: "Take Me Out to the Ball Game",
        key: "C",
        time: "3/4",
        strum: "D – D U D U (waltz)",
        credit: "Words: Jack Norworth · Music: Albert Von Tilzer, 1908 · Public domain",
        accuracy: { grade: "C", note: "Simplified singalong chart for the chorus; not yet checked by Matt" },
        body: `
> The 1908 chorus, the part everyone sings at the seventh-inning stretch.

# Chorus
Take me [C]out to the ball game, take me [G7]out with the crowd;
[C]Buy me some peanuts and [A7]Cracker Jack,
I don't [D7]care if I never get [G7]back.
Let me [C]root, root, root for the [F]home team;
If they [C]don't win, it's a [A7]shame.
For it's [D7]one, [G7]two, three strikes, you're [C]out
At the old ball game.
`,
      },
      {
        id: "row-row-row-your-boat",
        title: "Row, Row, Row Your Boat",
        key: "G",
        time: "6/8",
        strum: "D – U D – U (rolling)",
        credit: "Traditional · Published by Eliphalet Oram Lyte, 1881 · Public domain",
        accuracy: { grade: "B", note: "One-chord round with a V7 turnaround; not yet checked by Matt" },
        body: `
> Sing it as a round: the next group starts when the first group reaches "gently."

# Round
[G]Row, row, row your boat
Gently down the stream.
Merrily, merrily, merrily, merrily,
[D7]Life is but a [G]dream.
`,
      },
    ],
  },
  {
    id: "campfire-ballads",
    collection: "campfire",
    title: "Cowboy & Folk Ballads",
    blurb: "Slow story songs for when the fire burns down.",
    songs: [
      {
        id: "home-on-the-range",
        title: "Home on the Range",
        key: "G",
        time: "3/4",
        strum: "D – D U D U (easy waltz)",
        credit: "Words: Brewster Higley, 1873 · Music: Daniel E. Kelley · As in John Lomax, Cowboy Songs, 1910 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 cowboy-waltz chart; not yet checked by Matt" },
        body: `
# Verse 1
Oh, [G]give me a home where the [C]buffalo roam,
Where the [G]deer and the antelope [D7]play,
Where [G]seldom is heard a [C]discouraging word,
And the [G]skies are not [D7]cloudy all [G]day.

# Chorus
[G]Home, [D7]home on the [G]range,
Where the deer and the antelope [D7]play,
Where [G]seldom is heard a [C]discouraging word,
And the [G]skies are not [D7]cloudy all [G]day.

# Verse 2
Where the [G]air is so pure, and the [C]zephyrs so free,
And the [G]breezes so balmy and [D7]light,
That I [G]would not exchange my [C]home on the range
For [G]all of the [D7]cities so [G]bright.

@Chorus

# Verse 3
How [G]often at night when the [C]heavens are bright
With the [G]light from the glittering [D7]stars,
Have I [G]stood there amazed, and [C]asked as I gazed
If their [G]glory ex[D7]ceeds that of [G]ours.

@Chorus
`,
      },
      {
        id: "red-river-valley",
        title: "Red River Valley",
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (slow)",
        credit: "Traditional cowboy song · Earlier as In the Bright Mohawk Valley, 1896 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart; not yet checked by Matt" },
        body: `
# Verse 1
From this [G]valley they say you are going;
We will miss your bright eyes and sweet [D7]smile,
For they [G]say you are taking the [C]sunshine
That has [D7]brightened our pathway a [G]while.

# Chorus
Come and [G]sit by my side if you love me;
Do not hasten to bid me a[D7]dieu.
But re[G]member the Red River [C]Valley,
And the [D7]cowboy that loved you so [G]true.

# Verse 2
Won't you [G]think of the valley you're leaving?
Oh, how lonely, how sad it will [D7]be.
Oh, think [G]of the fond heart you are [C]breaking,
And the [D7]grief you are causing to [G]me.

@Chorus
`,
      },
      {
        id: "down-in-the-valley",
        title: "Down in the Valley",
        key: "G",
        time: "3/4",
        strum: "D – D U D U (slow waltz)",
        credit: "Traditional American (Kentucky) · Public domain",
        accuracy: { grade: "B", note: "Standard two-chord waltz chart; not yet checked by Matt" },
        body: `
# Verse 1
[G]Down in the valley, the valley so [D7]low,
Hang your head over, hear the wind [G]blow.
Hear the wind blow, dear, hear the wind [D7]blow;
Hang your head over, hear the wind [G]blow.

# Verse 2
[G]Roses love sunshine, violets love [D7]dew;
Angels in heaven know I love [G]you.
Know I love you, dear, know I love [D7]you;
Angels in heaven know I love [G]you.

# Verse 3
[G]If you don't love me, love whom you [D7]please;
Throw your arms 'round me, give my heart [G]ease.
Give my heart ease, dear, give my heart [D7]ease;
Throw your arms 'round me, give my heart [G]ease.

# Verse 4
[G]Build me a castle forty feet [D7]high,
So I can see her as she rides [G]by.
As she rides by, dear, as she rides [D7]by,
So I can see her as she rides [G]by.
`,
      },
      {
        id: "shenandoah",
        title: "Shenandoah",
        key: "D",
        time: "4/4",
        strum: "D – – – D – – – (slow, let it ring)",
        credit: "Traditional American river and sea song, 19th century · Public domain",
        accuracy: { grade: "C", note: "Simplified chart; harmonies vary between versions; not yet checked by Matt" },
        body: `
# Verse 1
Oh [D]Shenandoah, I [G]long to [D]see you,
[Bm]Away, you [G]rolling [D]river.
Oh [D]Shenandoah, I [Bm]long to [G]see you,
A[D]way, I'm [Bm]bound a[A]way, 'cross the [G]wide Mis[A7]sour[D]i.

# Verse 2
Oh [D]Shenandoah, I [G]love your [D]daughter,
[Bm]Away, you [G]rolling [D]river.
For [D]her I'd cross your [Bm]roaming [G]waters,
A[D]way, I'm [Bm]bound a[A]way, 'cross the [G]wide Mis[A7]sour[D]i.

# Verse 3
'Tis [D]seven years since [G]last I've [D]seen you,
[Bm]Away, you [G]rolling [D]river.
'Tis [D]seven years since [Bm]last I've [G]seen you,
A[D]way, we're [Bm]bound a[A]way, 'cross the [G]wide Mis[A7]sour[D]i.
`,
      },
    ],
  },
  {
    id: "campfire-spirituals",
    collection: "campfire",
    title: "Spirituals",
    blurb: "Call-and-response songs from the African American spiritual tradition.",
    songs: [
      {
        id: "swing-low-sweet-chariot",
        title: "Swing Low, Sweet Chariot",
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (slow swing)",
        credit: "Traditional spiritual, attributed to Wallace Willis · Published by the Fisk Jubilee Singers, 1872 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart; not yet checked by Matt" },
        body: `
# Chorus
[G]Swing low, sweet [C]chari[G]ot,
Coming for to carry me [D7]home;
[G]Swing low, sweet [C]chari[G]ot,
Coming for to [D7]carry me [G]home.

# Verse 1
I [G]looked over Jordan, and [C]what did I [G]see,
Coming for to carry me [D7]home?
A [G]band of angels [C]coming after [G]me,
Coming for to [D7]carry me [G]home.

@Chorus

# Verse 2
If [G]you get there be[C]fore I [G]do,
Coming for to carry me [D7]home,
Tell [G]all my friends I'm [C]coming there [G]too,
Coming for to [D7]carry me [G]home.

@Chorus
`,
      },
      {
        id: "michael-row-the-boat-ashore",
        title: "Michael, Row the Boat Ashore",
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U",
        credit: "Traditional spiritual (South Carolina Sea Islands) · First printed in Slave Songs of the United States, 1867 · Public domain · Spelling modernized",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart; not yet checked by Matt" },
        body: `
> One person sings the line and everyone answers "Hallelujah!"

# Verse 1
[G]Michael, row the boat a[C]shore, Halle[G]lujah!
[G]Michael, row the boat a[D7]shore, Halle[G]lujah!

# Verse 2
[G]Sister, help to trim the [C]boat, Halle[G]lujah!
[G]Sister, help to trim the [D7]boat, Halle[G]lujah!

# Verse 3
[G]Jordan's stream is wide and [C]deep, Halle[G]lujah!
[G]Jesus stands on the other [D7]side, Halle[G]lujah!

# Verse 4
[G]Brother, lend a helping [C]hand, Halle[G]lujah!
[G]Brother, lend a helping [D7]hand, Halle[G]lujah!

@Verse 1
`,
      },
      {
        id: "down-by-the-riverside",
        title: "Down by the Riverside",
        aka: ["Ain't Gonna Study War No More"],
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (upbeat)",
        credit: "Traditional spiritual · Published 1918 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart; not yet checked by Matt" },
        body: `
# Verse 1
I'm gonna [G]lay down my burden, down by the riverside,
Down by the [D7]riverside, down by the [G]riverside.
I'm gonna lay down my burden, down by the riverside,
And [D7]study war no [G]more.

# Chorus
I ain't gonna [C]study war no more,
I ain't gonna [G]study war no more,
I ain't gonna [D7]study war no [G]more.
I ain't gonna [C]study war no more,
I ain't gonna [G]study war no more,
I ain't gonna [D7]study war no [G]more.

# Verse 2
I'm gonna [G]lay down my sword and shield, down by the riverside,
Down by the [D7]riverside, down by the [G]riverside.
I'm gonna lay down my sword and shield, down by the riverside,
And [D7]study war no [G]more.

@Chorus

# Verse 3
I'm gonna [G]put on my long white robe, down by the riverside,
Down by the [D7]riverside, down by the [G]riverside.
I'm gonna put on my long white robe, down by the riverside,
And [D7]study war no [G]more.

@Chorus
`,
      },
      {
        id: "wade-in-the-water",
        title: "Wade in the Water",
        key: "Em",
        time: "4/4",
        strum: "D – D U – U D U (slow, heavy)",
        credit: "Traditional spiritual · Published in New Jubilee Songs (Fisk Jubilee Singers), 1901 · Public domain",
        accuracy: { grade: "C", note: "Simplified minor chart; not yet checked by Matt" },
        body: `
# Chorus
[Em]Wade in the water, [Am]wade in the water, [Em]children,
[Em]Wade in the water, [B7]God's a-gonna trouble the [Em]water.

# Verse 1
[Em]See that host all [Am]dressed in [Em]white,
[Em]God's a-gonna [B7]trouble the [Em]water.
The [Em]leader looks like the [Am]Israel[Em]ite,
[Em]God's a-gonna [B7]trouble the [Em]water.

@Chorus

# Verse 2
[Em]See that band all [Am]dressed in [Em]red,
[Em]God's a-gonna [B7]trouble the [Em]water.
It [Em]looks like the band that [Am]Moses [Em]led,
[Em]God's a-gonna [B7]trouble the [Em]water.

@Chorus
`,
      },
    ],
  },
);
