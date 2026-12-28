// Sea Shanties collection. Same song format and rules as data/songs.js.
//
// Rights: every song here is traditional or public domain with words published before 1931
// (using the classic pre-1931 verse sets), so full lyrics and chords ship in the public repo.
window.SONGBOOK.collections.push({
  id: "shanties",
  title: "Sea Shanties",
  blurb: "Work shanties, tall-ship choruses, and harbor ballads built for a full room.",
  season: null,
  theme: "shanties",
});

window.SONGBOOK.sections.push(
  {
    id: "shanties-work",
    collection: "shanties",
    title: "Work & Capstan Shanties",
    blurb: "Call-and-response deck songs with booming choruses everyone can belt.",
    songs: [
      {
        id: "drunken-sailor",
        title: "What Shall We Do with a Drunken Sailor?",
        aka: ["Drunken Sailor"],
        key: "Em",
        time: "2/4",
        strum: "D – D U (stomping march)",
        credit: "Traditional sea shanty, 1839 · As in W. B. Whall, Ships, Sea Songs and Shanties, 1910 · Public domain",
        accuracy: { grade: "B", note: "Standard two-chord Dorian chart in Em; not yet checked by Matt" },
        body: `
# Verse 1
[Em]What shall we do with a drunken sailor,
[D]What shall we do with a drunken sailor,
[Em]What shall we do with a drunken sailor,
[D]Early in the [Em]morning?

# Chorus
[Em]Way hay and up she rises,
[D]Way hay and up she rises,
[Em]Way hay and up she rises,
[D]Early in the [Em]morning!

# Verse 2
[Em]Put him in the longboat till he's sober,
[D]Put him in the longboat till he's sober,
[Em]Put him in the longboat till he's sober,
[D]Early in the [Em]morning!

@Chorus

# Verse 3
[Em]Pull out the plug and wet him all over,
[D]Pull out the plug and wet him all over,
[Em]Pull out the plug and wet him all over,
[D]Early in the [Em]morning!

@Chorus

# Verse 4
[Em]Put him in the scuppers with a hosepipe on him,
[D]Put him in the scuppers with a hosepipe on him,
[Em]Put him in the scuppers with a hosepipe on him,
[D]Early in the [Em]morning!

@Chorus

# Verse 5
[Em]Shave his belly with a rusty razor,
[D]Shave his belly with a rusty razor,
[Em]Shave his belly with a rusty razor,
[D]Early in the [Em]morning!

@Chorus

# Verse 6
[Em]That's what we do with a drunken sailor,
[D]That's what we do with a drunken sailor,
[Em]That's what we do with a drunken sailor,
[D]Early in the [Em]morning!

@Chorus
`,
      },
      {
        id: "leave-her-johnny",
        title: "Leave Her, Johnny",
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (heavy, steady)",
        credit: "Traditional pump shanty, 19th century · As in W. B. Whall, Ships, Sea Songs and Shanties, 1910 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 shanty chart in G; not yet checked by Matt" },
        body: `
> Traditionally the last shanty sung at the end of a voyage, as the ship docked.

# Verse 1
Oh, I [G]thought I heard the [C]Old Man [G]say,
[G]Leave her, Johnny, [D7]leave her!
To[G]morrow ye will [C]get your [G]pay,
And it's [C]time for [D7]us to [G]leave her!

# Chorus
[G]Leave her, [C]Johnny, [G]leave her!
Oh, [G]leave her, [Em]Johnny, [D7]leave her!
For the [G]voyage is done and the [C]winds don't [G]blow,
And it's [C]time for [D7]us to [G]leave her!

# Verse 2
Oh, the [G]wind was foul and the [C]sea ran [G]high,
[G]Leave her, Johnny, [D7]leave her!
She [G]shipped it green and [C]none went [G]by,
And it's [C]time for [D7]us to [G]leave her!

@Chorus

# Verse 3
I [G]hate to sail on this [C]rotten [G]tub,
[G]Leave her, Johnny, [D7]leave her!
No [G]grog allowed and [C]rotten [G]grub,
And it's [C]time for [D7]us to [G]leave her!

@Chorus

# Verse 4
We [G]swear by rote for [C]want of [G]more,
[G]Leave her, Johnny, [D7]leave her!
But [G]now we're through, we'll [C]go on [G]shore,
And it's [C]time for [D7]us to [G]leave her!

@Chorus
`,
      },
      {
        id: "santiana",
        title: "Santiana",
        aka: ["Santy Anno", "Plains of Mexico"],
        key: "Em",
        time: "4/4",
        strum: "D – D U – U D U (driving)",
        credit: "Traditional capstan shanty, ca. 1850s · As in R. R. Terry, The Shanty Book, 1921 · Public domain",
        accuracy: { grade: "B", note: "Standard minor shanty chart in Em; not yet checked by Matt" },
        body: `
# Verse 1
Oh, [Em]Santiana gained the [D]day,
[G]Away, [D]Santi[Em]ana!
Na[Em]poleon of the [D]West, they say,
A[G]long the [D]plains of [Em]Mexico!

# Chorus
So [Em]heave her up and a[D]way we'll go,
[G]Away, [D]Santi[Em]ana!
[Em]Heave her up and a[D]way we'll go,
A[G]long the [D]plains of [Em]Mexico!

# Verse 2
She's a [Em]fast clipper ship and a [D]bully good crew,
[G]Away, [D]Santi[Em]ana!
An [Em]old Yankee skipper for to [D]carry her through,
A[G]long the [D]plains of [Em]Mexico!

@Chorus

# Verse 3
Back [Em]in the days of [D]forty-nine,
[G]Away, [D]Santi[Em]ana!
Those [Em]are the days of the [D]good old times,
A[G]long the [D]plains of [Em]Mexico!

@Chorus

# Verse 4
When [Em]we leave Liverpool [D]for the West,
[G]Away, [D]Santi[Em]ana!
We'll [Em]leave the girls we [D]love the best,
A[G]long the [D]plains of [Em]Mexico!

@Chorus
`,
      },
      {
        id: "south-australia",
        title: "South Australia",
        key: "D",
        time: "4/4",
        strum: "D – D U – U D U (upbeat, stomping)",
        credit: "Traditional capstan shanty, 19th century · As in Laura A. Smith, The Music of the Waters, 1888 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart in D; not yet checked by Matt" },
        body: `
# Verse 1
In [D]South Australia I was born,
[G]Heave away! [D]Haul away!
In [D]South Australia [Bm]'round Cape Horn,
We're [A7]bound for South Aus[D]tralia!

# Chorus
[D]Haul away, you rolling kings,
[G]Heave away! [D]Haul away!
[D]Haul away, you'll [Bm]hear me sing,
We're [A7]bound for South Aus[D]tralia!

# Verse 2
As [D]I walked out one morning fair,
[G]Heave away! [D]Haul away!
'Twas [D]there I met Miss [Bm]Nancy Blair,
We're [A7]bound for South Aus[D]tralia!

@Chorus

# Verse 3
There [D]ain't but one thing grieves my mind,
[G]Heave away! [D]Haul away!
To [D]leave Miss Nancy [Bm]Blair behind,
We're [A7]bound for South Aus[D]tralia!

@Chorus

# Verse 4
And [D]as we wallop 'round Cape Horn,
[G]Heave away! [D]Haul away!
You'll [D]wish to God you'd [Bm]never been born,
We're [A7]bound for South Aus[D]tralia!

@Chorus
`,
      },
      {
        id: "blow-the-man-down",
        title: "Blow the Man Down",
        key: "G",
        time: "6/8",
        strum: "D – U D – U (swinging 6/8)",
        credit: "Traditional halyard shanty, ca. 1860s · As in Laura A. Smith, The Music of the Waters, 1888 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart in G; not yet checked by Matt" },
        body: `
> One singer calls lines 1 and 3; everyone answers lines 2 and 4.

# Verse 1
Come [G]all ye young fellows that follow the [D7]sea,
To me [D7]way, hay, [G]blow the man down!
Now [G]pray pay attention and [C]listen to [G]me,
Give me some [D7]time to blow the man [G]down!

# Verse 2
'Tis [G]larboard and starboard, you jump to the [D7]call,
To me [D7]way, hay, [G]blow the man down!
When [G]kicking Jack Williams com[C]mands the Black [G]Ball,
Give me some [D7]time to blow the man [G]down!

# Verse 3
'Twas [G]on a Black Baller I first served my [D7]time,
To me [D7]way, hay, [G]blow the man down!
And [G]on that Black Baller I [C]wasted my [G]prime,
Give me some [D7]time to blow the man [G]down!

# Verse 4
So [G]we'll give him a song and we'll give him a [D7]cheer,
To me [D7]way, hay, [G]blow the man down!
And [G]haul on the halyards un[C]til we are [G]clear,
Give me some [D7]time to blow the man [G]down!
`,
      },
      {
        id: "haul-away-joe",
        title: "Haul Away, Joe",
        key: "Am",
        time: "4/4",
        strum: "D – D U – U D U (heavy pull on 'Joe')",
        credit: "Traditional short-drag shanty · As in W. B. Whall, Ships, Sea Songs and Shanties, 1910 · Public domain",
        accuracy: { grade: "B", note: "Standard chart in Am; not yet checked by Matt" },
        body: `
# Chorus
[Am]Way, haul away, we'll [G]haul away the bowline,
[C]Way, haul a[G]way, we'll [Am]haul a[E7]way, [Am]Joe!
[Am]Way, haul away, the [G]packet is a-rolling,
[C]Way, haul a[G]way, we'll [Am]haul a[E7]way, [Am]Joe!

# Verse 1
When [Am]I was a little lad, and [G]so my mother told me,
[C]Way, haul a[G]way, we'll [Am]haul a[E7]way, [Am]Joe!
That [Am]if I did not kiss the girls, my [G]lips would grow all moldy,
[C]Way, haul a[G]way, we'll [Am]haul a[E7]way, [Am]Joe!

@Chorus

# Verse 2
King [Am]Louis was the King of France be[G]fore the revolution,
[C]Way, haul a[G]way, we'll [Am]haul a[E7]way, [Am]Joe!
But [Am]then he got his head cut off, which [G]spoiled his constitution,
[C]Way, haul a[G]way, we'll [Am]haul a[E7]way, [Am]Joe!

@Chorus

# Verse 3
St. [Am]Patrick was a gentleman, he [G]came from decent people,
[C]Way, haul a[G]way, we'll [Am]haul a[E7]way, [Am]Joe!
He [Am]built a church in Dublin town, and [G]on it put a steeple,
[C]Way, haul a[G]way, we'll [Am]haul a[E7]way, [Am]Joe!

@Chorus
`,
      },
    ],
  },
  {
    id: "shanties-voyage",
    collection: "shanties",
    title: "Tall-Ship & Voyage Songs",
    blurb: "Rolling ballads of open oceans, tall masts, and distant ports.",
    songs: [
      {
        id: "spanish-ladies",
        title: "Spanish Ladies",
        key: "Em",
        time: "3/4",
        strum: "D – D U D U (rolling waltz)",
        credit: "Traditional Royal Navy song, ca. 1796 · As in Frederick Marryat, Poor Jack, 1840 · Public domain",
        accuracy: { grade: "B", note: "Standard minor waltz chart in Em; not yet checked by Matt" },
        body: `
# Verse 1
Fare[Em]well and a[B7]dieu to you, [Em]Spanish [D]ladies,
Fare[G]well and a[D]dieu to you, [G]ladies of [B7]Spain;
For [Em]we've received [Am]orders for to [Em]sail for old [G]England,
And we [Am]hope in a [Em]short time to [B7]see you a[Em]gain.

# Chorus
We'll [Em]rant and we'll [B7]roar like [Em]true British [D]sailors,
We'll [G]rant and we'll [D]roar all [G]on the salt [B7]seas,
Un[Em]til we strike [Am]soundings in the [Em]channel of old [G]England;
From [Am]Ushant to [Em]Scilly is [B7]thirty-five [Em]leagues.

# Verse 2
We [Em]hove our ship [B7]to with the [Em]wind from sou'[D]west, boys,
We [G]hove our ship [D]to, deep [G]soundings to [B7]take;
'Twas [Em]forty-five [Am]fathoms with a [Em]white sandy [G]bottom,
So we [Am]squared our main [Em]yard and up [B7]channel did [Em]make.

@Chorus

# Verse 3
The [Em]first land we [B7]sighted was [Em]called the [D]Dodman,
Next [G]Rame Head off [D]Plymouth, off [G]Portsmouth the [B7]Wight;
We [Em]sailed by [Am]Beachy, by [Em]Fairlight and [G]Dungeness,
Un[Am]til we bore [Em]abreast of the [B7]South Foreland [Em]Light.

@Chorus

# Verse 4
Then the [Em]signal was [B7]made for the [Em]grand fleet to [D]anchor,
And [G]all in the [D]Downs that [G]night for to [B7]lie;
Let [Em]go your shank [Am]painter, let [Em]go your cat [G]stopper!
Haul [Am]up your clew [Em]garnets, let [B7]tacks and sheets [Em]fly!

@Chorus
`,
      },
      {
        id: "rio-grande",
        title: "Rio Grande",
        aka: ["Away, Rio"],
        key: "D",
        time: "6/8",
        strum: "D – U D – U (buoyant 6/8)",
        credit: "Traditional outward-bound capstan shanty · As in W. B. Whall, Ships, Sea Songs and Shanties, 1910 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart in D; not yet checked by Matt" },
        body: `
# Verse 1
Oh, [D]say, were you ever in [G]Rio [D]Grande?
[A7]Away, [D]Rio!
It's [D]there that the river runs [G]down golden [D]sand,
And we're [A7]bound for the Rio [D]Grande!

# Chorus
And a[D]way, [G]Ri[D]o! [A7]Way, [D]Rio!
So [D]fare ye well, my [G]bonnie young [D]girl,
For we're [A7]bound for the Rio [D]Grande!

# Verse 2
So [D]pack up your sea chest and [G]get under [D]way,
[A7]Away, [D]Rio!
The [D]girls we are leaving can [G]take our half [D]pay,
And we're [A7]bound for the Rio [D]Grande!

@Chorus

# Verse 3
Now [D]you Bowery ladies, we'd [G]have you to [D]know,
[A7]Away, [D]Rio!
We're [D]bound to the Southward, O [G]Lord, let us [D]go!
And we're [A7]bound for the Rio [D]Grande!

@Chorus

# Verse 4
Good[D]bye, fare ye well, all you [G]ladies of [D]town,
[A7]Away, [D]Rio!
We've [D]left you enough for to [G]buy a silk [D]gown,
And we're [A7]bound for the Rio [D]Grande!

@Chorus
`,
      },
      {
        id: "sloop-john-b",
        title: "The John B. Sails",
        aka: ["Sloop John B", "I Wanna Go Home"],
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (island lilt)",
        credit: "Traditional Bahamian folk song · As in Carl Sandburg, The American Songbag, 1927 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart using the 1927 Sandburg lyrics; not yet checked by Matt" },
        body: `
> Uses the traditional 1927 Bahamian lyrics from Carl Sandburg's American Songbag.

# Verse 1
We [G]come on the sloop John B.,
My grandfather and me,
Around Nassau town we did [D7]roam.
Drinking all [G]night, [G7]got into a [C]fight;
Well, I [G]feel so broke up, I [D7]want to go [G]home.

# Chorus
So [G]hoist up the John B. sails,
See how the mainsail set,
Send for the Captain ashore, let me go [D7]home.
Let me go [G]home, [G7]let me go [C]home;
I [G]feel so broke up, I [D7]want to go [G]home.

# Verse 2
The [G]first mate he got drunk,
Broke up the people's trunk,
Constable had to come and take him a[D7]way.
Sheriff John [G]Stone, [G7]why don't you leave me a[C]lone?
Well, I [G]feel so broke up, I [D7]want to go [G]home.

@Chorus

# Verse 3
The [G]poor cook he caught fits,
And throwed away all my grits,
Then he took and eat up all of my [D7]corn.
Let me go [G]home, [G7]let me go [C]home;
This is the [G]worst trip [D7]since I was [G]born.

@Chorus
`,
      },
      {
        id: "the-mermaid",
        title: "The Mermaid",
        key: "C",
        time: "4/4",
        strum: "D – D U – U D U (lively)",
        credit: "Traditional English sea ballad (Child 289) · As in The Forget-Me-Not Songster, ca. 1842 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart in C; not yet checked by Matt" },
        body: `
# Verse 1
Oh, 'twas [C]Friday morn when [F]we set [C]sail,
And [C]we were not far from the [G7]land,
When the [C]captain spied a [F]lovely mer[C]maid
With a [G7]comb and a glass in her [C]hand.

# Chorus
Oh, the [C]ocean waves may [F]roll, and the [G7]stormy winds may [C]blow,
While we [C]poor sailors [F]go skipping [C]to the [G7]tops,
And the [C]landlubbers [F]lie down be[G7]low, below, be[C]low,
And the [C]landlubbers [G7]lie down be[C]low.

# Verse 2
Then [C]up spoke the captain of [F]our gallant [C]ship,
And a [C]well-spoken man was [G7]he:
"I have [C]married a wife in [F]Salem [C]town,
And to[G7]night she a widow will [C]be!"

@Chorus

# Verse 3
Then [C]up spoke the little cabin [F]boy of our [C]ship,
And a [C]well-spoken lad was [G7]he:
"I have [C]father and mother in [F]Boston [C]town,
And to[G7]night they will weep for [C]me!"

@Chorus

# Verse 4
Then [C]three times around went [F]our gallant [C]ship,
And [C]three times around went [G7]she;
Then [C]three times around went [F]our gallant [C]ship,
And she [G7]sank to the bottom of the [C]sea!

@Chorus
`,
      },
      {
        id: "sailing-sailing",
        title: "Sailing, Sailing",
        aka: ["Over the Bounding Main"],
        key: "G",
        time: "6/8",
        strum: "D – U D – U (bright, jaunty)",
        credit: "Words & music: Godfrey Marks (James Frederick Swift), 1880 · Public domain",
        accuracy: { grade: "B", note: "Standard singalong chart in G; not yet checked by Matt" },
        body: `
# Verse 1
Yeo [G]heave ho, my lads, the [C]wind blows [G]free;
A pleasant [D7]gale is on our [G]lee,
And soon across the [C]ocean [G]clear
Our gallant [A7]bark shall bravely [D7]steer.
But [G]ere we part from [C]England's [G]shores tonight,
A song we'll [D7]sing for home and [G]beauty bright.
Then here's to the [C]sailor, and [G]here's to the soldier too!
[A7]Hearts will beat for him upon the [D7]waters blue.

# Chorus
[G]Sailing, sailing, [C]over the bounding [G]main,
For [D7]many a stormy wind shall blow ere [G]Jack comes home a[D7]gain.
[G]Sailing, sailing, [C]over the bounding [G]main,
For [D7]many a stormy wind shall blow ere [G]Jack comes [D7]home a[G]gain!

# Verse 2
The [G]sailor's life is [C]bold and [G]free;
His home is [D7]on the rolling [G]sea,
And never heart more [C]true or [G]brave
Than his who [A7]launches on the [D7]wave.
A[G]far he speeds in [C]distant [G]climes to roam,
With jocund [D7]song he rides the [G]sparkling foam.
Then here's to the [C]sailor, and [G]here's to the soldier too!
[A7]Hearts will beat for him upon the [D7]waters blue.

@Chorus
`,
      },
    ],
  },
  {
    id: "shanties-harbor",
    collection: "shanties",
    title: "Harbor & Homeward Ballads",
    blurb: "Gentler airs of safe passage, silver waves, and home across the water.",
    songs: [
      {
        id: "the-skye-boat-song",
        title: "The Skye Boat Song",
        key: "G",
        time: "6/8",
        strum: "D – U D – U (gentle rowing sway)",
        credit: "Words: Sir Harold Boulton, 1884 · Traditional Highland rowing air (Songs of the North, 1884) · Public domain",
        accuracy: { grade: "B", note: "Standard chart in G (relative Em on the verses); not yet checked by Matt" },
        body: `
# Chorus
[G]Speed, bonnie [Em]boat, like a [C]bird on the [G]wing,
[Em]"Onward!" the [Am]sailors [D]cry.
[G]Carry the [Em]lad that's [C]born to be [G]king
[Em]Over the [D]sea to [G]Skye.

# Verse 1
[Em]Loud the winds howl, loud the waves roar,
[Em]Thunderclaps rend the [D]air;
[Em]Baffled, our foes stand by the shore,
[Em]Follow they [D]will not [Em]dare.

@Chorus

# Verse 2
[Em]Though the waves leap, soft shall ye sleep,
[Em]Ocean's a royal [D]bed.
[Em]Rocked in the deep, Flora will keep
[Em]Watch by your [D]weary [Em]head.

@Chorus

# Verse 3
[Em]Many's the lad fought on that day,
[Em]Well the claymore could [D]wield,
[Em]When the night came, silently lay
[Em]Dead on Cul[D]loden's [Em]field.

@Chorus

# Verse 4
[Em]Burned are their homes, exile and death
[Em]Scatter the loyal [D]men;
[Em]Yet ere the sword cool in the sheath,
[Em]Charlie will [D]come a[Em]gain.

@Chorus
`,
      },
      {
        id: "my-bonnie-lies-over-the-ocean",
        title: "My Bonnie Lies Over the Ocean",
        aka: ["Bring Back My Bonnie to Me"],
        key: "G",
        time: "3/4",
        strum: "D – D U D U (easy waltz)",
        credit: "Traditional Scottish folk song · First published 1881 · Public domain",
        accuracy: { grade: "B", note: "Standard singalong waltz chart in G; not yet checked by Matt" },
        body: `
# Verse 1
My [G]Bonnie lies [C]over the [G]ocean,
My [G]Bonnie lies [Em]over the [D7]sea;
My [G]Bonnie lies [C]over the [G]ocean,
Oh, [C]bring back my [D7]Bonnie to [G]me.

# Chorus
[G]Bring back, [C]bring back,
Oh, [D7]bring back my Bonnie to [G]me, to [D7]me;
[G]Bring back, [C]bring back,
Oh, [D7]bring back my Bonnie to [G]me.

# Verse 2
Last [G]night as I [C]lay on my [G]pillow,
Last [G]night as I [Em]lay on my [D7]bed,
Last [G]night as I [C]lay on my [G]pillow,
I [C]dreamed that my [D7]Bonnie was [G]dead.

@Chorus

# Verse 3
Oh, [G]blow ye winds [C]over the [G]ocean,
Oh, [G]blow ye winds [Em]over the [D7]sea;
Oh, [G]blow ye winds [C]over the [G]ocean,
And [C]bring back my [D7]Bonnie to [G]me.

@Chorus

# Verse 4
The [G]winds have blown [C]over the [G]ocean,
The [G]winds have blown [Em]over the [D7]sea;
The [G]winds have blown [C]over the [G]ocean,
And [C]brought back my [D7]Bonnie to [G]me.

@Chorus
`,
      },
      {
        id: "the-water-is-wide",
        title: "The Water Is Wide",
        aka: ["O Waly, Waly"],
        key: "D",
        time: "4/4",
        strum: "D – D U – U D U (slow, lyrical)",
        credit: "Traditional Scottish/English ballad · As in Cecil Sharp, Folk Songs from Somerset, 1906 · Public domain",
        accuracy: { grade: "B", note: "Standard acoustic chart in D; not yet checked by Matt" },
        body: `
# Verse 1
The water is [D]wide, I [G]cannot get [D]o'er,
And neither have [Bm]I [G]wings to [A]fly.
Give me a [Bm]boat that can [G]carry [D]two,
And both shall [A]row, my [A7]love and [D]I.

# Verse 2
A ship there [D]is, and she [G]sails the [D]sea;
She's loaded [Bm]deep as [G]deep can [A]be,
But not so [Bm]deep as the [G]love I'm [D]in—
I know not [A]if I [A7]sink or [D]swim.

# Verse 3
I leaned my [D]back a[G]gainst an [D]oak,
Thinking it [Bm]was a [G]trusty [A]tree;
But first it [Bm]bent, and [G]then it [D]broke,
And so did [A]my false [A7]love to [D]me.

# Verse 4
Oh, love is [D]handsome and [G]love is [D]fine,
And love's a [Bm]jewel [G]while it is [A]new;
But when it is [Bm]old, it [G]groweth [D]cold,
And fades a[A]way like [A7]morning [D]dew.
`,
      },
    ],
  },
);
