// Feud! game data. Points are the number of "people surveyed" out of 100.
// These answers are written to sound like survey results; they are not real polling data.
// Rules (checked by tools/validate.mjs): 4-8 answers, sorted high to low, total <= 100, answer <= 24 chars.
window.FEUD_GAMES = [
  {
    id: "thanksgiving",
    title: "Thanksgiving Table",
    theme: "Holidays",
    rounds: [
      { q: "Name a food you'd find on a Thanksgiving table", mult: 1, answers: [
        { a: "Turkey", p: 38 }, { a: "Mashed potatoes", p: 16 }, { a: "Stuffing", p: 13 }, { a: "Pumpkin pie", p: 10 },
        { a: "Cranberry sauce", p: 8 }, { a: "Sweet potatoes", p: 5 }, { a: "Rolls", p: 4 }, { a: "Green bean casserole", p: 3 } ] },
      { q: "Name something people do after a big Thanksgiving dinner", mult: 1, answers: [
        { a: "Take a nap", p: 41 }, { a: "Watch football", p: 22 }, { a: "Eat dessert", p: 11 }, { a: "Do the dishes", p: 8 },
        { a: "Go for a walk", p: 6 }, { a: "Play games", p: 5 }, { a: "Loosen their belt", p: 3 } ] },
      { q: "Name something people say they're thankful for", mult: 1, answers: [
        { a: "Family", p: 42 }, { a: "God", p: 18 }, { a: "Health", p: 14 }, { a: "Friends", p: 9 },
        { a: "Food", p: 6 }, { a: "Their home", p: 5 } ] },
      { q: "Name something you pass around the dinner table", mult: 2, answers: [
        { a: "Rolls", p: 33 }, { a: "Gravy", p: 24 }, { a: "Salt and pepper", p: 18 }, { a: "Butter", p: 12 }, { a: "Mashed potatoes", p: 8 } ] },
      { q: "Name a reason Thanksgiving dinner might be late", mult: 3, answers: [
        { a: "Turkey isn't done", p: 52 }, { a: "Guests running late", p: 21 }, { a: "Oven trouble", p: 13 }, { a: "Burned something", p: 8 } ] },
    ],
    fastMoney: [
      { q: "Name a pie flavor", answers: [
        { a: "Pumpkin", p: 34 }, { a: "Apple", p: 30 }, { a: "Pecan", p: 14 }, { a: "Cherry", p: 10 }, { a: "Banana cream", p: 5 }, { a: "Key lime", p: 3 } ] },
      { q: "Name something that's orange", answers: [
        { a: "Carrot", p: 30 }, { a: "Orange", p: 28 }, { a: "Pumpkin", p: 20 }, { a: "Traffic cone", p: 8 }, { a: "Basketball", p: 6 } ] },
      { q: "Name a bird other than a turkey", answers: [
        { a: "Eagle", p: 26 }, { a: "Robin", p: 22 }, { a: "Chicken", p: 17 }, { a: "Blue jay", p: 12 }, { a: "Crow", p: 10 }, { a: "Pigeon", p: 6 } ] },
      { q: "Name a word that comes after \"pumpkin\"", answers: [
        { a: "Pie", p: 46 }, { a: "Patch", p: 20 }, { a: "Spice", p: 15 }, { a: "Seeds", p: 10 }, { a: "Bread", p: 5 } ] },
      { q: "Name something you do when you have guests over", answers: [
        { a: "Clean the house", p: 40 }, { a: "Cook", p: 25 }, { a: "Set the table", p: 12 }, { a: "Play games", p: 9 }, { a: "Give a tour", p: 6 } ] },
    ],
  },
  {
    id: "christmas",
    title: "Christmas Morning",
    theme: "Holidays",
    rounds: [
      { q: "Name something you hang on a Christmas tree", mult: 1, answers: [
        { a: "Ornaments", p: 36 }, { a: "Lights", p: 26 }, { a: "Tinsel", p: 12 }, { a: "Candy canes", p: 9 },
        { a: "Garland", p: 7 }, { a: "Star", p: 5 }, { a: "Popcorn string", p: 3 } ] },
      { q: "Name one of Santa's reindeer", mult: 1, answers: [
        { a: "Rudolph", p: 38 }, { a: "Dasher", p: 16 }, { a: "Comet", p: 12 }, { a: "Blitzen", p: 10 },
        { a: "Prancer", p: 8 }, { a: "Dancer", p: 7 }, { a: "Cupid", p: 5 } ] },
      { q: "Name a Christmas song", mult: 1, answers: [
        { a: "Jingle Bells", p: 30 }, { a: "Silent Night", p: 18 }, { a: "Rudolph", p: 14 }, { a: "White Christmas", p: 10 },
        { a: "Frosty the Snowman", p: 9 }, { a: "Deck the Halls", p: 7 } ] },
      { q: "Name something that's red and white", mult: 2, answers: [
        { a: "Candy cane", p: 44 }, { a: "Santa's suit", p: 22 }, { a: "Peppermint", p: 13 }, { a: "Canadian flag", p: 8 }, { a: "Target logo", p: 5 } ] },
      { q: "Name something kids leave out for Santa", mult: 3, answers: [
        { a: "Cookies", p: 55 }, { a: "Milk", p: 25 }, { a: "Carrots", p: 10 }, { a: "A note", p: 6 } ] },
    ],
    fastMoney: [
      { q: "Name a winter activity", answers: [
        { a: "Sledding", p: 32 }, { a: "Skiing", p: 25 }, { a: "Ice skating", p: 18 }, { a: "Snowball fight", p: 10 }, { a: "Building a snowman", p: 8 } ] },
      { q: "Name something you wrap", answers: [
        { a: "Presents", p: 70 }, { a: "Sandwich", p: 8 }, { a: "Sprained ankle", p: 7 }, { a: "Burrito", p: 6 }, { a: "Leftovers", p: 4 } ] },
      { q: "Name a Christmas movie", answers: [
        { a: "Elf", p: 27 }, { a: "Home Alone", p: 24 }, { a: "A Christmas Story", p: 15 }, { a: "The Grinch", p: 13 },
        { a: "The Polar Express", p: 9 }, { a: "It's a Wonderful Life", p: 6 } ] },
      { q: "Name something you'd find in a Christmas stocking", answers: [
        { a: "Candy", p: 40 }, { a: "Orange", p: 18 }, { a: "Toys", p: 15 }, { a: "Socks", p: 9 }, { a: "Coal", p: 8 } ] },
      { q: "Name something you'd find at the North Pole", answers: [
        { a: "Santa", p: 42 }, { a: "Snow", p: 20 }, { a: "Elves", p: 15 }, { a: "Polar bears", p: 12 }, { a: "Ice", p: 6 } ] },
    ],
  },
  {
    id: "christmas-feast",
    title: "Christmas Feast",
    theme: "Holidays",
    rounds: [
      { q: "Name a food people eat on Christmas Day", mult: 1, answers: [
        { a: "Ham", p: 34 }, { a: "Turkey", p: 22 }, { a: "Mashed potatoes", p: 12 }, { a: "Cookies", p: 10 },
        { a: "Roast beef", p: 8 }, { a: "Stuffing", p: 6 }, { a: "Pie", p: 4 } ] },
      { q: "Name a Christmas cookie", mult: 1, answers: [
        { a: "Sugar cookie", p: 36 }, { a: "Gingerbread", p: 24 }, { a: "Chocolate chip", p: 14 }, { a: "Snickerdoodle", p: 10 },
        { a: "Shortbread", p: 6 }, { a: "Peanut butter", p: 4 } ] },
      { q: "Name something people drink during the holidays", mult: 1, answers: [
        { a: "Hot chocolate", p: 38 }, { a: "Eggnog", p: 28 }, { a: "Apple cider", p: 14 }, { a: "Punch", p: 8 },
        { a: "Peppermint mocha", p: 6 }, { a: "Sparkling cider", p: 3 } ] },
      { q: "Name something you put on a gingerbread house", mult: 2, answers: [
        { a: "Icing", p: 40 }, { a: "Candy", p: 28 }, { a: "Gumdrops", p: 12 }, { a: "Candy canes", p: 10 }, { a: "Sprinkles", p: 6 } ] },
      { q: "Name something that can go wrong while cooking Christmas dinner", mult: 3, answers: [
        { a: "Burn the food", p: 42 }, { a: "Oven breaks", p: 20 }, { a: "Forgot an ingredient", p: 18 }, { a: "Undercooked meat", p: 12 } ] },
    ],
    fastMoney: [
      { q: "Name a Christmas dessert", answers: [
        { a: "Pie", p: 30 }, { a: "Cookies", p: 26 }, { a: "Cake", p: 16 }, { a: "Fudge", p: 12 }, { a: "Pudding", p: 8 }, { a: "Brownies", p: 4 } ] },
      { q: "Name a spice used in holiday baking", answers: [
        { a: "Cinnamon", p: 42 }, { a: "Nutmeg", p: 22 }, { a: "Ginger", p: 16 }, { a: "Cloves", p: 10 }, { a: "Allspice", p: 5 } ] },
      { q: "Name a store people flood before Christmas", answers: [
        { a: "Walmart", p: 34 }, { a: "Target", p: 26 }, { a: "Amazon", p: 16 }, { a: "Costco", p: 10 }, { a: "Mall", p: 8 } ] },
      { q: "Name something people hang outside for Christmas", answers: [
        { a: "Lights", p: 48 }, { a: "Wreath", p: 24 }, { a: "Stockings", p: 8 }, { a: "Garland", p: 7 }, { a: "Bows", p: 5 } ] },
      { q: "Name a Christmas tradition", answers: [
        { a: "Open presents", p: 36 }, { a: "Decorate the tree", p: 22 }, { a: "Hang stockings", p: 14 }, { a: "Watch movies", p: 10 },
        { a: "Bake cookies", p: 8 }, { a: "Caroling", p: 5 } ] },
    ],
  },
  {
    id: "deck-the-halls",
    title: "Deck the Halls",
    theme: "Holidays",
    rounds: [
      { q: "Name a Christmas movie character", mult: 1, answers: [
        { a: "Elf / Buddy", p: 28 }, { a: "The Grinch", p: 24 }, { a: "Santa", p: 18 }, { a: "Frosty", p: 12 },
        { a: "Kevin McCallister", p: 8 }, { a: "Rudolph", p: 5 } ] },
      { q: "Name something elves make in Santa's workshop", mult: 1, answers: [
        { a: "Toys", p: 48 }, { a: "Dolls", p: 14 }, { a: "Trains", p: 10 }, { a: "Bikes", p: 9 },
        { a: "Video games", p: 7 }, { a: "Teddy bears", p: 5 } ] },
      { q: "Name something kids ask Santa for", mult: 1, answers: [
        { a: "A bike", p: 26 }, { a: "Video games", p: 22 }, { a: "A doll", p: 16 }, { a: "A puppy", p: 14 },
        { a: "Phone", p: 10 }, { a: "Lego", p: 6 } ] },
      { q: "Name something you put in hot chocolate", mult: 2, answers: [
        { a: "Marshmallows", p: 48 }, { a: "Whipped cream", p: 24 }, { a: "Candy cane", p: 12 }, { a: "Chocolate chips", p: 8 }, { a: "Cinnamon", p: 4 } ] },
      { q: "Name something that can ruin Christmas morning", mult: 3, answers: [
        { a: "Broken toy", p: 32 }, { a: "Fighting kids", p: 26 }, { a: "Wrong gift", p: 18 }, { a: "No batteries", p: 14 }, { a: "Sick family", p: 6 } ] },
    ],
    fastMoney: [
      { q: "Name a Christmas decoration", answers: [
        { a: "Lights", p: 34 }, { a: "Ornaments", p: 22 }, { a: "Wreath", p: 16 }, { a: "Stockings", p: 12 }, { a: "Tree", p: 8 }, { a: "Nativity", p: 4 } ] },
      { q: "Name something that smells like Christmas", answers: [
        { a: "Pine / tree", p: 34 }, { a: "Cookies", p: 24 }, { a: "Cinnamon", p: 18 }, { a: "Peppermint", p: 12 }, { a: "Pinecones", p: 5 } ] },
      { q: "Name a way families travel for Christmas", answers: [
        { a: "Car", p: 42 }, { a: "Plane", p: 30 }, { a: "Train", p: 10 }, { a: "Bus", p: 6 }, { a: "Walk", p: 4 } ] },
      { q: "Name something people write at Christmas", answers: [
        { a: "Cards", p: 40 }, { a: "Wish list", p: 22 }, { a: "Letters to Santa", p: 18 }, { a: "Gift tags", p: 10 }, { a: "Thank-you notes", p: 6 } ] },
      { q: "Name a place associated with Christmas", answers: [
        { a: "North Pole", p: 40 }, { a: "Bethlehem", p: 22 }, { a: "Church", p: 14 }, { a: "Mall", p: 10 }, { a: "Home", p: 8 } ] },
    ],
  },
  {
    id: "christmas-story",
    title: "The Christmas Story",
    theme: "Faith",
    rounds: [
      { q: "Name a gift the wise men brought", mult: 1, answers: [
        { a: "Gold", p: 42 }, { a: "Frankincense", p: 30 }, { a: "Myrrh", p: 24 }, { a: "Spices", p: 2 } ] },
      { q: "Name an animal in the Christmas story", mult: 1, answers: [
        { a: "Sheep", p: 34 }, { a: "Donkey", p: 28 }, { a: "Camel", p: 18 }, { a: "Cow", p: 10 },
        { a: "Ox", p: 5 }, { a: "Dove", p: 2 } ] },
      { q: "Name a Christmas hymn", mult: 1, answers: [
        { a: "Silent Night", p: 36 }, { a: "Away in a Manger", p: 20 }, { a: "O Holy Night", p: 16 }, { a: "Joy to the World", p: 12 },
        { a: "The First Noel", p: 8 }, { a: "Hark the Herald", p: 5 } ] },
      { q: "Name someone who came to see the Christ child", mult: 2, answers: [
        { a: "Shepherds", p: 40 }, { a: "Wise men", p: 34 }, { a: "Angels", p: 14 }, { a: "Simeon", p: 6 } ] },
      { q: "Name a reason Christmas matters to Christians", mult: 3, answers: [
        { a: "Jesus was born", p: 55 }, { a: "God's love", p: 18 }, { a: "Hope", p: 10 }, { a: "Salvation", p: 8 }, { a: "Peace", p: 5 } ] },
    ],
    fastMoney: [
      { q: "Name something you'd see in Bethlehem", answers: [
        { a: "Manger", p: 30 }, { a: "Star", p: 24 }, { a: "Stable", p: 18 }, { a: "Sheep", p: 12 }, { a: "Inn", p: 8 }, { a: "Baby Jesus", p: 5 } ] },
      { q: "Name a word associated with Christmas angels", answers: [
        { a: "Glory", p: 28 }, { a: "Fear not", p: 22 }, { a: "Peace", p: 18 }, { a: "Good tidings", p: 16 }, { a: "Hallelujah", p: 10 } ] },
      { q: "Name something Mary and Joseph needed in Bethlehem", answers: [
        { a: "A room", p: 40 }, { a: "Food", p: 18 }, { a: "A place to rest", p: 16 }, { a: "Help", p: 12 }, { a: "Blankets", p: 6 } ] },
      { q: "Name a title or name for Jesus", answers: [
        { a: "Savior", p: 30 }, { a: "Christ", p: 24 }, { a: "Lord", p: 16 }, { a: "Son of God", p: 12 }, { a: "King", p: 10 }, { a: "Messiah", p: 5 } ] },
      { q: "Name something churches do at Christmas", answers: [
        { a: "Christmas program", p: 30 }, { a: "Sing carols", p: 26 }, { a: "Hold a service", p: 18 }, { a: "Nativity play", p: 14 }, { a: "Give to charity", p: 8 } ] },
    ],
  },
  {
    id: "snack-attack",
    title: "Snack Attack",
    theme: "Food",
    rounds: [
      { q: "Name a popular pizza topping", mult: 1, answers: [
        { a: "Pepperoni", p: 42 }, { a: "Sausage", p: 13 }, { a: "Mushrooms", p: 11 }, { a: "Extra cheese", p: 9 },
        { a: "Olives", p: 7 }, { a: "Pineapple", p: 6 }, { a: "Onions", p: 5 }, { a: "Bacon", p: 3 } ] },
      { q: "Name something you put on a hot dog", mult: 1, answers: [
        { a: "Ketchup", p: 34 }, { a: "Mustard", p: 30 }, { a: "Relish", p: 12 }, { a: "Onions", p: 9 }, { a: "Chili", p: 6 }, { a: "Sauerkraut", p: 4 } ] },
      { q: "Name a food you eat with your hands", mult: 1, answers: [
        { a: "Pizza", p: 30 }, { a: "Hamburger", p: 22 }, { a: "French fries", p: 15 }, { a: "Chicken wings", p: 12 }, { a: "Tacos", p: 8 }, { a: "Sandwich", p: 7 } ] },
      { q: "Name a flavor of ice cream", mult: 2, answers: [
        { a: "Vanilla", p: 32 }, { a: "Chocolate", p: 30 }, { a: "Strawberry", p: 14 }, { a: "Mint chocolate chip", p: 10 }, { a: "Cookie dough", p: 8 } ] },
      { q: "Name a food that's hard to eat neatly", mult: 3, answers: [
        { a: "Spaghetti", p: 40 }, { a: "Ribs", p: 22 }, { a: "Tacos", p: 18 }, { a: "Corn on the cob", p: 12 } ] },
    ],
    fastMoney: [
      { q: "Name a type of cheese", answers: [
        { a: "Cheddar", p: 40 }, { a: "Swiss", p: 18 }, { a: "Mozzarella", p: 15 }, { a: "American", p: 10 }, { a: "Parmesan", p: 8 } ] },
      { q: "Name a fruit that's yellow", answers: [
        { a: "Banana", p: 64 }, { a: "Lemon", p: 22 }, { a: "Pineapple", p: 6 }, { a: "Mango", p: 4 }, { a: "Starfruit", p: 2 } ] },
      { q: "Name a breakfast cereal", answers: [
        { a: "Cheerios", p: 28 }, { a: "Frosted Flakes", p: 18 }, { a: "Lucky Charms", p: 15 }, { a: "Froot Loops", p: 12 }, { a: "Cap'n Crunch", p: 9 }, { a: "Corn Flakes", p: 7 } ] },
      { q: "Name something people dip chips in", answers: [
        { a: "Salsa", p: 42 }, { a: "Queso", p: 20 }, { a: "Guacamole", p: 15 }, { a: "French onion dip", p: 10 }, { a: "Ranch", p: 8 } ] },
      { q: "Name a food that's crunchy", answers: [
        { a: "Chips", p: 34 }, { a: "Carrots", p: 18 }, { a: "Apples", p: 14 }, { a: "Pretzels", p: 12 }, { a: "Popcorn", p: 10 }, { a: "Celery", p: 7 } ] },
    ],
  },
  {
    id: "home-sweet-home",
    title: "Home Sweet Home",
    theme: "Home",
    rounds: [
      { q: "Name a room in a house", mult: 1, answers: [
        { a: "Kitchen", p: 30 }, { a: "Bedroom", p: 22 }, { a: "Bathroom", p: 18 }, { a: "Living room", p: 14 },
        { a: "Dining room", p: 7 }, { a: "Garage", p: 4 }, { a: "Basement", p: 3 } ] },
      { q: "Name a chore kids hate doing", mult: 1, answers: [
        { a: "Dishes", p: 32 }, { a: "Cleaning their room", p: 25 }, { a: "Taking out trash", p: 14 }, { a: "Laundry", p: 10 },
        { a: "Vacuuming", p: 8 }, { a: "Mowing the lawn", p: 6 } ] },
      { q: "Name something you'd find in a junk drawer", mult: 1, answers: [
        { a: "Batteries", p: 25 }, { a: "Rubber bands", p: 18 }, { a: "Pens", p: 16 }, { a: "Tape", p: 12 },
        { a: "Old keys", p: 10 }, { a: "Takeout menus", p: 8 }, { a: "Scissors", p: 5 } ] },
      { q: "Name something that wakes you up at night", mult: 2, answers: [
        { a: "Bathroom trip", p: 30 }, { a: "Strange noises", p: 25 }, { a: "The kids", p: 18 }, { a: "Bad dream", p: 12 }, { a: "Snoring", p: 10 } ] },
      { q: "Name something in your house that's always getting lost", mult: 3, answers: [
        { a: "TV remote", p: 52 }, { a: "Keys", p: 25 }, { a: "Phone", p: 12 }, { a: "Socks", p: 7 } ] },
    ],
    fastMoney: [
      { q: "Name an appliance in the kitchen", answers: [
        { a: "Refrigerator", p: 34 }, { a: "Microwave", p: 22 }, { a: "Stove", p: 20 }, { a: "Dishwasher", p: 12 }, { a: "Toaster", p: 8 } ] },
      { q: "Name something you sit on", answers: [
        { a: "Chair", p: 50 }, { a: "Couch", p: 28 }, { a: "Stool", p: 8 }, { a: "Bench", p: 6 }, { a: "Floor", p: 4 } ] },
      { q: "Name something with buttons", answers: [
        { a: "Remote", p: 30 }, { a: "Shirt", p: 25 }, { a: "Phone", p: 15 }, { a: "Coat", p: 12 }, { a: "Calculator", p: 8 }, { a: "Elevator", p: 5 } ] },
      { q: "Name something you find in a bathroom", answers: [
        { a: "Toilet", p: 30 }, { a: "Toothbrush", p: 20 }, { a: "Towel", p: 16 }, { a: "Soap", p: 12 }, { a: "Shower", p: 10 }, { a: "Mirror", p: 7 } ] },
      { q: "Name something people try to fix themselves", answers: [
        { a: "Leaky faucet", p: 28 }, { a: "Toilet", p: 20 }, { a: "Car", p: 18 }, { a: "Hole in the wall", p: 12 }, { a: "Bike", p: 8 }, { a: "Squeaky door", p: 5 } ] },
    ],
  },
  {
    id: "back-to-school",
    title: "Back to School",
    theme: "School",
    rounds: [
      { q: "Name something kids bring to school", mult: 1, answers: [
        { a: "Backpack", p: 30 }, { a: "Lunch", p: 20 }, { a: "Pencils", p: 16 }, { a: "Notebook", p: 12 },
        { a: "Homework", p: 9 }, { a: "Water bottle", p: 6 }, { a: "Laptop", p: 4 } ] },
      { q: "Name a school subject", mult: 1, answers: [
        { a: "Math", p: 38 }, { a: "Science", p: 18 }, { a: "English", p: 14 }, { a: "History", p: 12 },
        { a: "Reading", p: 7 }, { a: "Art", p: 5 }, { a: "Gym", p: 3 } ] },
      { q: "Name an excuse for not doing homework", mult: 1, answers: [
        { a: "The dog ate it", p: 45 }, { a: "I forgot", p: 20 }, { a: "Left it at home", p: 14 }, { a: "I was sick", p: 9 },
        { a: "Too busy", p: 5 }, { a: "Didn't understand it", p: 4 } ] },
      { q: "Name someone who works at a school", mult: 2, answers: [
        { a: "Teacher", p: 52 }, { a: "Principal", p: 20 }, { a: "Janitor", p: 12 }, { a: "Lunch lady", p: 8 }, { a: "Nurse", p: 5 } ] },
      { q: "Name something you see in a school cafeteria", mult: 3, answers: [
        { a: "Lunch trays", p: 32 }, { a: "Long tables", p: 28 }, { a: "Pizza", p: 20 }, { a: "Milk cartons", p: 12 } ] },
    ],
    fastMoney: [
      { q: "Name something kids do at recess", answers: [
        { a: "Play tag", p: 32 }, { a: "Swing", p: 25 }, { a: "Go down the slide", p: 14 }, { a: "Kickball", p: 11 }, { a: "Talk with friends", p: 8 } ] },
      { q: "Name something with an eraser", answers: [
        { a: "Pencil", p: 68 }, { a: "Whiteboard", p: 14 }, { a: "Chalkboard", p: 8 }, { a: "Pen", p: 4 }, { a: "Etch A Sketch", p: 3 } ] },
      { q: "Name a color of crayon", answers: [
        { a: "Red", p: 30 }, { a: "Blue", p: 25 }, { a: "Green", p: 15 }, { a: "Yellow", p: 12 }, { a: "Purple", p: 8 }, { a: "Black", p: 5 } ] },
      { q: "Name something a teacher writes on", answers: [
        { a: "Whiteboard", p: 40 }, { a: "Chalkboard", p: 25 }, { a: "Paper", p: 15 }, { a: "Report card", p: 8 }, { a: "Sticky notes", p: 5 } ] },
      { q: "Name a school supply", answers: [
        { a: "Pencil", p: 34 }, { a: "Paper", p: 18 }, { a: "Glue", p: 14 }, { a: "Crayons", p: 12 }, { a: "Scissors", p: 10 }, { a: "Ruler", p: 7 } ] },
    ],
  },
  {
    id: "summer-vacation",
    title: "Summer Vacation",
    theme: "Summer",
    rounds: [
      { q: "Name something you take to the beach", mult: 1, answers: [
        { a: "Towel", p: 30 }, { a: "Sunscreen", p: 24 }, { a: "Umbrella", p: 14 }, { a: "Swimsuit", p: 10 },
        { a: "Cooler", p: 8 }, { a: "Beach chair", p: 6 }, { a: "Sand toys", p: 4 } ] },
      { q: "Name a popular vacation spot", mult: 1, answers: [
        { a: "Hawaii", p: 26 }, { a: "Disneyland", p: 22 }, { a: "The beach", p: 16 }, { a: "Mexico", p: 12 }, { a: "Florida", p: 10 }, { a: "Las Vegas", p: 6 } ] },
      { q: "Name something that melts in the sun", mult: 1, answers: [
        { a: "Ice cream", p: 44 }, { a: "Popsicle", p: 20 }, { a: "Ice", p: 14 }, { a: "Chocolate", p: 10 }, { a: "Crayons", p: 6 }, { a: "Snowman", p: 3 } ] },
      { q: "Name something you pack in a suitcase", mult: 2, answers: [
        { a: "Clothes", p: 40 }, { a: "Toothbrush", p: 22 }, { a: "Shoes", p: 14 }, { a: "Swimsuit", p: 10 }, { a: "Pajamas", p: 8 } ] },
      { q: "Name something that can ruin a picnic", mult: 3, answers: [
        { a: "Ants", p: 50 }, { a: "Rain", p: 30 }, { a: "Bees", p: 10 }, { a: "Wind", p: 6 } ] },
    ],
    fastMoney: [
      { q: "Name a summer fruit", answers: [
        { a: "Watermelon", p: 50 }, { a: "Strawberries", p: 16 }, { a: "Peaches", p: 12 }, { a: "Cherries", p: 8 }, { a: "Blueberries", p: 6 } ] },
      { q: "Name something at a water park", answers: [
        { a: "Water slides", p: 40 }, { a: "Lazy river", p: 20 }, { a: "Wave pool", p: 15 }, { a: "Lifeguards", p: 10 }, { a: "Splash pad", p: 6 } ] },
      { q: "Name something you cook on a grill", answers: [
        { a: "Hamburgers", p: 40 }, { a: "Hot dogs", p: 25 }, { a: "Steak", p: 15 }, { a: "Chicken", p: 10 }, { a: "Corn", p: 6 } ] },
      { q: "Name something that buzzes", answers: [
        { a: "Bee", p: 55 }, { a: "Alarm clock", p: 15 }, { a: "Phone", p: 10 }, { a: "Fly", p: 8 }, { a: "Mosquito", p: 6 } ] },
      { q: "Name a way to cool off on a hot day", answers: [
        { a: "Go swimming", p: 40 }, { a: "Air conditioning", p: 22 }, { a: "Cold drink", p: 14 }, { a: "Sit by a fan", p: 10 }, { a: "Eat ice cream", p: 8 } ] },
    ],
  },
  {
    id: "game-day",
    title: "Game Day",
    theme: "Sports",
    rounds: [
      { q: "Name a sport played with a ball", mult: 1, answers: [
        { a: "Basketball", p: 26 }, { a: "Football", p: 24 }, { a: "Soccer", p: 20 }, { a: "Baseball", p: 14 },
        { a: "Tennis", p: 6 }, { a: "Volleyball", p: 4 }, { a: "Golf", p: 3 } ] },
      { q: "Name something you'd see at a football game", mult: 1, answers: [
        { a: "Players", p: 22 }, { a: "Cheerleaders", p: 20 }, { a: "Referees", p: 16 }, { a: "Fans", p: 14 },
        { a: "Mascot", p: 10 }, { a: "Hot dogs", p: 8 }, { a: "Marching band", p: 5 } ] },
      { q: "Name something athletes drink", mult: 1, answers: [
        { a: "Water", p: 50 }, { a: "Gatorade", p: 32 }, { a: "Protein shake", p: 8 }, { a: "Chocolate milk", p: 5 } ] },
      { q: "Name a sport in the Olympics", mult: 2, answers: [
        { a: "Swimming", p: 30 }, { a: "Gymnastics", p: 26 }, { a: "Track", p: 20 }, { a: "Figure skating", p: 10 }, { a: "Skiing", p: 8 } ] },
      { q: "Name something a coach yells", mult: 3, answers: [
        { a: "Run!", p: 34 }, { a: "Hustle!", p: 26 }, { a: "Go!", p: 18 }, { a: "Defense!", p: 14 } ] },
    ],
    fastMoney: [
      { q: "Name a sport played with a racket", answers: [
        { a: "Tennis", p: 58 }, { a: "Badminton", p: 15 }, { a: "Pickleball", p: 12 }, { a: "Racquetball", p: 8 }, { a: "Ping pong", p: 5 } ] },
      { q: "Name something that's round", answers: [
        { a: "Ball", p: 40 }, { a: "Wheel", p: 18 }, { a: "Pizza", p: 12 }, { a: "The sun", p: 10 }, { a: "Clock", p: 8 }, { a: "Orange", p: 6 } ] },
      { q: "Name a famous athlete", answers: [
        { a: "Michael Jordan", p: 30 }, { a: "LeBron James", p: 18 }, { a: "Tom Brady", p: 15 }, { a: "Babe Ruth", p: 10 }, { a: "Serena Williams", p: 8 }, { a: "Tiger Woods", p: 6 } ] },
      { q: "Name something you wear to play sports", answers: [
        { a: "Shoes", p: 30 }, { a: "Helmet", p: 25 }, { a: "Jersey", p: 18 }, { a: "Shorts", p: 10 }, { a: "Pads", p: 8 }, { a: "Gloves", p: 5 } ] },
      { q: "Name a sport you can do by yourself", answers: [
        { a: "Running", p: 30 }, { a: "Golf", p: 22 }, { a: "Swimming", p: 18 }, { a: "Biking", p: 12 }, { a: "Bowling", p: 8 } ] },
    ],
  },
  {
    id: "wild-kingdom",
    title: "Wild Kingdom",
    theme: "Animals",
    rounds: [
      { q: "Name an animal you'd see at the zoo", mult: 1, answers: [
        { a: "Lion", p: 26 }, { a: "Elephant", p: 22 }, { a: "Monkey", p: 16 }, { a: "Giraffe", p: 14 },
        { a: "Tiger", p: 8 }, { a: "Bear", p: 6 }, { a: "Zebra", p: 4 }, { a: "Penguin", p: 2 } ] },
      { q: "Name an animal that lives on a farm", mult: 1, answers: [
        { a: "Cow", p: 34 }, { a: "Pig", p: 22 }, { a: "Horse", p: 14 }, { a: "Chicken", p: 12 }, { a: "Sheep", p: 8 }, { a: "Goat", p: 6 } ] },
      { q: "Name an animal with stripes", mult: 1, answers: [
        { a: "Zebra", p: 58 }, { a: "Tiger", p: 26 }, { a: "Skunk", p: 8 }, { a: "Bee", p: 4 }, { a: "Raccoon", p: 2 } ] },
      { q: "Name an animal that can fly", mult: 2, answers: [
        { a: "Bird", p: 48 }, { a: "Bat", p: 22 }, { a: "Bee", p: 12 }, { a: "Butterfly", p: 8 }, { a: "Fly", p: 5 } ] },
      { q: "Name an animal that's really slow", mult: 3, answers: [
        { a: "Turtle", p: 50 }, { a: "Snail", p: 28 }, { a: "Sloth", p: 16 }, { a: "Slug", p: 4 } ] },
    ],
    fastMoney: [
      { q: "Name an animal that lives in the ocean", answers: [
        { a: "Shark", p: 30 }, { a: "Whale", p: 26 }, { a: "Dolphin", p: 18 }, { a: "Fish", p: 12 }, { a: "Octopus", p: 8 } ] },
      { q: "Name an animal with a long neck", answers: [
        { a: "Giraffe", p: 84 }, { a: "Swan", p: 6 }, { a: "Ostrich", p: 4 }, { a: "Llama", p: 3 }, { a: "Dinosaur", p: 2 } ] },
      { q: "Name an animal that hops", answers: [
        { a: "Kangaroo", p: 48 }, { a: "Rabbit", p: 32 }, { a: "Frog", p: 16 }, { a: "Grasshopper", p: 2 } ] },
      { q: "Name an animal that's black and white", answers: [
        { a: "Zebra", p: 40 }, { a: "Panda", p: 26 }, { a: "Skunk", p: 14 }, { a: "Penguin", p: 10 }, { a: "Cow", p: 6 }, { a: "Orca", p: 2 } ] },
      { q: "Name something a dog chases", answers: [
        { a: "Cat", p: 42 }, { a: "Ball", p: 22 }, { a: "Car", p: 14 }, { a: "Squirrel", p: 10 }, { a: "Its tail", p: 8 } ] },
    ],
  },
  {
    id: "kids-and-parents",
    title: "Kids & Parents",
    theme: "Family",
    rounds: [
      { q: "Name something parents are always telling kids to do", mult: 1, answers: [
        { a: "Clean your room", p: 34 }, { a: "Brush your teeth", p: 20 }, { a: "Do your homework", p: 16 }, { a: "Go to bed", p: 12 },
        { a: "Eat your vegetables", p: 8 }, { a: "Say please", p: 4 } ] },
      { q: "Name something kids beg for at the store", mult: 1, answers: [
        { a: "Candy", p: 42 }, { a: "Toys", p: 30 }, { a: "Gum", p: 8 }, { a: "Ice cream", p: 7 }, { a: "Soda", p: 5 }, { a: "Video games", p: 4 } ] },
      { q: "Name something a baby does all day", mult: 1, answers: [
        { a: "Sleep", p: 34 }, { a: "Cry", p: 26 }, { a: "Eat", p: 18 }, { a: "Fill diapers", p: 12 }, { a: "Drool", p: 6 } ] },
      { q: "Name something parents wish they had more of", mult: 2, answers: [
        { a: "Sleep", p: 44 }, { a: "Money", p: 24 }, { a: "Patience", p: 14 }, { a: "Time", p: 10 }, { a: "Coffee", p: 4 } ] },
      { q: "Name a reason kids say they can't go to bed", mult: 3, answers: [
        { a: "Not tired", p: 46 }, { a: "Thirsty", p: 22 }, { a: "Scared", p: 16 }, { a: "Need the bathroom", p: 12 } ] },
    ],
    fastMoney: [
      { q: "Name a board game", answers: [
        { a: "Monopoly", p: 34 }, { a: "Candy Land", p: 18 }, { a: "Scrabble", p: 14 }, { a: "Clue", p: 12 }, { a: "Sorry!", p: 10 }, { a: "Chutes and Ladders", p: 6 } ] },
      { q: "Name something kids collect", answers: [
        { a: "Cards", p: 28 }, { a: "Rocks", p: 22 }, { a: "Stickers", p: 18 }, { a: "Toys", p: 14 }, { a: "Coins", p: 10 } ] },
      { q: "Name something in a diaper bag", answers: [
        { a: "Diapers", p: 50 }, { a: "Wipes", p: 25 }, { a: "Bottle", p: 10 }, { a: "Pacifier", p: 8 }, { a: "Snacks", p: 4 } ] },
      { q: "Name part of a kid's bedtime routine", answers: [
        { a: "Brush teeth", p: 40 }, { a: "Put on pajamas", p: 22 }, { a: "Bedtime story", p: 18 }, { a: "Prayers", p: 10 }, { a: "Bath", p: 8 } ] },
      { q: "Name something kids are scared of", answers: [
        { a: "The dark", p: 42 }, { a: "Monsters", p: 22 }, { a: "Spiders", p: 12 }, { a: "Thunder", p: 10 }, { a: "Shots", p: 8 } ] },
    ],
  },
  {
    id: "sunday-best",
    title: "Sunday Best",
    theme: "Faith",
    rounds: [
      { q: "Name a story from the Bible", mult: 1, answers: [
        { a: "Noah's Ark", p: 30 }, { a: "David and Goliath", p: 22 }, { a: "Adam and Eve", p: 14 }, { a: "Jonah and the whale", p: 12 },
        { a: "Daniel in lions' den", p: 8 }, { a: "Moses parts the sea", p: 6 }, { a: "Birth of Jesus", p: 4 } ] },
      { q: "Name something you bring to church", mult: 1, answers: [
        { a: "Scriptures", p: 40 }, { a: "Family", p: 18 }, { a: "Snacks", p: 12 }, { a: "Notebook", p: 9 }, { a: "Pen", p: 7 }, { a: "Offering", p: 6 } ] },
      { q: "Name an animal mentioned in the Bible", mult: 1, answers: [
        { a: "Lamb", p: 30 }, { a: "Snake", p: 22 }, { a: "Donkey", p: 16 }, { a: "Lion", p: 12 }, { a: "Dove", p: 8 }, { a: "Whale", p: 6 } ] },
      { q: "Name something families do on Sunday", mult: 2, answers: [
        { a: "Go to church", p: 50 }, { a: "Rest", p: 18 }, { a: "Big family dinner", p: 14 }, { a: "Take a nap", p: 8 }, { a: "Read scriptures", p: 6 } ] },
      { q: "Name something kids do to stay quiet in church", mult: 3, answers: [
        { a: "Color", p: 40 }, { a: "Eat snacks", p: 30 }, { a: "Read books", p: 14 }, { a: "Fall asleep", p: 10 } ] },
    ],
    fastMoney: [
      { q: "Name one of the Ten Commandments", answers: [
        { a: "Don't steal", p: 30 }, { a: "Don't kill", p: 22 }, { a: "Honor your parents", p: 18 }, { a: "Don't lie", p: 14 }, { a: "Keep the Sabbath", p: 8 } ] },
      { q: "Name someone or something in a nativity scene", answers: [
        { a: "Baby Jesus", p: 34 }, { a: "Mary", p: 18 }, { a: "Joseph", p: 12 }, { a: "Wise men", p: 12 }, { a: "Shepherds", p: 9 }, { a: "Animals", p: 7 } ] },
      { q: "Name a book of the Bible", answers: [
        { a: "Genesis", p: 34 }, { a: "Psalms", p: 16 }, { a: "Matthew", p: 14 }, { a: "Revelation", p: 12 }, { a: "Exodus", p: 10 }, { a: "John", p: 8 } ] },
      { q: "Name a hymn or church song", answers: [
        { a: "Amazing Grace", p: 40 }, { a: "Jesus Loves Me", p: 18 }, { a: "How Great Thou Art", p: 14 }, { a: "I Am a Child of God", p: 10 }, { a: "Silent Night", p: 8 } ] },
      { q: "Name something you do when you pray", answers: [
        { a: "Close your eyes", p: 40 }, { a: "Fold your arms", p: 25 }, { a: "Kneel", p: 15 }, { a: "Bow your head", p: 12 }, { a: "Say amen", p: 5 } ] },
    ],
  },
  {
    id: "movie-night",
    title: "Movie Night",
    theme: "Movies & TV",
    rounds: [
      { q: "Name a snack you eat at the movies", mult: 1, answers: [
        { a: "Popcorn", p: 62 }, { a: "Candy", p: 16 }, { a: "Soda", p: 8 }, { a: "Nachos", p: 6 }, { a: "Hot dog", p: 4 }, { a: "Pretzel", p: 2 } ] },
      { q: "Name a Disney princess", mult: 1, answers: [
        { a: "Cinderella", p: 24 }, { a: "Ariel", p: 18 }, { a: "Belle", p: 16 }, { a: "Snow White", p: 12 },
        { a: "Elsa", p: 10 }, { a: "Jasmine", p: 8 }, { a: "Moana", p: 6 } ] },
      { q: "Name a famous superhero", mult: 1, answers: [
        { a: "Superman", p: 30 }, { a: "Spider-Man", p: 24 }, { a: "Batman", p: 22 }, { a: "Iron Man", p: 8 }, { a: "Wonder Woman", p: 7 }, { a: "Captain America", p: 5 } ] },
      { q: "Name a cartoon movie with talking animals", mult: 2, answers: [
        { a: "The Lion King", p: 34 }, { a: "Finding Nemo", p: 22 }, { a: "Zootopia", p: 14 }, { a: "Madagascar", p: 10 }, { a: "Kung Fu Panda", p: 8 } ] },
      { q: "Name something that bugs you at the movies", mult: 3, answers: [
        { a: "People talking", p: 44 }, { a: "Phones", p: 30 }, { a: "Seat kicking", p: 14 }, { a: "Tall person in front", p: 8 } ] },
    ],
    fastMoney: [
      { q: "Name a famous cartoon character", answers: [
        { a: "Mickey Mouse", p: 36 }, { a: "Bugs Bunny", p: 20 }, { a: "SpongeBob", p: 16 }, { a: "Scooby-Doo", p: 10 }, { a: "Snoopy", p: 6 }, { a: "Garfield", p: 5 } ] },
      { q: "Name a famous movie villain", answers: [
        { a: "Darth Vader", p: 34 }, { a: "The Joker", p: 22 }, { a: "Voldemort", p: 14 }, { a: "Ursula", p: 10 }, { a: "Scar", p: 8 }, { a: "Cruella", p: 6 } ] },
      { q: "Name a movie that has a sequel", answers: [
        { a: "Toy Story", p: 30 }, { a: "Star Wars", p: 22 }, { a: "Frozen", p: 15 }, { a: "Shrek", p: 12 }, { a: "Cars", p: 8 } ] },
      { q: "Name something you'd find in a movie theater", answers: [
        { a: "Seats", p: 30 }, { a: "Big screen", p: 28 }, { a: "Popcorn", p: 18 }, { a: "Projector", p: 10 }, { a: "Exit signs", p: 5 } ] },
      { q: "Name a type of movie", answers: [
        { a: "Comedy", p: 32 }, { a: "Action", p: 26 }, { a: "Horror", p: 14 }, { a: "Drama", p: 12 }, { a: "Romance", p: 8 }, { a: "Animated", p: 5 } ] },
    ],
  },
  {
    id: "nine-to-five",
    title: "Nine to Five",
    theme: "Jobs",
    rounds: [
      { q: "Name a job that requires a uniform", mult: 1, answers: [
        { a: "Police officer", p: 26 }, { a: "Nurse", p: 20 }, { a: "Firefighter", p: 18 }, { a: "Military", p: 14 },
        { a: "Doctor", p: 8 }, { a: "Chef", p: 5 }, { a: "Pilot", p: 4 } ] },
      { q: "Name something you'd find on an office desk", mult: 1, answers: [
        { a: "Computer", p: 34 }, { a: "Pens", p: 18 }, { a: "Phone", p: 14 }, { a: "Stapler", p: 12 },
        { a: "Paper", p: 8 }, { a: "Coffee mug", p: 7 }, { a: "Family photos", p: 4 } ] },
      { q: "Name a job where people work the night shift", mult: 1, answers: [
        { a: "Nurse", p: 30 }, { a: "Police officer", p: 22 }, { a: "Security guard", p: 16 }, { a: "Doctor", p: 10 }, { a: "Baker", p: 8 }, { a: "Janitor", p: 6 } ] },
      { q: "Name a reason someone might be late to work", mult: 2, answers: [
        { a: "Traffic", p: 50 }, { a: "Overslept", p: 25 }, { a: "Car trouble", p: 10 }, { a: "The kids", p: 6 }, { a: "Bad weather", p: 4 } ] },
      { q: "Name a job kids say they want when they grow up", mult: 3, answers: [
        { a: "Doctor", p: 34 }, { a: "Firefighter", p: 24 }, { a: "Teacher", p: 18 }, { a: "Astronaut", p: 14 } ] },
    ],
    fastMoney: [
      { q: "Name a tool a carpenter uses", answers: [
        { a: "Hammer", p: 50 }, { a: "Saw", p: 22 }, { a: "Drill", p: 10 }, { a: "Tape measure", p: 8 }, { a: "Nails", p: 5 } ] },
      { q: "Name something a waiter brings to your table", answers: [
        { a: "Food", p: 34 }, { a: "Water", p: 26 }, { a: "Menu", p: 16 }, { a: "The check", p: 12 }, { a: "Napkins", p: 6 } ] },
      { q: "Name a job where you wear a hat", answers: [
        { a: "Chef", p: 30 }, { a: "Construction worker", p: 24 }, { a: "Police officer", p: 16 }, { a: "Firefighter", p: 12 }, { a: "Cowboy", p: 8 } ] },
      { q: "Name something you need to start a business", answers: [
        { a: "Money", p: 52 }, { a: "A good idea", p: 20 }, { a: "A plan", p: 12 }, { a: "Customers", p: 8 }, { a: "A license", p: 4 } ] },
      { q: "Name a job that involves animals", answers: [
        { a: "Veterinarian", p: 54 }, { a: "Zookeeper", p: 22 }, { a: "Farmer", p: 12 }, { a: "Dog groomer", p: 6 }, { a: "Dog walker", p: 4 } ] },
    ],
  },
  {
    id: "grandmas-house",
    title: "Grandma's House",
    theme: "Family",
    rounds: [
      { q: "Name something Grandma always has in her purse", mult: 1, answers: [
        { a: "Tissues", p: 30 }, { a: "Candy", p: 24 }, { a: "Gum", p: 14 }, { a: "Lipstick", p: 10 },
        { a: "Wallet", p: 8 }, { a: "Glasses", p: 6 }, { a: "Photos", p: 4 } ] },
      { q: "Name something grandparents love to do", mult: 1, answers: [
        { a: "Spoil the grandkids", p: 30 }, { a: "Garden", p: 18 }, { a: "Travel", p: 14 }, { a: "Bake", p: 12 }, { a: "Knit", p: 10 }, { a: "Play cards", p: 8 } ] },
      { q: "Name something Grandpa always says", mult: 1, answers: [
        { a: "Back in my day", p: 36 }, { a: "Turn that down", p: 18 }, { a: "Pull my finger", p: 14 }, { a: "Ask your mother", p: 12 }, { a: "When I was your age", p: 10 } ] },
      { q: "Name something Grandma bakes", mult: 2, answers: [
        { a: "Cookies", p: 44 }, { a: "Pie", p: 26 }, { a: "Cake", p: 14 }, { a: "Bread", p: 8 }, { a: "Brownies", p: 4 } ] },
      { q: "Name something older folks love to complain about", mult: 3, answers: [
        { a: "The weather", p: 34 }, { a: "Their health", p: 28 }, { a: "Prices", p: 20 }, { a: "Kids these days", p: 12 } ] },
    ],
    fastMoney: [
      { q: "Name a card game", answers: [
        { a: "Go Fish", p: 26 }, { a: "Uno", p: 24 }, { a: "Poker", p: 16 }, { a: "Solitaire", p: 12 }, { a: "Rummy", p: 10 }, { a: "War", p: 6 } ] },
      { q: "Name something that gets wrinkly", answers: [
        { a: "Skin", p: 40 }, { a: "Clothes", p: 25 }, { a: "Fingers in water", p: 15 }, { a: "Raisins", p: 10 }, { a: "Paper", p: 6 } ] },
      { q: "Name something people knit", answers: [
        { a: "Scarf", p: 44 }, { a: "Sweater", p: 24 }, { a: "Blanket", p: 14 }, { a: "Hat", p: 10 }, { a: "Socks", p: 6 } ] },
      { q: "Name a vegetable people grow in a garden", answers: [
        { a: "Tomatoes", p: 40 }, { a: "Carrots", p: 18 }, { a: "Lettuce", p: 12 }, { a: "Zucchini", p: 10 }, { a: "Cucumbers", p: 8 }, { a: "Peas", p: 6 } ] },
      { q: "Name something grandparents give their grandkids", answers: [
        { a: "Money", p: 34 }, { a: "Candy", p: 28 }, { a: "Hugs", p: 16 }, { a: "Gifts", p: 12 }, { a: "Advice", p: 6 } ] },
    ],
  },
  {
    id: "rise-and-shine",
    title: "Rise & Shine",
    theme: "Daily Life",
    rounds: [
      { q: "Name something people do right after waking up", mult: 1, answers: [
        { a: "Use the bathroom", p: 30 }, { a: "Check their phone", p: 22 }, { a: "Brush teeth", p: 14 }, { a: "Make coffee", p: 12 },
        { a: "Shower", p: 10 }, { a: "Stretch", p: 6 } ] },
      { q: "Name a breakfast food", mult: 1, answers: [
        { a: "Eggs", p: 30 }, { a: "Pancakes", p: 20 }, { a: "Bacon", p: 16 }, { a: "Cereal", p: 12 },
        { a: "Waffles", p: 8 }, { a: "Toast", p: 6 }, { a: "Oatmeal", p: 4 } ] },
      { q: "Name something people do to wake themselves up", mult: 1, answers: [
        { a: "Drink coffee", p: 46 }, { a: "Take a shower", p: 22 }, { a: "Exercise", p: 10 }, { a: "Splash cold water", p: 8 }, { a: "Open the blinds", p: 6 } ] },
      { q: "Name something that makes you late in the morning", mult: 2, answers: [
        { a: "Oversleeping", p: 44 }, { a: "Traffic", p: 22 }, { a: "The kids", p: 14 }, { a: "Can't find keys", p: 10 }, { a: "Long shower", p: 6 } ] },
      { q: "Name something you spread on toast", mult: 3, answers: [
        { a: "Butter", p: 50 }, { a: "Jam", p: 30 }, { a: "Peanut butter", p: 12 }, { a: "Avocado", p: 4 } ] },
    ],
    fastMoney: [
      { q: "Name a sound that wakes you up", answers: [
        { a: "Alarm", p: 50 }, { a: "Rooster", p: 14 }, { a: "Dog barking", p: 12 }, { a: "Kids", p: 10 }, { a: "Garbage truck", p: 8 } ] },
      { q: "Name something people drink in the morning", answers: [
        { a: "Coffee", p: 58 }, { a: "Orange juice", p: 20 }, { a: "Tea", p: 10 }, { a: "Water", p: 6 }, { a: "Milk", p: 4 } ] },
      { q: "Name something you brush", answers: [
        { a: "Teeth", p: 52 }, { a: "Hair", p: 32 }, { a: "Dog", p: 8 }, { a: "Horse", p: 4 } ] },
      { q: "Name something you put on before leaving home", answers: [
        { a: "Shoes", p: 38 }, { a: "Coat", p: 22 }, { a: "Clothes", p: 14 }, { a: "Makeup", p: 10 }, { a: "Deodorant", p: 8 } ] },
      { q: "Name something that's fluffy", answers: [
        { a: "Pillow", p: 32 }, { a: "Cloud", p: 24 }, { a: "Cotton candy", p: 16 }, { a: "Kitten", p: 12 }, { a: "Blanket", p: 8 }, { a: "Marshmallow", p: 5 } ] },
    ],
  },
  {
    id: "road-trip",
    title: "Road Trip",
    theme: "Travel",
    rounds: [
      { q: "Name something you pack for a road trip", mult: 1, answers: [
        { a: "Snacks", p: 38 }, { a: "Music", p: 16 }, { a: "Pillow", p: 12 }, { a: "Water", p: 10 },
        { a: "Games", p: 8 }, { a: "Map", p: 6 }, { a: "Phone charger", p: 6 } ] },
      { q: "Name something kids say on a road trip", mult: 1, answers: [
        { a: "Are we there yet?", p: 58 }, { a: "I'm hungry", p: 16 }, { a: "I need to pee", p: 10 }, { a: "I'm bored", p: 8 }, { a: "He's touching me", p: 4 } ] },
      { q: "Name a game people play in the car", mult: 1, answers: [
        { a: "I Spy", p: 36 }, { a: "License plate game", p: 20 }, { a: "20 Questions", p: 14 }, { a: "Car bingo", p: 10 }, { a: "Slug bug", p: 8 }, { a: "Alphabet game", p: 6 } ] },
      { q: "Name something you buy at a gas station", mult: 2, answers: [
        { a: "Gas", p: 40 }, { a: "Snacks", p: 26 }, { a: "Drinks", p: 18 }, { a: "Lottery tickets", p: 8 }, { a: "Ice", p: 4 } ] },
      { q: "Name something that can go wrong on a road trip", mult: 3, answers: [
        { a: "Flat tire", p: 50 }, { a: "Getting lost", p: 24 }, { a: "Car sickness", p: 14 }, { a: "Running out of gas", p: 8 } ] },
    ],
    fastMoney: [
      { q: "Name something with wheels", answers: [
        { a: "Car", p: 50 }, { a: "Bike", p: 20 }, { a: "Skateboard", p: 10 }, { a: "Truck", p: 8 }, { a: "Stroller", p: 6 } ] },
      { q: "Name a state known for its mountains", answers: [
        { a: "Colorado", p: 44 }, { a: "Utah", p: 16 }, { a: "Montana", p: 12 }, { a: "Wyoming", p: 10 }, { a: "Tennessee", p: 6 } ] },
      { q: "Name something you see along the highway", answers: [
        { a: "Billboards", p: 34 }, { a: "Cows", p: 18 }, { a: "Road signs", p: 16 }, { a: "Gas stations", p: 12 }, { a: "Trash", p: 8 }, { a: "Roadkill", p: 6 } ] },
      { q: "Name a fast food restaurant", answers: [
        { a: "McDonald's", p: 46 }, { a: "Burger King", p: 14 }, { a: "Wendy's", p: 12 }, { a: "Taco Bell", p: 10 }, { a: "Chick-fil-A", p: 8 } ] },
      { q: "Name a reason to pull the car over", answers: [
        { a: "Bathroom", p: 46 }, { a: "Get gas", p: 20 }, { a: "Flat tire", p: 14 }, { a: "Police", p: 10 }, { a: "Food", p: 6 } ] },
    ],
  },
  {
    id: "table-for-two",
    title: "Table for Two",
    theme: "Restaurants",
    rounds: [
      { q: "Name a type of restaurant", mult: 1, answers: [
        { a: "Italian", p: 26 }, { a: "Mexican", p: 24 }, { a: "Chinese", p: 20 }, { a: "Fast food", p: 12 }, { a: "Steakhouse", p: 8 }, { a: "Pizza place", p: 6 } ] },
      { q: "Name something you'd order at a diner", mult: 1, answers: [
        { a: "Pancakes", p: 26 }, { a: "Burger", p: 22 }, { a: "Milkshake", p: 18 }, { a: "Eggs", p: 12 }, { a: "Fries", p: 10 }, { a: "Pie", p: 6 } ] },
      { q: "Name something people complain about at restaurants", mult: 1, answers: [
        { a: "Slow service", p: 40 }, { a: "Cold food", p: 22 }, { a: "Wrong order", p: 16 }, { a: "Prices", p: 10 }, { a: "Too noisy", p: 6 } ] },
      { q: "Name something you find on a restaurant table", mult: 2, answers: [
        { a: "Salt and pepper", p: 40 }, { a: "Napkins", p: 22 }, { a: "Silverware", p: 16 }, { a: "Ketchup", p: 10 }, { a: "Menu", p: 6 } ] },
      { q: "Name something you ask a waiter for", mult: 3, answers: [
        { a: "A refill", p: 40 }, { a: "The check", p: 30 }, { a: "Napkins", p: 14 }, { a: "A to-go box", p: 10 } ] },
    ],
    fastMoney: [
      { q: "Name a Mexican food", answers: [
        { a: "Taco", p: 46 }, { a: "Burrito", p: 24 }, { a: "Enchilada", p: 12 }, { a: "Quesadilla", p: 8 }, { a: "Nachos", p: 6 } ] },
      { q: "Name a pasta dish", answers: [
        { a: "Spaghetti", p: 44 }, { a: "Lasagna", p: 22 }, { a: "Mac and cheese", p: 14 }, { a: "Fettuccine Alfredo", p: 10 }, { a: "Ravioli", p: 6 } ] },
      { q: "Name a drink you order at a restaurant", answers: [
        { a: "Water", p: 30 }, { a: "Soda", p: 28 }, { a: "Lemonade", p: 14 }, { a: "Iced tea", p: 12 }, { a: "Coffee", p: 8 } ] },
      { q: "Name something you eat with chopsticks", answers: [
        { a: "Rice", p: 40 }, { a: "Noodles", p: 30 }, { a: "Sushi", p: 22 }, { a: "Dumplings", p: 4 } ] },
      { q: "Name a dessert", answers: [
        { a: "Cake", p: 30 }, { a: "Ice cream", p: 26 }, { a: "Pie", p: 16 }, { a: "Brownie", p: 10 }, { a: "Cheesecake", p: 8 }, { a: "Cookies", p: 6 } ] },
    ],
  },
  {
    id: "wedding-bells",
    title: "Wedding Bells",
    theme: "Celebrations",
    rounds: [
      { q: "Name something you see at a wedding", mult: 1, answers: [
        { a: "The bride", p: 24 }, { a: "Cake", p: 22 }, { a: "Flowers", p: 16 }, { a: "The groom", p: 12 },
        { a: "Rings", p: 10 }, { a: "Dancing", p: 8 }, { a: "Photographer", p: 4 } ] },
      { q: "Name a popular wedding gift", mult: 1, answers: [
        { a: "Money", p: 32 }, { a: "Kitchen gadgets", p: 22 }, { a: "Dishes", p: 14 }, { a: "Blender", p: 10 }, { a: "Towels", p: 8 }, { a: "Gift card", p: 6 } ] },
      { q: "Name something a bride might forget on her wedding day", mult: 1, answers: [
        { a: "Something blue", p: 26 }, { a: "Veil", p: 20 }, { a: "Shoes", p: 18 }, { a: "Ring", p: 14 }, { a: "Her vows", p: 10 }, { a: "Lipstick", p: 6 } ] },
      { q: "Name a popular honeymoon spot", mult: 2, answers: [
        { a: "Hawaii", p: 44 }, { a: "Paris", p: 18 }, { a: "Mexico", p: 14 }, { a: "Caribbean", p: 12 }, { a: "Italy", p: 6 } ] },
      { q: "Name something that could go wrong at a wedding", mult: 3, answers: [
        { a: "Rain", p: 32 }, { a: "Someone objects", p: 28 }, { a: "Bride is late", p: 20 }, { a: "Lost rings", p: 14 } ] },
    ],
    fastMoney: [
      { q: "Name a flower", answers: [
        { a: "Rose", p: 54 }, { a: "Tulip", p: 16 }, { a: "Daisy", p: 14 }, { a: "Sunflower", p: 8 }, { a: "Lily", p: 6 } ] },
      { q: "Name something that's white", answers: [
        { a: "Snow", p: 30 }, { a: "Paper", p: 18 }, { a: "Wedding dress", p: 16 }, { a: "Milk", p: 14 }, { a: "Clouds", p: 10 }, { a: "Teeth", p: 6 } ] },
      { q: "Name something people throw", answers: [
        { a: "Ball", p: 40 }, { a: "A party", p: 20 }, { a: "Frisbee", p: 14 }, { a: "Rice", p: 10 }, { a: "Bouquet", p: 8 }, { a: "Tantrum", p: 4 } ] },
      { q: "Name a dance move", answers: [
        { a: "The twist", p: 22 }, { a: "Moonwalk", p: 20 }, { a: "Macarena", p: 18 }, { a: "The floss", p: 14 }, { a: "Chicken dance", p: 12 }, { a: "Sprinkler", p: 8 } ] },
      { q: "Name something that has layers", answers: [
        { a: "Cake", p: 36 }, { a: "Onion", p: 30 }, { a: "Lasagna", p: 14 }, { a: "Clothes", p: 8 }, { a: "Rocks", p: 6 } ] },
    ],
  },
  {
    id: "great-outdoors",
    title: "Great Outdoors",
    theme: "Outdoors",
    rounds: [
      { q: "Name something you take camping", mult: 1, answers: [
        { a: "Tent", p: 36 }, { a: "Sleeping bag", p: 22 }, { a: "Flashlight", p: 14 }, { a: "Food", p: 10 },
        { a: "Matches", p: 6 }, { a: "Bug spray", p: 5 }, { a: "Marshmallows", p: 4 } ] },
      { q: "Name something you roast over a campfire", mult: 1, answers: [
        { a: "Marshmallows", p: 56 }, { a: "Hot dogs", p: 26 }, { a: "S'mores", p: 8 }, { a: "Corn", p: 4 }, { a: "Potatoes", p: 3 } ] },
      { q: "Name an animal you might see while camping", mult: 1, answers: [
        { a: "Bear", p: 34 }, { a: "Deer", p: 24 }, { a: "Squirrel", p: 14 }, { a: "Raccoon", p: 12 }, { a: "Moose", p: 6 }, { a: "Snake", p: 5 } ] },
      { q: "Name something that bugs you while camping", mult: 2, answers: [
        { a: "Mosquitoes", p: 52 }, { a: "Rain", p: 18 }, { a: "Rocks under the tent", p: 12 }, { a: "Cold nights", p: 8 }, { a: "Bears", p: 6 } ] },
      { q: "Name something people do around a campfire", mult: 3, answers: [
        { a: "Tell stories", p: 42 }, { a: "Sing songs", p: 26 }, { a: "Roast food", p: 20 }, { a: "Warm up", p: 8 } ] },
    ],
    fastMoney: [
      { q: "Name something that has a trunk", answers: [
        { a: "Elephant", p: 46 }, { a: "Tree", p: 30 }, { a: "Car", p: 18 }, { a: "Pirate chest", p: 3 } ] },
      { q: "Name something you find in a forest", answers: [
        { a: "Trees", p: 50 }, { a: "Animals", p: 18 }, { a: "Leaves", p: 10 }, { a: "Bears", p: 8 }, { a: "Mushrooms", p: 6 } ] },
      { q: "Name a type of tree", answers: [
        { a: "Oak", p: 36 }, { a: "Pine", p: 26 }, { a: "Maple", p: 14 }, { a: "Palm", p: 10 }, { a: "Apple", p: 6 }, { a: "Christmas tree", p: 4 } ] },
      { q: "Name something you do at a lake", answers: [
        { a: "Fish", p: 38 }, { a: "Swim", p: 24 }, { a: "Go boating", p: 18 }, { a: "Kayak", p: 10 }, { a: "Water ski", p: 6 } ] },
      { q: "Name a bug", answers: [
        { a: "Ant", p: 30 }, { a: "Spider", p: 22 }, { a: "Bee", p: 16 }, { a: "Fly", p: 12 }, { a: "Ladybug", p: 8 }, { a: "Mosquito", p: 6 } ] },
    ],
  },
  {
    id: "pet-parade",
    title: "Pet Parade",
    theme: "Pets",
    rounds: [
      { q: "Name a common pet", mult: 1, answers: [
        { a: "Dog", p: 44 }, { a: "Cat", p: 30 }, { a: "Fish", p: 10 }, { a: "Hamster", p: 6 }, { a: "Bird", p: 4 }, { a: "Rabbit", p: 3 } ] },
      { q: "Name a popular dog name", mult: 1, answers: [
        { a: "Max", p: 22 }, { a: "Buddy", p: 18 }, { a: "Bella", p: 14 }, { a: "Rover", p: 12 },
        { a: "Spot", p: 10 }, { a: "Fido", p: 8 }, { a: "Lucy", p: 6 } ] },
      { q: "Name something a dog does when it's happy", mult: 1, answers: [
        { a: "Wags its tail", p: 62 }, { a: "Jumps", p: 16 }, { a: "Licks you", p: 10 }, { a: "Barks", p: 6 }, { a: "Rolls over", p: 4 } ] },
      { q: "Name something you buy at a pet store", mult: 2, answers: [
        { a: "Pet food", p: 46 }, { a: "Toys", p: 20 }, { a: "Leash", p: 12 }, { a: "Fish", p: 8 }, { a: "Treats", p: 6 } ] },
      { q: "Name a trick you can teach a dog", mult: 3, answers: [
        { a: "Sit", p: 40 }, { a: "Shake", p: 26 }, { a: "Roll over", p: 18 }, { a: "Play dead", p: 10 } ] },
    ],
    fastMoney: [
      { q: "Name something a cat does", answers: [
        { a: "Sleep", p: 30 }, { a: "Meow", p: 22 }, { a: "Purr", p: 18 }, { a: "Scratch", p: 12 }, { a: "Hiss", p: 6 }, { a: "Lick itself", p: 6 } ] },
      { q: "Name a pet that lives in a cage", answers: [
        { a: "Hamster", p: 32 }, { a: "Bird", p: 30 }, { a: "Guinea pig", p: 14 }, { a: "Rabbit", p: 10 }, { a: "Mouse", p: 8 } ] },
      { q: "Name something that's furry", answers: [
        { a: "Dog", p: 30 }, { a: "Cat", p: 26 }, { a: "Teddy bear", p: 16 }, { a: "Bear", p: 10 }, { a: "Blanket", p: 8 } ] },
      { q: "Name a name for a goldfish", answers: [
        { a: "Goldie", p: 40 }, { a: "Nemo", p: 30 }, { a: "Bubbles", p: 14 }, { a: "Fishy", p: 8 }, { a: "Finn", p: 4 } ] },
      { q: "Name something a pet owner has to clean up", answers: [
        { a: "Poop", p: 44 }, { a: "Hair", p: 24 }, { a: "Litter box", p: 14 }, { a: "Water bowl", p: 8 }, { a: "Chewed toys", p: 6 } ] },
    ],
  },
  {
    id: "forecast-says",
    title: "Forecast Says",
    theme: "Weather",
    rounds: [
      { q: "Name a type of weather", mult: 1, answers: [
        { a: "Rain", p: 30 }, { a: "Snow", p: 22 }, { a: "Sunny", p: 18 }, { a: "Windy", p: 10 },
        { a: "Cloudy", p: 8 }, { a: "Thunderstorms", p: 6 }, { a: "Fog", p: 3 } ] },
      { q: "Name something you need when it rains", mult: 1, answers: [
        { a: "Umbrella", p: 58 }, { a: "Raincoat", p: 22 }, { a: "Rain boots", p: 12 }, { a: "A car", p: 4 }, { a: "A hood", p: 2 } ] },
      { q: "Name something kids do on a snow day", mult: 1, answers: [
        { a: "Go sledding", p: 32 }, { a: "Build a snowman", p: 24 }, { a: "Stay in pajamas", p: 14 }, { a: "Snowball fight", p: 12 }, { a: "Drink hot cocoa", p: 8 }, { a: "Shovel", p: 6 } ] },
      { q: "Name a natural disaster", mult: 2, answers: [
        { a: "Tornado", p: 34 }, { a: "Earthquake", p: 26 }, { a: "Hurricane", p: 20 }, { a: "Flood", p: 10 }, { a: "Wildfire", p: 6 } ] },
      { q: "Name something you see in the sky", mult: 3, answers: [
        { a: "Clouds", p: 34 }, { a: "Sun", p: 28 }, { a: "Birds", p: 18 }, { a: "Moon", p: 14 } ] },
    ],
    fastMoney: [
      { q: "Name a season", answers: [
        { a: "Summer", p: 40 }, { a: "Winter", p: 24 }, { a: "Fall", p: 20 }, { a: "Spring", p: 14 } ] },
      { q: "Name something that's cold", answers: [
        { a: "Ice", p: 40 }, { a: "Snow", p: 26 }, { a: "Ice cream", p: 14 }, { a: "Freezer", p: 10 }, { a: "Popsicle", p: 6 } ] },
      { q: "Name something you wear in winter", answers: [
        { a: "Coat", p: 40 }, { a: "Gloves", p: 20 }, { a: "Beanie", p: 16 }, { a: "Scarf", p: 12 }, { a: "Boots", p: 8 } ] },
      { q: "Name a color in the rainbow", answers: [
        { a: "Red", p: 30 }, { a: "Blue", p: 22 }, { a: "Yellow", p: 16 }, { a: "Green", p: 14 }, { a: "Orange", p: 8 }, { a: "Purple", p: 6 } ] },
      { q: "Name something you'd see during a thunderstorm", answers: [
        { a: "Lightning", p: 60 }, { a: "Rain", p: 20 }, { a: "Dark clouds", p: 10 }, { a: "Power outage", p: 6 } ] },
    ],
  },
  {
    id: "ask-the-robot",
    title: "Ask the Robot",
    theme: "Tech",
    rounds: [
      { q: "Name a popular AI chatbot", mult: 1, answers: [
        { a: "ChatGPT", p: 48 }, { a: "Siri", p: 14 }, { a: "Alexa", p: 12 }, { a: "Gemini", p: 10 },
        { a: "Claude", p: 8 }, { a: "Copilot", p: 5 } ] },
      { q: "Name a big AI or tech company", mult: 1, answers: [
        { a: "OpenAI", p: 34 }, { a: "Google", p: 24 }, { a: "Microsoft", p: 16 }, { a: "Apple", p: 10 },
        { a: "Meta", p: 8 }, { a: "NVIDIA", p: 5 } ] },
      { q: "Name something people use AI for", mult: 1, answers: [
        { a: "Writing", p: 30 }, { a: "Homework", p: 22 }, { a: "Searching", p: 16 }, { a: "Making pictures", p: 14 },
        { a: "Coding", p: 8 }, { a: "Customer service", p: 5 } ] },
      { q: "Name something people complain AI gets wrong", mult: 2, answers: [
        { a: "Facts", p: 36 }, { a: "Math", p: 22 }, { a: "Names", p: 14 }, { a: "Current events", p: 12 }, { a: "Directions", p: 8 } ] },
      { q: "Name a reason people worry about AI", mult: 3, answers: [
        { a: "Job loss", p: 40 }, { a: "Taking over", p: 22 }, { a: "Privacy", p: 16 }, { a: "Fake news", p: 12 }, { a: "Cheating in school", p: 6 } ] },
    ],
    fastMoney: [
      { q: "Name a job people say AI might replace", answers: [
        { a: "Writer", p: 26 }, { a: "Customer service", p: 22 }, { a: "Driver", p: 18 }, { a: "Artist", p: 14 },
        { a: "Accountant", p: 10 }, { a: "Teacher", p: 6 } ] },
      { q: "Name something that sounds like sci-fi", answers: [
        { a: "Robots", p: 34 }, { a: "Flying cars", p: 24 }, { a: "Time travel", p: 16 }, { a: "Teleportation", p: 12 }, { a: "Clones", p: 8 } ] },
      { q: "Name a way people ask AI for help", answers: [
        { a: "Typing", p: 42 }, { a: "Voice", p: 28 }, { a: "Upload a photo", p: 14 }, { a: "An app", p: 8 }, { a: "Email", p: 4 } ] },
      { q: "Name a famous person in AI or tech", answers: [
        { a: "Elon Musk", p: 40 }, { a: "Sam Altman", p: 18 }, { a: "Bill Gates", p: 16 }, { a: "Mark Zuckerberg", p: 12 }, { a: "Steve Jobs", p: 8 } ] },
      { q: "Name something robots do in movies", answers: [
        { a: "Take over", p: 32 }, { a: "Fight", p: 24 }, { a: "Talk", p: 16 }, { a: "Help humans", p: 14 }, { a: "Go rogue", p: 8 } ] },
    ],
  },
  {
    id: "grab-bag",
    title: "Grab Bag",
    theme: "Mixed",
    rounds: [
      { q: "Name something people are afraid of", mult: 1, answers: [
        { a: "Spiders", p: 30 }, { a: "Heights", p: 24 }, { a: "Snakes", p: 18 }, { a: "The dark", p: 10 }, { a: "Clowns", p: 8 }, { a: "Public speaking", p: 6 } ] },
      { q: "Name something you can never have too much of", mult: 1, answers: [
        { a: "Money", p: 36 }, { a: "Time", p: 20 }, { a: "Love", p: 16 }, { a: "Friends", p: 12 }, { a: "Chocolate", p: 8 }, { a: "Sleep", p: 4 } ] },
      { q: "Name something people forget to do", mult: 1, answers: [
        { a: "Brush their teeth", p: 22 }, { a: "Lock the door", p: 20 }, { a: "Turn off the lights", p: 16 }, { a: "Call their mom", p: 14 }, { a: "Pay bills", p: 12 }, { a: "Take out the trash", p: 8 } ] },
      { q: "Name something people do in the shower", mult: 2, answers: [
        { a: "Sing", p: 46 }, { a: "Wash their hair", p: 22 }, { a: "Think", p: 14 }, { a: "Shave", p: 8 }, { a: "Daydream", p: 6 } ] },
      { q: "Name something that gets passed down in families", mult: 3, answers: [
        { a: "Jewelry", p: 34 }, { a: "Recipes", p: 28 }, { a: "Furniture", p: 20 }, { a: "Clothes", p: 12 } ] },
    ],
    fastMoney: [
      { q: "Name a famous mouse", answers: [
        { a: "Mickey", p: 70 }, { a: "Jerry", p: 12 }, { a: "Minnie", p: 8 }, { a: "Stuart Little", p: 6 } ] },
      { q: "Name something you blow", answers: [
        { a: "Bubbles", p: 30 }, { a: "Your nose", p: 24 }, { a: "Candles", p: 20 }, { a: "A kiss", p: 12 }, { a: "Balloon", p: 8 }, { a: "Whistle", p: 4 } ] },
      { q: "Name a fruit that's red", answers: [
        { a: "Apple", p: 40 }, { a: "Strawberry", p: 34 }, { a: "Cherry", p: 16 }, { a: "Raspberry", p: 6 }, { a: "Watermelon", p: 2 } ] },
      { q: "Name something you open", answers: [
        { a: "Door", p: 40 }, { a: "Window", p: 20 }, { a: "Present", p: 14 }, { a: "Book", p: 12 }, { a: "Jar", p: 8 } ] },
      { q: "Name a number people think is lucky", answers: [
        { a: "Seven", p: 70 }, { a: "Three", p: 14 }, { a: "Thirteen", p: 6 }, { a: "Eight", p: 4 }, { a: "Eleven", p: 2 } ] },
    ],
  },
];
