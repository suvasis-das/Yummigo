const dotenv = require("dotenv");
dotenv.config();

const bcrypt = require("bcrypt");
const connectDb = require("./config/connectionDb");
const User = require("./models/user");
const Recipes = require("./models/recipe");

const DEMO_CHEF_EMAIL = "chef@yummigo.app";

const SAMPLE_RECIPES = [
  {
    title: "Chicken Parm",
    time: "20 mins",
    difficulty: "Medium",
    mealType: "Dinner",
    rating: 4.0,
    ratingCount: 18,
    coverImage:
      "https://images.unsplash.com/photo-1632778149955-e80f8ceca2e8?auto=format&fit=crop&w=800&q=80",
    ingredients: [
      "2 chicken breasts",
      "1 cup tomato marinara sauce",
      "1 cup mozzarella cheese",
      "1/2 cup breadcrumbs",
      "1 cup steamed broccoli",
      "2 tbsp olive oil",
      "Garlic powder and oregano",
    ],
    instructions:
      "1. Season chicken breasts, coat lightly in breadcrumbs, and pan-sear in olive oil until golden.\n2. Spoon warm tomato marinara sauce over each cutlet and top with mozzarella.\n3. Broil 4 minutes until bubbly and serve alongside steamed broccoli.",
  },
  {
    title: "Chicken and Broccoli",
    time: "47 mins",
    difficulty: "Medium",
    mealType: "Lunch",
    rating: 4.2,
    ratingCount: 24,
    coverImage:
      "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80",
    ingredients: [
      "400g chicken thigh strips",
      "2 cups broccoli florets",
      "3 cloves garlic (minced)",
      "2 tbsp soy sauce",
      "1 tbsp sesame oil",
      "1 tbsp toasted sesame seeds",
      "Black pepper",
    ],
    instructions:
      "1. Marinate chicken strips with soy sauce, garlic, and pepper for 15 minutes.\n2. Sear chicken in sesame oil until browned, then toss in broccoli florets with a splash of water.\n3. Cover 4 minutes until broccoli is tender-crisp and finish with sesame seeds.",
  },
  {
    title: "Garlic Butter Herb Pasta",
    time: "35 mins",
    difficulty: "Easy",
    mealType: "Dinner",
    rating: 4.8,
    ratingCount: 42,
    coverImage:
      "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80",
    ingredients: [
      "250g penne or spaghetti",
      "3 ripe tomatoes (diced)",
      "4 cloves garlic (minced)",
      "3 tbsp unsalted butter",
      "2 tbsp olive oil",
      "1/2 cup grated Parmesan",
      "Fresh parsley",
    ],
    instructions:
      "1. Boil pasta in salted water until al dente, reserving 1/2 cup pasta water.\n2. Saute garlic and tomatoes in butter and olive oil until fragrant and saucy.\n3. Toss pasta with Parmesan and pasta water until glossy, then top with herbs.",
  },
  {
    title: "Paneer Butter Masala",
    time: "25 mins",
    difficulty: "Easy",
    mealType: "Dinner",
    rating: 4.6,
    ratingCount: 31,
    coverImage:
      "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
    ingredients: [
      "250g paneer cubes",
      "3 ripe tomatoes (pureed)",
      "2 tbsp butter",
      "1/4 cup fresh cream",
      "1 tbsp ginger-garlic paste",
      "1 tsp Kashmiri red chilli powder",
      "1 tsp garam masala",
    ],
    instructions:
      "1. Melt butter in a pan and saute ginger-garlic paste for 1 minute.\n2. Simmer tomato puree, chilli powder, and salt for 10 minutes until rich.\n3. Stir in garam masala, cream, and paneer cubes for 5 minutes and serve warm.",
  },
  {
    title: "Herb Roasted Salmon",
    time: "45 mins",
    difficulty: "Difficult",
    mealType: "Dinner",
    rating: 4.9,
    ratingCount: 53,
    coverImage:
      "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80",
    ingredients: [
      "2 salmon fillets",
      "1 cup fresh spinach and lettuce",
      "2 tbsp olive oil",
      "1 lemon (sliced)",
      "2 cloves garlic",
      "Sea salt and cracked pepper",
    ],
    instructions:
      "1. Season salmon fillets with sea salt, pepper, minced garlic, and lemon zest.\n2. Sear skin-side down in a hot skillet for 4 minutes, then roast at 200 C for 8 minutes.\n3. Serve over sauteed greens with fresh lemon.",
  },
  {
    title: "Beef Pho Noodle Bowl",
    time: "2 hours",
    difficulty: "Difficult",
    mealType: "Lunch",
    rating: 5.0,
    ratingCount: 64,
    coverImage:
      "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=800&q=80",
    ingredients: [
      "300g thinly sliced beef",
      "200g rice noodles",
      "4 cups beef bone broth",
      "2 star anise & cinnamon stick",
      "Fresh cilantro and scallions",
      "1 tbsp fish sauce",
    ],
    instructions:
      "1. Simmer beef broth with charred ginger, onion, star anise, and cinnamon for 90 minutes.\n2. Cook rice noodles and arrange in deep bowls with raw thinly sliced beef.\n3. Ladle piping hot broth over the beef and top with fresh herbs and scallions.",
  },
  {
    title: "Crispy Masala Dosa",
    time: "28 mins",
    difficulty: "Easy",
    mealType: "Breakfast",
    rating: 4.4,
    ratingCount: 29,
    coverImage:
      "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80",
    ingredients: [
      "2 cups fermented dosa batter",
      "3 boiled potatoes (mashed)",
      "1 onion (sliced)",
      "1 tsp mustard seeds",
      "Curry leaves & turmeric",
      "2 tbsp ghee",
    ],
    instructions:
      "1. Temper mustard seeds and curry leaves, saute onions and turmeric, then fold in mashed potatoes.\n2. Spread dosa batter thinly on a hot cast-iron tawa and drizzle ghee.\n3. Spoon potato filling inside, fold crisp, and serve with chutney.",
  },
  {
    title: "Fresh Garden Chicken Salad",
    time: "22 mins",
    difficulty: "Easy",
    mealType: "Lunch",
    rating: 4.5,
    ratingCount: 21,
    coverImage:
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
    ingredients: [
      "200g grilled chicken breast",
      "3 cups crisp lettuce & greens",
      "1 cup cherry tomatoes",
      "1 ripe avocado",
      "2 tbsp lemon-olive oil vinaigrette",
      "Toasted croutons",
    ],
    instructions:
      "1. Grill seasoned chicken breast until juicy and slice thinly.\n2. Toss crisp lettuce, halved cherry tomatoes, and sliced avocado with vinaigrette.\n3. Top with warm grilled chicken and crunchy croutons.",
  },
];

let seedChecked = false;
let inFlightSeed = null;

const ensureDemoSeed = async () => {
  if (seedChecked) {
    return { seeded: false };
  }
  if (inFlightSeed) {
    await inFlightSeed;
    return { seeded: false };
  }

  inFlightSeed = (async () => {
    let chef = await User.findOne({ email: DEMO_CHEF_EMAIL });
    if (!chef) {
      const hashPwd = await bcrypt.hash("YummigoDemo123!", 10);
      chef = await User.create({
        email: DEMO_CHEF_EMAIL,
        password: hashPwd,
      });
    }

    const totalCount = await Recipes.countDocuments();
    if (totalCount === 0) {
      const docs = SAMPLE_RECIPES.map((r) => ({
        ...r,
        createdBy: chef._id,
      }));
      await Recipes.insertMany(docs);
      seedChecked = true;
      console.log(`Seeded ${docs.length} sample recipes`);
      return { seeded: true, count: docs.length };
    }

    // Backfill difficulty/mealType/rating on existing demo recipes if upgraded from older schema
    const chefRecipes = await Recipes.find({ createdBy: chef._id });
    if (chefRecipes.length > 0) {
      const byTitle = new Map(SAMPLE_RECIPES.map((r) => [r.title, r]));
      for (const doc of chefRecipes) {
        const template = byTitle.get(doc.title);
        if (template && (!doc.ratingCount || !doc.mealType || !doc.difficulty)) {
          doc.difficulty = doc.difficulty || template.difficulty;
          doc.mealType = doc.mealType || template.mealType;
          doc.rating = doc.rating || template.rating;
          doc.ratingCount = doc.ratingCount || template.ratingCount;
          await doc.save();
        }
      }
    }

    seedChecked = true;
    return { seeded: false, count: totalCount };
  })().finally(() => {
    inFlightSeed = null;
  });

  return inFlightSeed;
};

if (require.main === module) {
  (async () => {
    try {
      await connectDb();
      const result = await ensureDemoSeed();
      console.log("Seed finished:", result);
      process.exit(0);
    } catch (err) {
      console.error("Seed failed:", err);
      process.exit(1);
    }
  })();
}

module.exports = { ensureDemoSeed, SAMPLE_RECIPES };
