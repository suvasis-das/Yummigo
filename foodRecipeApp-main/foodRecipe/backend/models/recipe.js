const mongoose = require("mongoose");

const DIFFICULTIES = ["Easy", "Medium", "Difficult"];
const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"];

const recipeSchema = mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    ingredients: {
      type: [String],
      required: true,
    },
    instructions: {
      type: String,
      required: true,
    },
    time: {
      type: String,
      default: "",
    },
    difficulty: {
      type: String,
      enum: DIFFICULTIES,
      default: "Medium",
    },
    mealType: {
      type: String,
      enum: MEAL_TYPES,
      default: "Dinner",
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 4.5,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
    ratings: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        value: {
          type: Number,
          min: 1,
          max: 5,
          required: true,
        },
      },
    ],
    coverImage: {
      type: String,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Recipes", recipeSchema);
module.exports.DIFFICULTIES = DIFFICULTIES;
module.exports.MEAL_TYPES = MEAL_TYPES;
