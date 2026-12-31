window.NSC = window.NSC || {};

NSC.SITE_NAME = "Jodie's No Sugar Challenge";
NSC.DAYS = 28;
NSC.NEXT_START = "Monday 4 January";
NSC.CHALLENGE_END = "Sunday 31 January";
NSC.LAUNCH = "Sunday 3 January";
NSC.STORAGE_KEY = "nsc-app-v2";
NSC.LEDGER_KEY = "nsc-ledger-v1";
NSC.ADMIN_PIN = "jodie28";
NSC.FORM_EMAIL = "";
NSC.TELEGRAM_URL = "";

NSC.SOCIALS = [
  { id: "tiktok", label: "TikTok", handle: "@jamminjodie", href: "https://www.tiktok.com/@jamminjodie" },
  { id: "instagram", label: "Instagram", handle: "@jodieofori", href: "https://www.instagram.com/jodieofori/" },
  { id: "youtube", label: "YouTube", handle: "@jodieofori", href: "https://www.youtube.com/@jodieofori" },
  { id: "facebook", label: "Facebook", handle: "Jodie Ofori", href: "https://www.facebook.com/profile.php?id=100022132479418" },
];

NSC.EBOOKS = [
  {
    id: "meal-book",
    title: "No Sugar Meal Book",
    text: "Everyday meals with no processed or added sugar. Protein, veg and fibre first.",
    href: "https://stan.store/jodieofori/p/no-sugar-meal-book-",
    was: "£14.97",
    price: "£9.97",
    cover: "assets/meal-book.jpg",
  },
  {
    id: "tracker-15",
    title: "No Sugar 15 Day Tracker",
    text: "A shorter printable tracker if you want a first run before the 28-day challenge.",
    href: "https://stan.store/jodieofori/p/no-sugar-15day-tracker",
    was: "£17.97",
    price: "£12.97",
    cover: "assets/tracker-15.jpg",
  },
];

NSC.PLANS = {
  free: { name: "Free", amount: 0, label: "£0" },
  pass: { name: "Challenge Pass", amount: 14.97, label: "£14.97", was: "£19.97" },
  club: { name: "The Club", amount: 8.97, label: "£8.97", was: "£12.97" },
};

NSC.RULES = [
  {
    n: "1",
    title: "No processed or added sugar",
    text: "Sweets, cakes, biscuits, fizzy drinks, juice, and sugar in your tea or coffee.",
  },
  {
    n: "2",
    title: "No junk food",
    text: "Leave the takeaways, crisps, and ultra-processed snacks for these 28 days.",
  },
  {
    n: "3",
    title: "Healthy eating",
    text: "Build meals around protein, vegetables and fibre. Whole fruit stays in.",
  },
  {
    n: "4",
    title: "10k steps",
    text: "Walk 10,000 steps every day. Split them up if you need to.",
  },
  {
    n: "5",
    title: "Check in everyday",
    text: "One tap. It takes less time than opening TikTok.",
  },
  {
    n: "6",
    title: "If you slip, you're still in",
    text: "Log it and carry on tomorrow. Nobody goes back to day one.",
  },
];

NSC.MOODS = {
  Energy: ["Low", "Okay", "High"],
  Sleep: ["Bad", "Okay", "Good"],
  Cravings: ["None", "Some", "Strong"],
};

NSC.THREADS = [
  {
    id: "checkin",
    title: "Day 9 check-in",
    text: "Today's thread. Say how it went in one line.",
    cta: "Check in",
    posts: [
      { name: "Maya R.", day: 9, time: "07:14", text: "Tea without sugar finally tastes like tea. Small win." },
      { name: "Tom H.", day: 9, time: "08:02", text: "Office biscuits on every desk. Walked past them." },
      { name: "Priya S.", day: 9, time: "12:41", text: "Packed lunch. No pudding. Feeling oddly proud." },
      { name: "Lewis K.", day: 8, time: "Yesterday", text: "Slipped on a birthday cake. Still here. Day 9 starts clean." },
    ],
  },
  {
    id: "sos",
    title: "Craving SOS",
    text: "Post here before you open the biscuit tin.",
    cta: "Get help",
    posts: [
      { name: "Aisha M.", day: 9, time: "21:06", text: "It's 9pm and I want chocolate. Someone talk me down." },
      { name: "Jodie", day: 0, time: "21:08", text: "You're not hungry. Drink a glass of water, brush your teeth, come back in ten minutes." },
      { name: "Ben C.", day: 11, time: "21:11", text: "Same wobble last night. I made peppermint tea and it passed." },
      { name: "Aisha M.", day: 9, time: "21:19", text: "Still here. Didn't open the tin. Thank you." },
    ],
  },
  {
    id: "group",
    title: "My accountability group",
    text: "Your small group for all 28 days.",
    cta: "Open",
    members: [
      { name: "You", status: "pending" },
      { name: "Nina P.", status: "clean" },
      { name: "Owen D.", status: "clean" },
      { name: "Farah L.", status: "slip" },
    ],
    posts: [
      { name: "Nina P.", day: 9, time: "06:50", text: "Checked in. Sleep was actually good." },
      { name: "Owen D.", day: 9, time: "07:22", text: "Day 9. Coffee black. Let's go." },
      { name: "Farah L.", day: 9, time: "09:10", text: "Had sugar in tea yesterday. Logging it and carrying on." },
    ],
  },
  {
    id: "dessert",
    title: "What are you having instead of dessert?",
    text: "Swaps, recipes and photos.",
    cta: "Join in",
    posts: [
      { name: "Chloe W.", day: 6, time: "20:14", text: "Greek yoghurt, berries, a square of 90% dark chocolate. Feels like a treat." },
      { name: "Samir A.", day: 12, time: "19:48", text: "Frozen grapes. Sounds boring. Isn't." },
      { name: "Hannah B.", day: 4, time: "21:02", text: "Apple slices with cinnamon. The kids ate them too." },
    ],
  },
  {
    id: "shops",
    title: "Supermarket finds",
    text: "Things with no added sugar that actually taste good.",
    cta: "Join in",
    posts: [
      { name: "Ruth E.", day: 7, time: "16:30", text: "M&S natural yoghurt, the thick one. Check the label, some flavours sneak sugar in." },
      { name: "Dan F.", day: 10, time: "13:12", text: "Tesco soda water with a squeeze of lime. Sorted the fizzy drink habit." },
      { name: "Leah N.", day: 5, time: "18:05", text: "Aldi nut butter, ingredients: nuts and salt. That's it." },
    ],
  },
  {
    id: "wins",
    title: "Wins",
    text: "Better sleep, clearer head, said no at a birthday. It all counts.",
    cta: "Share one",
    posts: [
      { name: "Mo A.", day: 14, time: "08:11", text: "Woke up before the alarm. That hasn't happened in years." },
      { name: "Ellie T.", day: 9, time: "15:40", text: "Said no to cake at a leaving do. Nobody minded." },
      { name: "Chris P.", day: 28, time: "09:00", text: "Finished the last box. Keeping the no-sugar tea." },
    ],
  },
];

NSC.LIBRARY = [
  {
    id: "ebook",
    title: "The No Sugar Meal Book",
    text: "Meals for the challenge: protein, veg and fibre, with no processed sugar.",
    cta: "Read",
    kicker: "Included with Challenge Pass",
    cover: "assets/meal-book.jpg",
  },
  {
    id: "swaps",
    title: "UK supermarket swaps",
    text: "What to buy instead, aisle by aisle.",
    cta: "Open",
    kicker: "Tesco, Sainsbury's, Aldi, Lidl, M&S",
  },
  {
    id: "labels",
    title: "How to read a label",
    text: "Sugar's other names, and where it hides.",
    cta: "Open",
    kicker: "Two minutes in the aisle",
  },
  {
    id: "eating-out",
    title: "Eating out",
    text: "What to order when everyone else gets pudding.",
    cta: "Open",
    kicker: "Restaurants, pubs, takeaways",
  },
  {
    id: "tracker",
    title: "Printable tracker",
    text: "The 28-day box for your fridge.",
    cta: "Download",
    kicker: "Print and tick",
  },
  {
    id: "replays",
    title: "Live replays",
    text: "Kick-offs, events and monthly Q&As with Jodie.",
    cta: "Watch",
    kicker: "Club and Challenge Pass",
  },
];

NSC.LIBRARY_PAGES = {
  ebook: {
    title: "The No Sugar Meal Book",
    intro: "The meal book behind the challenge. Short chapters you can read in a sitting.",
    sections: [
      {
        h: "Why 28 days",
        p: "Four weeks is long enough to feel a change, and short enough to finish. The box is the whole game: one cube out for every sugar-free day.",
      },
      {
        h: "The first three days",
        p: "Expect a louder sweet tooth, a dull headache, and a hunt for biscuits you forgot you owned. Drink water, eat proper meals, walk, and check in anyway.",
      },
      {
        h: "What counts",
        p: "Processed and added sugar is out. Junk food is out. Honey, syrups, juice and 'natural' sweeteners in packaged food count as sugar for these 28 days.",
      },
      {
        h: "If you slip",
        p: "Log it. Eat a normal meal. Go to bed. Tomorrow is the next day, not day one. The rule is honesty, not perfection.",
      },
    ],
  },
  swaps: {
    title: "UK supermarket swaps",
    intro: "Aisle by aisle. Always turn the pack over. Brands change recipes.",
    sections: [
      { h: "Breakfast", p: "Porridge oats with fruit, eggs, Greek yoghurt with no added sugar, or peanut butter on rye. Skip granola clusters, flavoured yoghurts and most breakfast cereals." },
      { h: "Drinks", p: "Tea or coffee without sugar, sparkling water, milk. Swap squash, juice and fizzy drinks for soda water with lemon or lime." },
      { h: "Lunch", p: "Soup with a short ingredient list, salad boxes without sweet dressings, cheese, eggs, leftovers. Watch the 'healthy' wraps and sushi sauces." },
      { h: "Snacks", p: "Nuts, cheese, olives, apples, oatcakes with a plain label. Leave cereal bars, flavoured rice cakes and yoghurt-coated anything." },
      { h: "Puddings", p: "Berries, frozen grapes, plain yoghurt, a square of very dark chocolate if the label is clean. Fruit juice is not a swap." },
    ],
  },
  labels: {
    title: "How to read a label",
    intro: "If it ends in -ose, or sounds like a syrup, treat it as sugar.",
    sections: [
      { h: "The obvious ones", p: "Sugar, sucrose, glucose, fructose, dextrose, maltose, lactose used as a sweetener." },
      { h: "The sneaky ones", p: "Glucose-fructose syrup, invert sugar, fruit juice concentrate, honey, agave, maple syrup, molasses, barley malt, coconut sugar, rice syrup." },
      { h: "Per 100g", p: "Look at sugars per 100g, not per serving. A 'low sugar' claim can still hide a sweet sauce in a tiny portion size." },
      { h: "No added sugar", p: "This can still mean the product is full of fruit juice concentrate. For the challenge, skip it unless the only sugar is from whole fruit you could recognise." },
    ],
  },
  "eating-out": {
    title: "Eating out",
    intro: "Order the food. Leave the glaze, the sticky sauce and the pudding menu.",
    sections: [
      { h: "Pubs and grills", p: "Steak, fish, chicken, salad, vegetables, potatoes. Ask for sauce on the side. Skip BBQ glaze and honey-roast anything." },
      { h: "Italian", p: "Tomato pasta, grilled fish, salad. Watch passata brands and bottled sauces. Tiramisu is a no." },
      { h: "Indian and Thai", p: "Tandoori, grilled fish, vegetable curries. Ask if sugar goes in the sauce. Many do. Rice is fine." },
      { h: "Coffee shops", p: "Americano, tea, sparkling water. The flavoured syrups are the trap, not the coffee." },
      { h: "Pudding", p: "Order a peppermint tea. If you want something, berries or cheese. You can still sit with people who are eating cake." },
    ],
  },
  tracker: {
    title: "Printable tracker",
    intro: "Stick it on the fridge. Cross a cube out each sugar-free day. If you slip, mark the day and carry on.",
    sections: [],
  },
  replays: {
    title: "Live replays",
    intro: "Kick-off with Jodie, Club events, plus monthly Q&As.",
    sections: [
      { h: "Challenge kick-off", p: "28 minutes. The rules, the first shop, and how check-in works. Watch this on day one." },
      { h: "Day 7 Q&A", p: "Headaches, weekends, and what to do when someone brings cake to the office." },
      { h: "Monthly Club live", p: "Open questions. Eating out, labels, events, and staying off sugar after day 28." },
    ],
  },
};

NSC.FRUIT_HINTS = [
  { kind: "good", x: 58, y: 16, lx: 80, ly: 28, label: "Banana", note: "Want chocolate? Have this" },
  { kind: "good", x: 36, y: 40, lx: 22, ly: 54, label: "Apple", note: "Whole fruit is fine" },
  { kind: "good", x: 28, y: 74, lx: 24, ly: 80, label: "Berries", note: "Pudding, without the sugar" },
  { kind: "good", x: 70, y: 68, lx: 84, ly: 52, label: "Orange", note: "Eat it. Skip the juice" },
];

NSC.DONUT_HINTS = [
  { kind: "bad", x: 36, y: 32, lx: 50, ly: 14, label: "Donut", note: "Icing is the trap" },
];

NSC.TREAT_HINTS = [
  { kind: "bad", x: 30, y: 34, lx: 22, ly: 14, label: "Cola", note: "Liquid sugar" },
  { kind: "bad", x: 72, y: 48, lx: 80, ly: 18, label: "Cake", note: "Added sugar, skip it" },
  { kind: "bad", x: 30, y: 78, lx: 28, ly: 90, label: "Sweets", note: "The colourful trap" },
];

NSC.TEN_THINGS = [
  { n: "01", title: "Cravings can be conquered", text: "The first days are loud. After about a week, the mental fight usually gets quieter." },
  { n: "02", title: "It is easier with people", text: "A shared challenge makes it harder to sneak a biscuit and easier to celebrate a small win." },
  { n: "03", title: "The first days can feel strange", text: "A fuzzy head, a dull ache, a hunt for biscuits you forgot you owned. Drink water and eat proper meals." },
  { n: "04", title: "Sleep can wobble", text: "Some people sleep worse before they sleep better. Keep the bedtime, even if the night feels restless." },
  { n: "05", title: "Want chocolate? Have fruit", text: "Whole fruit stays in. A banana, an apple, a handful of berries. Skip the juice." },
  { n: "06", title: "Sugar hides in savoury food", text: "Ketchup, sauces, dressings and shop-bought mayo can be the hard part, not the cake." },
  { n: "07", title: "Snack with a plan", text: "Energy can dip early on. Nuts, cheese, fruit and proper meals beat grazing on sweet things." },
  { n: "08", title: "Turn the pack over", text: "If it ends in -ose, or sounds like a syrup, treat it as sugar. Look at sugars per 100g." },
  { n: "09", title: "Stay strict on purpose", text: "A little sweetness can restart the debate. For 28 days, black and white is the easier path." },
  { n: "10", title: "You do not owe anyone pudding", text: "People will notice. A peppermint tea and a quiet no is enough." },
];

NSC.TIMELINE = [
  { when: "Days 1–3", title: "Cravings get loud", text: "Your sweet tooth will shout. Drink water, eat proper meals, and check in anyway." },
  { when: "Days 4–7", title: "Taste starts to change", text: "Tea without sugar begins to taste like tea. Fruit starts to feel like a treat." },
  { when: "Days 8–14", title: "Energy steadies", text: "The afternoon dip gets smaller. Sleep often improves once the sugar highs and lows settle." },
  { when: "Days 15–21", title: "The habit loosens", text: "Saying no gets quieter. Walking 10k starts to feel like part of the day." },
  { when: "Days 22–28", title: "The box empties", text: "One cube at a time, the last week is the proof. You can see how far you have come." },
];

NSC.JOURNEY = [
  { kicker: "Start here", title: "Thinking about quitting", text: "Read the six rules. They are free, and you can send them to whoever is doing it with you.", href: "#rules", cta: "Read the rules" },
  { kicker: "Next step", title: "Ready to start", text: "Join the waiting list, then start on Monday 4 January with the rest of the group.", href: "#/waitlist", cta: "Join the waiting list" },
  { kicker: "Keep going", title: "Staying sugar-free", text: "Check in every day. If you slip, log it and carry on. Nobody goes back to day one.", href: "#/login", cta: "Open your box" },
];

NSC.STORIES = [
  {
    name: "Muna",
    initials: "M",
    lead: "Honestly… harder than I expected, but also really eye-opening.",
    text: "I learned I was stronger than my cravings and it was actually a good reset. Physically I feel less bloated and more in control, and emotionally I felt proud showing up for myself. My biggest win was shifting from 'I can't' to building real discipline.",
  },
  {
    name: "Bridget",
    initials: "B",
    lead: "It was challenging because I'm a sucker for sweets, but pushing through made it so worth it.",
    text: "I went from 68.25 kg to 64.15 kg, felt more alert, and even had fewer acne breakouts during my cycle. The biggest win was no longer eating absentmindedly.",
  },
  {
    name: "Ayo",
    initials: "A",
    lead: "It was challenging but I enjoyed it—truly a game changer.",
    text: "This is my second time doing the No Sugar Challenge and I'd recommend it to anyone. I noticed changes in my face, felt stronger, and felt so good being in control of what I eat.",
  },
];

NSC.DEMO_LOGS = {
  1: { status: "clean", Energy: "Low", Sleep: "Bad", Cravings: "Strong", steps: true },
  2: { status: "clean", Energy: "Low", Sleep: "Okay", Cravings: "Strong", steps: true },
  3: { status: "clean", Energy: "Okay", Sleep: "Okay", Cravings: "Some", steps: true },
  4: { status: "clean", Energy: "Okay", Sleep: "Okay", Cravings: "Some", steps: true },
  5: { status: "clean", Energy: "Okay", Sleep: "Okay", Cravings: "Some", steps: true },
  6: { status: "clean", Energy: "Okay", Sleep: "Good", Cravings: "Some", steps: true },
  7: { status: "clean", Energy: "High", Sleep: "Good", Cravings: "Some", steps: true },
  8: { status: "clean", Energy: "High", Sleep: "Good", Cravings: "None", steps: true },
};
