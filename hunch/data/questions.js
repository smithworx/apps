/* Closest Call question packs. Every answer is a number.
   year: true  -> shown without a thousands separator (1843, not 1,843)
   Loaded with a plain <script> so the app also works from file:// (the TV page, at least). */
window.CC_PACKS = [
  {
    id: "christmas",
    title: "Christmas Cheer",
    blurb: "Songs, movies, and traditions",
    questions: [
      { q: "How many gifts are given in total across all 12 verses of \"The Twelve Days of Christmas\"?", a: 364 },
      { q: "In what year was Charles Dickens' \"A Christmas Carol\" first published?", a: 1843, year: true },
      { q: "In what year was the song \"Jingle Bells\" first published?", a: 1857, year: true },
      { q: "In what year was \"Silent Night\" first performed?", a: 1818, year: true },
      { q: "In what year did the ballet \"The Nutcracker\" premiere?", a: 1892, year: true },
      { q: "In what year did Isaac Watts publish the words to \"Joy to the World\"?", a: 1719, year: true },
      { q: "In what year was the story of Rudolph the Red-Nosed Reindeer first published as a booklet?", a: 1939, year: true },
      { q: "In what year was the movie \"It's a Wonderful Life\" released?", a: 1946, year: true },
      { q: "In what year was the movie \"Home Alone\" released?", a: 1990, year: true },
      { q: "In what year was the movie \"Elf\" released?", a: 2003, year: true },
      { q: "About how many miles is it from the North Pole to the Equator?", a: 6215 },
      { q: "How many verses are in Luke chapter 2, the Christmas story?", a: 52 },
    ],
  },
  {
    id: "scripture",
    title: "Scripture & Nativity",
    blurb: "Bible, Book of Mormon, and Church history",
    questions: [
      { q: "How many verses are in Luke chapter 2?", a: 52 },
      { q: "How many verses are in Matthew chapter 2, the visit of the wise men?", a: 23 },
      { q: "In Helaman 14, Samuel the Lamanite said the sign of Christ's birth would come in how many years?", a: 5 },
      { q: "How many chapters are in the Book of Mormon?", a: 239 },
      { q: "How many chapters are in the whole Bible (Old and New Testament)?", a: 1189 },
      { q: "How many verses are in Psalm 119, the longest chapter in the Bible?", a: 176 },
      { q: "How many sections are in the Doctrine and Covenants (not counting the Official Declarations)?", a: 138 },
      { q: "In what year was The Church of Jesus Christ of Latter-day Saints organized?", a: 1830, year: true },
      { q: "In what year was the Kirtland Temple dedicated?", a: 1836, year: true },
      { q: "In what year did the first pioneers enter the Salt Lake Valley?", a: 1847, year: true },
      { q: "In what year was the Salt Lake Temple dedicated?", a: 1893, year: true },
    ],
  },
  {
    id: "numbers",
    title: "Wild Numbers",
    blurb: "General trivia, any age",
    questions: [
      { q: "How many bones are in an adult human body?", a: 206 },
      { q: "How many keys are on a standard piano?", a: 88 },
      { q: "How many total dots are on a pair of standard dice (all faces of both)?", a: 42 },
      { q: "How tall is the Statue of Liberty from the ground to the tip of the torch, in feet?", a: 305 },
      { q: "How tall is Mount Everest, in feet?", a: 29032 },
      { q: "About how many miles is the Moon from the Earth, on average?", a: 238855 },
      { q: "How many countries are members of the United Nations?", a: 193 },
      { q: "In what year did the Titanic sink?", a: 1912, year: true },
      { q: "In what year was the Declaration of Independence signed?", a: 1776, year: true },
      { q: "In what year did Utah become a state?", a: 1896, year: true },
    ],
  },
];
