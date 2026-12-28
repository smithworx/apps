// Hymns collection. Same song format and rules as data/songs.js.
//
// Rights: every hymn here uses public-domain words and music published before 1931
// (preferring LDS Hymns wording where the hymn appears in that book), so full lyrics
// and chords ship in the public repo.
window.SONGBOOK.collections.push({
  id: "hymns",
  title: "Hymns",
  blurb: "Classic hymns of praise, comfort, and heritage for Sunday and family singing.",
  season: null,
  theme: "hymns",
});

window.SONGBOOK.sections.push(
  {
    id: "hymns-praise",
    collection: "hymns",
    title: "Grace & Praise",
    blurb: "Beloved hymns of gratitude, worship, and wonder.",
    songs: [
      {
        id: "amazing-grace",
        title: "Amazing Grace",
        key: "G",
        time: "3/4",
        strum: "D – D U D U (slow waltz)",
        credit: "Words: John Newton, 1779; verse 4: John Rees, 1859 · Tune: New Britain, 1835 · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 acoustic hymn chart; not yet checked by Matt" },
        body: `
# Verse 1
A[G]mazing grace! How [C]sweet the [G]sound
That [G]saved a wretch like [D7]me!
I [G]once was [G7]lost, but [C]now am [G]found,
Was [Em]blind, but [D7]now I [G]see.

# Verse 2
'Twas [G]grace that taught my [C]heart to [G]fear,
And [G]grace my fears re[D7]lieved;
How [G]precious [G7]did that [C]grace ap[G]pear
The [Em]hour I [D7]first be[G]lieved!

# Verse 3
Through [G]many dangers, [C]toils, and [G]snares,
I [G]have already [D7]come;
'Tis [G]grace hath [G7]brought me [C]safe thus [G]far,
And [Em]grace will [D7]lead me [G]home.

# Verse 4
When [G]we've been there ten [C]thousand [G]years,
Bright [G]shining as the [D7]sun,
We've [G]no less [G7]days to [C]sing God's [G]praise
Than [Em]when we'd [D7]first be[G]gun.
`,
      },
      {
        id: "come-thou-fount",
        title: "Come, Thou Fount of Every Blessing",
        aka: ["Come Thou Fount"],
        key: "D",
        time: "3/4",
        strum: "D – D U D U (flowing waltz)",
        credit: "Words: Robert Robinson, 1758 · Tune: Nettleton (Asahel Nettleton, 1813) · Public domain",
        accuracy: { grade: "B", note: "Standard Nettleton acoustic chart in D; not yet checked by Matt" },
        body: `
# Verse 1
Come, thou [D]Fount of ev'ry [A7]blessing, tune my [G]heart to [A7]sing thy [D]grace;
Streams of [D]mercy, never [A7]ceasing, call for [G]songs of [A7]loudest [D]praise.
Teach me [D]some me[G]lodious [D]sonnet, sung by [Bm]flaming [A]tongues a[D]bove;
Praise the [D]mount! I'm fixed up[A7]on it, mount of [G]thy re[A7]deeming [D]love.

# Verse 2
Here I [D]raise mine Ebe[A7]nezer; hither [G]by thy [A7]help I'm [D]come;
And I [D]hope, by thy good [A7]pleasure, safely [G]to ar[A7]rive at [D]home.
Jesus [D]sought me [G]when a [D]stranger, wand'ring [Bm]from the [A]fold of [D]God;
He, to [D]rescue me from [A7]danger, inter[G]posed his [A7]precious [D]blood.

# Verse 3
O to [D]grace how great a [A7]debtor daily [G]I'm con[A7]strained to [D]be!
Let thy [D]goodness, like a [A7]fetter, bind my [G]wand'ring [A7]heart to [D]thee.
Prone to [D]wander, [G]Lord, I [D]feel it, prone to [Bm]leave the [A]God I [D]love;
Here's my [D]heart, O take and [A7]seal it, seal it [G]for thy [A7]courts a[D]bove.
`,
      },
      {
        id: "be-thou-my-vision",
        title: "Be Thou My Vision",
        key: "D",
        time: "3/4",
        strum: "D – D U D U (lilting waltz)",
        credit: "Old Irish hymn, 8th c. · Transl. Mary E. Byrne, 1905; vers. Eleanor H. Hull, 1912 · Tune: Slane, 1909 · Public domain",
        accuracy: { grade: "B", note: "Standard Slane acoustic chart in D; not yet checked by Matt" },
        body: `
# Verse 1
[D]Be Thou my [G]Vision, O [A]Lord of my [D]heart;
[A]Naught be all [Bm]else to me, [G]save that Thou [A]art—
[Bm]Thou my best [D]thought, by [G]day or by [D]night,
[G]Waking or [D]sleeping, Thy [A]presence my [D]light.

# Verse 2
[D]Be Thou my [G]Wisdom, and [A]Thou my true [D]Word;
[A]I ever [Bm]with Thee and [G]Thou with me, [A]Lord;
[Bm]Thou my great [D]Father, and [G]I Thy true [D]son,
[G]Thou in me [D]dwelling, and [A]I with Thee [D]one.

# Verse 3
[D]Riches I [G]heed not, nor [A]man's empty [D]praise,
[A]Thou mine in[Bm]heritance, [G]now and al[A]ways:
[Bm]Thou and Thou [D]only, first [G]in my [D]heart,
[G]High King of [D]heaven, my [A]Treasure Thou [D]art.

# Verse 4
[D]High King of [G]heaven, my [A]victory [D]won,
[A]May I reach [Bm]heaven's joys, [G]O bright heav'n's [A]Sun!
[Bm]Heart of my [D]own heart, what[G]ever be[D]fall,
[G]Still be my [D]Vision, O [A]Ruler of [D]all.
`,
      },
      {
        id: "it-is-well-with-my-soul",
        title: "It Is Well with My Soul",
        aka: ["When Peace Like a River"],
        key: "C",
        time: "4/4",
        strum: "D – D U – U D U (steady, reverent)",
        credit: "Words: Horatio G. Spafford, 1873 · Music: Philip P. Bliss, 1876 (Ville du Havre) · Public domain",
        accuracy: { grade: "B", note: "Standard hymn chart in C (with D7→G turn); not yet checked by Matt" },
        body: `
# Verse 1
When [C]peace, like a [G]river, at[Dm]tendeth my [C]way,
When [Am]sorrows like [D7]sea billows [G]roll;
What[C]ever my [F]lot, Thou hast [D7]taught me to [G7]say,
It is [C]well, it is [F]well [G7]with my [C]soul.

# Chorus
It is [C]well (it is well) with my [G7]soul (with my soul),
It is [F]well, it is [G7]well with my [C]soul.

# Verse 2
Though [C]Satan should [G]buffet, though [Dm]trials should [C]come,
Let [Am]this blest as[D7]surance con[G]trol,
That [C]Christ hath re[F]garded my [D7]helpless es[G7]tate,
And hath [C]shed His own [F]blood [G7]for my [C]soul.

@Chorus

# Verse 3
My [C]sin—oh, the [G]bliss of this [Dm]glorious [C]thought!—
My [Am]sin, not in [D7]part but the [G]whole,
Is [C]nailed to the [F]cross, and I [D7]bear it no [G7]more;
Praise the [C]Lord, praise the [F]Lord, [G7]O my [C]soul!

@Chorus

# Verse 4
And, [C]Lord, haste the [G]day when my [Dm]faith shall be [C]sight,
The [Am]clouds be rolled [D7]back as a [G]scroll;
The [C]trump shall re[F]sound, and the [D7]Lord shall de[G7]scend,
Even [C]so, it is [F]well [G7]with my [C]soul.

@Chorus
`,
      },
      {
        id: "for-the-beauty-of-the-earth",
        title: "For the Beauty of the Earth",
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U",
        credit: "Words: Folliott S. Pierpoint, 1864 · Music: Conrad Kocher, 1838 (Dix) · Hymns no. 92 wording · Public domain",
        accuracy: { grade: "B", note: "Standard Dix hymn chart in G; LDS Hymns no. 92 wording; not yet checked by Matt" },
        body: `
# Verse 1
[G]For the [D]beauty [G]of the [C]earth,
[G]For the [C]beauty [D7]of the [G]skies,
[G]For the [D]love which [G]from our [C]birth
[G]Over [C]and a[D7]round us [G]lies,

# Chorus
[G]Lord of [D]all, to [G]thee we [Em]raise
[Am]This our [G]hymn of [D7]grateful [G]praise.

# Verse 2
[G]For the [D]beauty [G]of each [C]hour
[G]Of the [C]day and [D7]of the [G]night,
[G]Hill and [D]vale, and [G]tree and [C]flow'r,
[G]Sun and [C]moon, and [D7]stars of [G]light,

@Chorus

# Verse 3
[G]For the [D]joy of [G]ear and [C]eye,
[G]For the [C]heart and [D7]mind's de[G]light,
[G]For the [D]mystic [G]harmo[C]ny
[G]Linking [C]sense to [D7]sound and [G]sight,

@Chorus

# Verse 4
[G]For the [D]joy of [G]human [C]love,
[G]Brother, [C]sister, [D7]parent, [G]child,
[G]Friends on [D]earth, and [G]friends a[C]bove,
[G]For all [C]gentle [D7]thoughts and [G]mild,

@Chorus
`,
      },
      {
        id: "joyful-joyful-we-adore-thee",
        title: "Joyful, Joyful, We Adore Thee",
        aka: ["Ode to Joy", "Hymn to Joy"],
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (bright and bold)",
        credit: "Words: Henry van Dyke, 1907 · Music: Ludwig van Beethoven, 1824 (Hymn to Joy) · Public domain",
        accuracy: { grade: "B", note: "Standard Ode to Joy guitar chart in G; not yet checked by Matt" },
        body: `
# Verse 1
[G]Joyful, joyful, [D]we adore Thee, [G]God of glory, [G]Lord of [D]love;
[G]Hearts unfold like [D]flow'rs before Thee, [G]op'ning to the [D]sun a[G]bove.
[D]Melt the [G]clouds of [D]sin and [G]sadness; [D]drive the dark of [C]doubt a[D]way;
[G]Giver of im[D]mortal gladness, [G]fill us with the [D]light of [G]day!

# Verse 2
[G]All Thy works with [D]joy surround Thee, [G]earth and heav'n re[G]flect Thy [D]rays,
[G]Stars and angels [D]sing around Thee, [G]center of un[D]broken [G]praise.
[D]Field and [G]forest, [D]vale and [G]mountain, [D]flow'ry meadow, [C]flashing [D]sea,
[G]Chanting bird and [D]flowing fountain, [G]call us to re[D]joice in [G]Thee.

# Verse 3
[G]Thou art giving [D]and forgiving, [G]ever blessing, [G]ever [D]blest,
[G]Wellspring of the [D]joy of living, [G]ocean depth of [D]happy [G]rest!
[D]Thou our [G]Father, [D]Christ our [G]Brother— [D]all who live in [C]love are [D]Thine;
[G]Teach us how to [D]love each other, [G]lift us to the [D]joy di[G]vine.

# Verse 4
[G]Mortals, join the [D]mighty chorus, [G]which the morning [G]stars be[D]gan;
[G]Father love is [D]reigning o'er us, [G]brother love binds [D]man to [G]man.
[D]Ever [G]singing, [D]march we [G]onward, [D]victors in the [C]midst of [D]strife,
[G]Joyful music [D]leads us sunward [G]in the triumph [D]song of [G]life.
`,
      },
    ],
  },
  {
    id: "hymns-faith",
    collection: "hymns",
    title: "Faith & Comfort",
    blurb: "Quiet, devotional hymns for Sunday evenings and family prayer.",
    songs: [
      {
        id: "nearer-my-god-to-thee",
        title: "Nearer, My God, to Thee",
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (slow, gentle)",
        credit: "Words: Sarah F. Adams, 1841 · Music: Lowell Mason, 1856 (Bethany) · Hymns no. 100 wording · Public domain",
        accuracy: { grade: "B", note: "Standard Bethany hymn chart in G; LDS Hymns no. 100 wording; not yet checked by Matt" },
        body: `
# Verse 1
[G]Nearer, my [C]God, to [G]thee, Nearer to [D7]thee!
[G]E'en though it [C]be a [G]cross That [D7]raiseth [G]me,
[G]Still [C]all my [G]song shall be, Near[C]er, my [G]God, to [D7]thee,
[G]Nearer, my [C]God, to [G]thee, [D7]Nearer to [G]thee!

# Verse 2
[G]Though like the [C]wande[G]rer, The sun gone [D7]down,
[G]Darkness be [C]over [G]me, My [D7]rest a [G]stone,
[G]Yet [C]in my [G]dreams I'd be Near[C]er, my [G]God, to [D7]thee,
[G]Nearer, my [C]God, to [G]thee, [D7]Nearer to [G]thee!

# Verse 3
[G]There let the [C]way ap[G]pear, Steps unto [D7]heav'n;
[G]All that thou [C]sendest [G]me, In [D7]mercy [G]giv'n;
[G]An[C]gels to [G]beckon me Near[C]er, my [G]God, to [D7]thee,
[G]Nearer, my [C]God, to [G]thee, [D7]Nearer to [G]thee!

# Verse 4
[G]Then, with my [C]waking [G]thoughts Bright with thy [D7]praise,
[G]Out of my [C]stony [G]griefs Be[D7]thel I'll [G]raise;
[G]So [C]by my [G]woes to be Near[C]er, my [G]God, to [D7]thee,
[G]Nearer, my [C]God, to [G]thee, [D7]Nearer to [G]thee!

# Verse 5
[G]Or if, on [C]joyful [G]wing Cleaving the [D7]sky,
[G]Sun, moon, and [C]stars for[G]got, Up[D7]ward I [G]fly,
[G]Still [C]all my [G]song shall be, Near[C]er, my [G]God, to [D7]thee,
[G]Nearer, my [C]God, to [G]thee, [D7]Nearer to [G]thee!
`,
      },
      {
        id: "abide-with-me",
        title: "Abide with Me!",
        aka: ["Abide with Me"],
        key: "D",
        time: "4/4",
        strum: "D – D – D – D – (slow, steady)",
        credit: "Words: Henry F. Lyte, 1847 · Music: William H. Monk, 1861 (Eventide) · Hymns no. 166 wording · Public domain",
        accuracy: { grade: "B", note: "Standard Eventide chart in D (capo 1 for hymnal Eb); LDS Hymns no. 166 wording; not yet checked by Matt" },
        body: `
> Hymns no. 166 is printed in Eb; shown here in D. Add Capo 1 for hymnal pitch.

# Verse 1
[D]Abide with [A]me; fast [Bm]falls the [G]ev[A7]en[D]tide.
The [D]darkness [G]deepens; [D]Lord, with [E7]me a[A]bide.
When [D]other [A]helpers [Bm]fail and [Em]comforts [A]flee,
[A7]Help of the [D]helpless, [G]oh, a[A7]bide with [D]me!

# Verse 2
[D]Swift to its [A]close ebbs [Bm]out life's [G]lit[A7]tle [D]day;
Earth's [D]joys grow [G]dim; its [D]glories [E7]pass a[A]way.
Change [D]and de[A]cay in [Bm]all a[Em]round I [A]see;
[A7]O thou who [D]changest [G]not, a[A7]bide with [D]me!

# Verse 3
I [D]need thy [A]presence [Bm]ev'ry [G]pass[A7]ing [D]hour.
What [D]but thy [G]grace can [D]foil the [E7]tempter's [A]pow'r?
Who, [D]like thy[A]self, my [Bm]guide and [Em]stay can [A]be?
[A7]Through cloud and [D]sunshine, [G]Lord, a[A7]bide with [D]me!
`,
      },
      {
        id: "i-need-thee-every-hour",
        title: "I Need Thee Every Hour",
        key: "G",
        time: "3/4",
        strum: "D – D U D U (gentle waltz)",
        credit: "Words: Annie S. Hawks, 1872 · Refrain & music: Robert Lowry, 1872 · Hymns no. 98 wording · Public domain",
        accuracy: { grade: "B", note: "Standard chart in G (capo 1 for hymnal Ab); LDS Hymns no. 98 wording; not yet checked by Matt" },
        body: `
> Hymns no. 98 is printed in Ab; shown here in G. Add Capo 1 for hymnal pitch.

# Verse 1
I [G]need thee ev'ry hour, Most [D7]gracious [G]Lord;
No [G]tender voice like [D]thine Can [A7]peace af[D]ford.

# Chorus
I [G]need thee, oh, I [D7]need thee; Ev'ry [D7]hour I [G]need thee!
Oh, [C]bless me now, my [G]Savior; I [D7]come to [G]thee!

# Verse 2
I [G]need thee ev'ry hour; Stay [D7]thou near[G]by.
Temp[G]tations lose their [D]pow'r When [A7]thou art [D]nigh.

@Chorus

# Verse 3
I [G]need thee ev'ry hour, In [D7]joy or [G]pain.
Come [G]quickly and a[D]bide, Or [A7]life is [D]vain.

@Chorus

# Verse 4
I [G]need thee ev'ry hour, Most [D7]Holy [G]One.
Oh, [G]make me thine in[D]deed, Thou [A7]blessed [D]Son!

@Chorus
`,
      },
      {
        id: "how-firm-a-foundation",
        title: "How Firm a Foundation",
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (steady and strong)",
        credit: "Words: Attr. Robert Keen, Rippon's Selection of Hymns, 1787 · Tune: Foundation, 1832 · Hymns no. 85 wording · Public domain",
        accuracy: { grade: "B", note: "Standard Foundation chart in G (five classic verses); LDS Hymns no. 85 wording; not yet checked by Matt" },
        body: `
> Uses the traditional Foundation tune as in Hymns no. 85, with the threefold refrain on the final line.

# Verse 1
How [G]firm a foundation, ye [C]Saints of the [G]Lord,
Is [G]laid for your [Em]faith in his [G]excellent [D]word!
What [G]more can he say than to [C]you he hath [G]said,
Who [G]unto the [C]Savior, who [G]unto the [D]Savior,
Who [G]unto the [C]Savior for [D7]refuge have [G]fled?

# Verse 2
Fear [G]not, I am with thee; oh, [C]be not dis[G]mayed,
For [G]I am thy [Em]God and will [G]still give thee [D]aid.
I'll [G]strengthen thee, help thee, and [C]cause thee to [G]stand,
Up[G]held by my [C]righteous, up[G]held by my [D]righteous,
Up[G]held by my [C]righteous, om[D7]nipotent [G]hand.

# Verse 3
When [G]through the deep waters I [C]call thee to [G]go,
The [G]rivers of [Em]sorrow shall [G]not thee o'er[D]flow,
For [G]I will be with thee, thy [C]troubles to [G]bless,
And [G]sanctify [C]to thee, and [G]sanctify [D]to thee,
And [G]sanctify [C]to thee thy [D7]deepest dis[G]tress.

# Verse 4
When [G]through fiery trials thy [C]pathway shall [G]lie,
My [G]grace, all suf[Em]ficient, shall [G]be thy sup[D]ply.
The [G]flame shall not hurt thee; I [C]only de[G]sign
Thy [G]dross to con[C]sume, thy [G]dross to con[D]sume,
Thy [G]dross to con[C]sume and thy [D7]gold to re[G]fine.

# Verse 5
The [G]soul that on Jesus hath [C]leaned for re[G]pose
I [G]will not, I [Em]cannot, de[G]sert to his [D]foes;
That [G]soul, though all hell should en[C]deavor to [G]shake,
I'll [G]never, no [C]never, I'll [G]never, no [D]never,
I'll [G]never, no [C]never, no [D7]never for[G]sake!
`,
      },
      {
        id: "sweet-hour-of-prayer",
        title: "Sweet Hour of Prayer",
        key: "D",
        time: "6/8",
        strum: "D – U D – U (gentle 6/8 sway)",
        credit: "Words: William W. Walford, 1845 · Music: William B. Bradbury, 1861 · Hymns no. 142 wording · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart in D; LDS Hymns no. 142 wording; not yet checked by Matt" },
        body: `
# Verse 1
Sweet [D]hour of prayer! sweet [G]hour of prayer!
That [D]calls me from a [A7]world of care,
And [D]bids me at my [G]Father's throne
Make [D]all my wants and [A7]wishes [D]known.
In [D]seasons [G]of dis[D]tress and [A7]grief,
My [D]soul has [G]often [D]found re[A7]lief,
And [D]oft escaped the [G]tempter's snare,
By [D]thy return, sweet [A7]hour of [D]prayer!

# Verse 2
Sweet [D]hour of prayer! sweet [G]hour of prayer!
Thy [D]wings shall my pe[A7]tition bear
To [D]him whose truth and [G]faithfulness
En[D]gage the waiting [A7]soul to [D]bless.
And [D]since he [G]bids me [D]seek his [A7]face,
Be[D]lieve his [G]word, and [D]trust his [A7]grace,
I'll [D]cast on him my [G]ev'ry care,
And [D]wait for thee, sweet [A7]hour of [D]prayer!

# Verse 3
Sweet [D]hour of prayer! sweet [G]hour of prayer!
May [D]I thy conso[A7]lation share,
Till, [D]from Mount Pisgah's [G]lofty height,
I [D]view my home and [A7]take my [D]flight.
This [D]robe of [G]flesh I'll [D]drop, and [A7]rise
To [D]seize the [G]ever[D]lasting [A7]prize,
And [D]shout, while passing [G]through the air,
"Fare[D]well, farewell, sweet [A7]hour of [D]prayer!"
`,
      },
    ],
  },
  {
    id: "hymns-heritage",
    collection: "hymns",
    title: "Pioneer & Restoration Hymns",
    blurb: "Classic heritage hymns from the Restoration and pioneer trail.",
    songs: [
      {
        id: "come-come-ye-saints",
        title: "Come, Come, Ye Saints",
        aka: ["All Is Well"],
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (steady march)",
        credit: "Words: William Clayton, 1846 · Tune: All Is Well (English folk tune, 1844) · Hymns no. 30 wording · Public domain",
        accuracy: { grade: "B", note: "Standard All Is Well chart in G; LDS Hymns no. 30 wording; not yet checked by Matt" },
        body: `
# Verse 1
[G]Come, come, ye Saints, no [C]toil nor labor [D]fear;
But with [G]joy [D7]wend your [G]way.
[G]Though hard to you this [C]journey may ap[D]pear,
Grace shall [G]be [D7]as your [G]day.
'Tis [G]better far for [C]us to [G]strive
Our [C]useless [G]cares from [Em]us to [D]drive;
Do [G]this, and joy your [C]hearts will [G]swell—
[G]All is well! [D7]All is [G]well!

# Verse 2
[G]Why should we mourn or [C]think our lot is [D]hard?
'Tis not [G]so; [D7]all is [G]right.
[G]Why should we think to [C]earn a great re[D]ward
If we [G]now [D7]shun the [G]fight?
Gird [G]up your loins; fresh [C]courage [G]take.
Our [C]God will [G]never [Em]us for[D]sake;
And [G]soon we'll have this [C]tale to [G]tell—
[G]All is well! [D7]All is [G]well!

# Verse 3
[G]We'll find the place which [C]God for us pre[D]pared,
Far a[G]way [D7]in the [G]West,
[G]Where none shall come to [C]hurt or make a[D]fraid;
There the [G]Saints [D7]will be [G]blessed.
We'll [G]make the air with [C]music [G]ring,
Shout [C]praises [G]to our [Em]God and [D]King;
A[G]bove the rest these [C]words we'll [G]tell—
[G]All is well! [D7]All is [G]well!

# Verse 4
[G]And should we die be[C]fore our journey's [D]through,
Happy [G]day! [D7]All is [G]well!
[G]We then are free from [C]toil and sorrow, [D]too;
With the [G]just [D7]we shall [G]dwell!
But [G]if our lives are [C]spared a[G]gain
To [C]see the [G]Saints their [Em]rest ob[D]tain,
Oh, [G]how we'll make this [C]chorus [G]swell—
[G]All is well! [D7]All is [G]well!
`,
      },
      {
        id: "the-spirit-of-god",
        title: "The Spirit of God",
        key: "G",
        time: "4/4",
        strum: "D – D U – U D U (bright and bold)",
        credit: "Words: William W. Phelps, 1835 · Music: Anon., ca. 1844 · Hymns no. 2 wording · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart in G (capo 1 for hymnal Ab); LDS Hymns no. 2 wording; not yet checked by Matt" },
        body: `
> Hymns no. 2 is printed in Ab; shown here in G. Add Capo 1 for hymnal pitch.

# Verse 1
The [G]Spirit of God like a [C]fire is [G]burning!
The [G]latter-day glory be[D7]gins to come [D]forth;
The [G]visions and blessings of [C]old are re[G]turning,
And [G]angels are [C]coming to [D7]visit the [G]earth.

# Chorus
We'll [G]sing and we'll shout with the [C]armies of [D7]heaven,
Ho[C]sanna, ho[G]sanna to [D7]God and the [G]Lamb!
Let [G]glory to them in the [C]highest be [D7]given,
Hence[C]forth and for[G]ever, A[D7]men and A[G]men!

# Verse 2
The [G]Lord is extending the [C]Saints' under[G]standing,
Re[G]storing their judges and [D7]all as at [D]first.
The [G]knowledge and power of [C]God are ex[G]panding;
The [G]veil o'er the [C]earth is be[D7]ginning to [G]burst.

@Chorus

# Verse 3
We'll [G]call in our solemn as[C]semblies in [G]spirit,
To [G]spread forth the kingdom of [D7]heaven a[D]broad,
That [G]we through our faith may be[C]gin to in[G]herit
The [G]visions and [C]blessings and [D7]glories of [G]God.

@Chorus

# Verse 4
How [G]blessed the day when the [C]lamb and the [G]lion
Shall [G]lie down together with[D7]out any [D]ire,
And [G]Ephraim be crowned with his [C]blessing in [G]Zion,
As [G]Jesus de[C]scends with his [D7]chariots of [G]fire!

@Chorus
`,
      },
      {
        id: "a-poor-wayfaring-man-of-grief",
        title: "A Poor Wayfaring Man of Grief",
        key: "G",
        time: "3/4",
        strum: "D – D U D U (storyteller's waltz)",
        credit: "Words: James Montgomery, 1826 · Music: George Coles, 1835 (Duane Street) · Hymns no. 29 wording · Public domain",
        accuracy: { grade: "B", note: "Standard Duane Street chart in G; LDS Hymns no. 29 wording; not yet checked by Matt" },
        body: `
> Hymns no. 29 is printed in Eb; shown here in guitar-friendly G.

# Verse 1
A [G]poor wayfaring Man of [C]grief
Hath [G]often crossed me [D7]on my way,
Who [G]sued so humbly for re[C]lief
That [G]I could [D7]never answer [G]nay.
I [G]had not power to ask his [C]name,
Whither he [G]went, or [D7]whence he came;
Yet [G]there was something in his [C]eye
That [G]won my [D7]love; I knew not [G]why.

# Verse 2
Once, [G]when my scanty meal was [C]spread,
He [G]entered; not a [D7]word he spake,
Just [G]perishing for want of [C]bread.
I [G]gave him [D7]all; he blessed it, [G]brake,
And [G]ate, but gave me part a[C]gain.
Mine was an [G]angel's [D7]portion then,
For [G]while I fed with eager [C]haste,
The [G]crust was [D7]manna to my [G]taste.

# Verse 3
I [G]spied him where a fountain [C]burst
Clear [G]from the rock; his [D7]strength was gone.
The [G]heedless water mocked his [C]thirst;
He [G]heard it, [D7]saw it hurrying [G]on.
I [G]ran and raised the suff'rer [C]up;
Thrice from the [G]stream he [D7]drained my cup,
Dipped [G]and returned it running [C]o'er;
I [G]drank and [D7]never thirsted [G]more.

# Verse 4
'Twas [G]night; the floods were out; it [C]blew
A [G]winter hurricane [D7]aloof;
I [G]heard his voice abroad and [C]knew
He [G]had no [D7]shelter from the [G]roof.
I [G]warmed and clothed and cheered my [C]guest
And laid him [G]on my [D7]couch to rest,
Then [G]made the earth my bed, and [C]seemed
In [G]Eden's [D7]garden while I [G]dreamed.

# Verse 5
Stripped, [G]wounded, beaten nigh to [C]death,
I [G]found him by the [D7]highway side.
I [G]roused his pulse, brought back his [C]breath,
Re[G]vived his [D7]spirit, and sup[G]plied
Wine, [G]oil, refreshment—he was [C]healed.
I had my[G]self a [D7]wound concealed,
But [G]from that hour forgot the [C]smart,
And [G]peace bound [D7]up my broken [G]heart.

# Verse 6
In [G]pris'n I saw him next, con[C]demned
To [G]meet a traitor's [D7]doom at morn.
The [G]tide of lying tongues I [C]stemmed,
And [G]honored [D7]him 'mid shame and [G]scorn.
My [G]friendship's utmost zeal to [C]try,
He asked if [G]I for [D7]him would die.
The [G]flesh was weak; my blood ran [C]chill,
But [G]my free [D7]spirit cried, "I [G]will!"

# Verse 7
Then [G]in a moment to my [C]view
The [G]Stranger started [D7]from disguise.
The [G]tokens in his hands I [C]knew;
The [G]Savior [D7]stood before mine [G]eyes.
He [G]spake, and my poor name he [C]named,
"Of me thou [G]hast not [D7]been ashamed.
These [G]deeds shall thy memorial [C]be;
Fear [G]not, thou [D7]didst them unto [G]me."
`,
      },
      {
        id: "redeemer-of-israel",
        title: "Redeemer of Israel",
        key: "D",
        time: "4/4",
        strum: "D – D U – U D U (bright, marching)",
        credit: "Words: William W. Phelps, 1832 (adapted from Joseph Swain, 1792) · Music: Freeman Lewis, 1813 · Hymns no. 6 wording · Public domain",
        accuracy: { grade: "B", note: "Standard I–IV–V7 chart in D (capo 1 for hymnal Eb); LDS Hymns no. 6 wording; not yet checked by Matt" },
        body: `
> Hymns no. 6 is printed in Eb; shown here in D. Add Capo 1 for hymnal pitch.

# Verse 1
Re[D]deemer of Israel, Our [G]only de[D]light,
On [D]whom for a blessing we [A]call,
Our [D]shadow by [G]day And our [D]pillar by [A]night,
Our [D]King, our De[A7]liv'rer, our [D]all!

# Verse 2
We [D]know he is coming To [G]gather his [D]sheep
And [D]lead them to Zion in [A]love,
For [D]why in the [G]valley Of [D]death should they [A]weep
Or [D]in the lone [A7]wilderness [D]rove?

# Verse 3
How [D]long we have wandered As [G]strangers in [D]sin
And [D]cried in the desert for [A]thee!
Our [D]foes have re[G]joiced When our [D]sorrows they've [A]seen,
But [D]Israel will [A7]shortly be [D]free.

# Verse 4
As [D]children of Zion, Good [G]tidings for [D]us.
The [D]tokens already ap[A]pear.
Fear [D]not, and be [G]just, For the [D]kingdom is [A]ours.
The [D]hour of re[A7]demption is [D]near.
`,
      },
    ],
  },
);
