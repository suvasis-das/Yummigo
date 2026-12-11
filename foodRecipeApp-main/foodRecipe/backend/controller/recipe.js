const mongoose = require("mongoose");
const multer = require("multer");
const Recipes = require("../models/recipe");
const { DIFFICULTIES, MEAL_TYPES } = Recipes;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error("Only JPEG, PNG, WebP, and GIF images are allowed"));
    }
    return cb(null, true);
  },
});

const uploadSingleImage = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Image must be smaller than 2 MB" });
      }
      return res.status(400).json({ message: err.message || "Invalid file upload" });
    }
    return next();
  });
};

const fileToDataUri = (file) => {
  if (!file || !file.buffer) return "";
  return `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
};

const normalizeIngredients = (raw) => {
  if (Array.isArray(raw)) {
    return raw
      .flatMap((item) => String(item).split(","))
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (typeof raw === "string") {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

const normalizeEnum = (raw, allowed, fallback) => {
  if (typeof raw !== "string") return fallback;
  const match = allowed.find((opt) => opt.toLowerCase() === raw.trim().toLowerCase());
  return match || fallback;
};

const getRecipes = async (req, res) => {
  try {
    const search = typeof req.query?.search === "string" ? req.query.search.trim() : "";
    const difficulty = typeof req.query?.difficulty === "string" ? req.query.difficulty.trim() : "";
    const mealType = typeof req.query?.mealType === "string" ? req.query.mealType.trim() : "";
    const filter = {};

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [{ title: regex }, { ingredients: regex }];
    }

    if (difficulty && DIFFICULTIES.includes(difficulty)) {
      filter.difficulty = difficulty;
    }

    if (mealType && MEAL_TYPES.includes(mealType)) {
      filter.mealType = mealType;
    }

    const recipes = await Recipes.find(filter).select("-ratings").sort({ createdAt: -1 });
    return res.json(recipes);
  } catch (err) {
    console.error("getRecipes error:", err);
    return res.status(500).json({ message: "Failed to load recipes" });
  }
};

const getRecipe = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recipe ID" });
    }

    const recipe = await Recipes.findById(req.params.id).populate("createdBy", "email");
    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    const obj = recipe.toObject();
    const creatorEmail =
      obj.createdBy && typeof obj.createdBy === "object" ? obj.createdBy.email : "";
    const creatorId =
      obj.createdBy && typeof obj.createdBy === "object" ? obj.createdBy._id : obj.createdBy;

    return res.json({
      ...obj,
      createdBy: creatorId,
      email: creatorEmail || "Community Chef",
    });
  } catch (err) {
    console.error("getRecipe error:", err);
    return res.status(500).json({ message: "Failed to load recipe" });
  }
};

const addRecipe = async (req, res) => {
  try {
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const instructions =
      typeof req.body?.instructions === "string" ? req.body.instructions.trim() : "";
    const time = typeof req.body?.time === "string" ? req.body.time.trim() : "";
    const ingredients = normalizeIngredients(req.body?.ingredients);
    const difficulty = normalizeEnum(req.body?.difficulty, DIFFICULTIES, "Medium");
    const mealType = normalizeEnum(req.body?.mealType, MEAL_TYPES, "Dinner");

    if (!title || ingredients.length === 0 || !instructions) {
      return res
        .status(400)
        .json({ message: "Title, ingredients, and instructions are required" });
    }

    const coverImage = req.file ? fileToDataUri(req.file) : "";

    const newRecipe = await Recipes.create({
      title,
      ingredients,
      instructions,
      time,
      difficulty,
      mealType,
      rating: 0,
      ratingCount: 0,
      coverImage,
      createdBy: req.user.id,
    });

    return res.status(201).json(newRecipe);
  } catch (err) {
    console.error("addRecipe error:", err);
    return res.status(500).json({ message: "Failed to create recipe" });
  }
};

const editRecipe = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recipe ID" });
    }

    const recipe = await Recipes.findById(req.params.id);
    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    if (!recipe.createdBy || recipe.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "You are not authorized to edit this recipe" });
    }

    const title = typeof req.body?.title === "string" ? req.body.title.trim() : recipe.title;
    const instructions =
      typeof req.body?.instructions === "string"
        ? req.body.instructions.trim()
        : recipe.instructions;
    const time = typeof req.body?.time === "string" ? req.body.time.trim() : recipe.time;
    const ingredients =
      req.body?.ingredients !== undefined
        ? normalizeIngredients(req.body.ingredients)
        : recipe.ingredients;
    const difficulty =
      req.body?.difficulty !== undefined
        ? normalizeEnum(req.body.difficulty, DIFFICULTIES, recipe.difficulty || "Medium")
        : recipe.difficulty;
    const mealType =
      req.body?.mealType !== undefined
        ? normalizeEnum(req.body.mealType, MEAL_TYPES, recipe.mealType || "Dinner")
        : recipe.mealType;

    if (!title || ingredients.length === 0 || !instructions) {
      return res
        .status(400)
        .json({ message: "Title, ingredients, and instructions are required" });
    }

    const coverImage = req.file ? fileToDataUri(req.file) : recipe.coverImage;

    const updated = await Recipes.findByIdAndUpdate(
      req.params.id,
      { title, ingredients, instructions, time, difficulty, mealType, coverImage },
      { new: true, runValidators: true }
    );

    return res.json(updated);
  } catch (err) {
    console.error("editRecipe error:", err);
    return res.status(500).json({ message: "Failed to update recipe" });
  }
};

const rateRecipe = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recipe ID" });
    }

    const value = Number(req.body?.rating);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
    }

    const recipe = await Recipes.findById(req.params.id).populate("createdBy", "email");
    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    const existingIndex = recipe.ratings.findIndex(
      (entry) => entry.user.toString() === req.user.id
    );

    if (existingIndex >= 0) {
      recipe.ratings[existingIndex].value = value;
    } else {
      recipe.ratings.push({ user: req.user.id, value });
    }

    const sum = recipe.ratings.reduce((acc, entry) => acc + entry.value, 0);
    recipe.ratingCount = recipe.ratings.length;
    recipe.rating = Number((sum / recipe.ratingCount).toFixed(1));

    await recipe.save();

    const obj = recipe.toObject();
    const creatorEmail =
      obj.createdBy && typeof obj.createdBy === "object" ? obj.createdBy.email : "";
    const creatorId =
      obj.createdBy && typeof obj.createdBy === "object" ? obj.createdBy._id : obj.createdBy;

    return res.json({
      ...obj,
      createdBy: creatorId,
      email: creatorEmail || "Community Chef",
    });
  } catch (err) {
    console.error("rateRecipe error:", err);
    return res.status(500).json({ message: "Failed to submit rating" });
  }
};

const deleteRecipe = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recipe ID" });
    }

    const recipe = await Recipes.findById(req.params.id);
    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    if (!recipe.createdBy || recipe.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "You are not authorized to delete this recipe" });
    }

    await Recipes.deleteOne({ _id: req.params.id });
    return res.json({ status: "ok", id: req.params.id });
  } catch (err) {
    console.error("deleteRecipe error:", err);
    return res.status(500).json({ message: "Failed to delete recipe" });
  }
};

module.exports = {
  getRecipes,
  getRecipe,
  addRecipe,
  editRecipe,
  rateRecipe,
  deleteRecipe,
  upload,
  uploadSingleImage,
};
