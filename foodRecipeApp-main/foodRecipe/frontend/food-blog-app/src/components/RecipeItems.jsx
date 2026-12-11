import { useEffect, useMemo, useState } from "react";
import { Link, useLoaderData, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { BsStopwatch } from "react-icons/bs";
import { FaChevronDown, FaChevronUp, FaEdit, FaHeart, FaPlus, FaRegHeart, FaStar } from "react-icons/fa";
import { MdDelete } from "react-icons/md";
import foodImg from "../assets/foodRecipe.png";
import {
  API_URL,
  DIFFICULTY_OPTIONS,
  FAV_CHANGE_EVENT,
  MEAL_TYPE_OPTIONS,
  SETTINGS_CHANGE_EVENT,
  extractApiError,
  getAuthToken,
  getImageUrl,
  getSettings,
  getStoredFavourites,
  parseCookMinutes,
  saveStoredFavourites,
} from "../constants";

const DEFAULT_INGREDIENT_FILTERS = [
  "Tomato",
  "Chicken",
  "Broccoli",
  "Beef",
  "Salmon",
  "Lettuce",
  "Paneer",
  "Garlic",
  "Pasta",
];

const COOK_TIME_FILTERS = [
  { id: "under20", label: "Under 20 mins", match: (mins) => mins !== null && mins <= 20 },
  { id: "20to40", label: "20 - 40 mins", match: (mins) => mins !== null && mins > 20 && mins <= 40 },
  { id: "over40", label: "40+ mins", match: (mins) => mins !== null && mins > 40 },
];

export default function RecipeItems({
  searchQuery = "",
  onClearSearch,
  onShareClick,
}) {
  const recipes = useLoaderData();
  const location = useLocation();
  const navigate = useNavigate();

  const [allRecipes, setAllRecipes] = useState([]);
  const [favItems, setFavItems] = useState(() => getStoredFavourites());
  const [settings, setSettings] = useState(() => getSettings());
  const [sortBy, setSortBy] = useState(() => getSettings().defaultSort);
  const [statusError, setStatusError] = useState("");

  // Sidebar filter state
  const [selectedIngredients, setSelectedIngredients] = useState([]);
  const [selectedTimes, setSelectedTimes] = useState([]);
  const [selectedDifficulties, setSelectedDifficulties] = useState(() => {
    const s = getSettings();
    return s.preferredDifficulty !== "all" ? [s.preferredDifficulty] : [];
  });
  const [selectedMealTypes, setSelectedMealTypes] = useState([]);

  // Collapsible sections (Ingredients expanded by default like mockup)
  const [openSections, setOpenSections] = useState({
    ingredients: true,
    cookTime: false,
    difficulty: false,
    mealType: false,
  });

  const isMyRecipesPage = location.pathname === "/myRecipe";
  const isFavPage = location.pathname === "/favRecipe";

  useEffect(() => {
    setAllRecipes(Array.isArray(recipes) ? recipes : []);
    setFavItems(getStoredFavourites());
    setStatusError("");
  }, [recipes, location.pathname]);

  useEffect(() => {
    const syncFavs = () => setFavItems(getStoredFavourites());
    const syncSettings = () => {
      const next = getSettings();
      setSettings(next);
      setSortBy(next.defaultSort);
      setSelectedDifficulties(
        next.preferredDifficulty !== "all" ? [next.preferredDifficulty] : []
      );
    };
    window.addEventListener(FAV_CHANGE_EVENT, syncFavs);
    window.addEventListener(SETTINGS_CHANGE_EVENT, syncSettings);
    return () => {
      window.removeEventListener(FAV_CHANGE_EVENT, syncFavs);
      window.removeEventListener(SETTINGS_CHANGE_EVENT, syncSettings);
    };
  }, []);

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleArrayValue = (setter, value) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const clearAllFilters = () => {
    setSelectedIngredients([]);
    setSelectedTimes([]);
    setSelectedDifficulties([]);
    setSelectedMealTypes([]);
    if (onClearSearch) onClearSearch();
  };

  const activeFilterCount =
    selectedIngredients.length +
    selectedTimes.length +
    selectedDifficulties.length +
    selectedMealTypes.length +
    (searchQuery.trim() ? 1 : 0);

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = allRecipes.filter((item) => {
      const titleText = (item.title || "").toLowerCase();
      const ingList = Array.isArray(item.ingredients)
        ? item.ingredients.map((i) => String(i).toLowerCase())
        : String(item.ingredients || "")
            .toLowerCase()
            .split(",");
      const combinedIng = ingList.join(" ");

      if (q && !titleText.includes(q) && !combinedIng.includes(q)) {
        return false;
      }

      if (selectedIngredients.length > 0) {
        const hasAll = selectedIngredients.every(
          (ing) =>
            combinedIng.includes(ing.toLowerCase()) ||
            titleText.includes(ing.toLowerCase())
        );
        if (!hasAll) return false;
      }

      const mins = parseCookMinutes(item.time);

      if (settings.quickCookOnly && (mins === null || mins > 30)) {
        return false;
      }

      if (selectedTimes.length > 0) {
        const matchesTime = selectedTimes.some((timeId) => {
          const rule = COOK_TIME_FILTERS.find((r) => r.id === timeId);
          return rule ? rule.match(mins) : false;
        });
        if (!matchesTime) return false;
      }

      const diff = item.difficulty || "Medium";
      if (selectedDifficulties.length > 0 && !selectedDifficulties.includes(diff)) {
        return false;
      }

      const meal = item.mealType || "Dinner";
      if (selectedMealTypes.length > 0 && !selectedMealTypes.includes(meal)) {
        return false;
      }

      return true;
    });

    const sorted = [...matched];
    if (sortBy === "rating" || sortBy === "trending") {
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === "fastest") {
      sorted.sort((a, b) => {
        const ma = parseCookMinutes(a.time) ?? 9999;
        const mb = parseCookMinutes(b.time) ?? 9999;
        return ma - mb;
      });
    } else if (sortBy === "newest") {
      sorted.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    }

    return sorted;
  }, [
    allRecipes,
    searchQuery,
    selectedIngredients,
    selectedTimes,
    selectedDifficulties,
    selectedMealTypes,
    settings.quickCookOnly,
    sortBy,
  ]);

  const onDelete = async (e, id) => {
    e.stopPropagation();
    const confirmed = window.confirm("Delete this recipe permanently?");
    if (!confirmed) return;

    setStatusError("");
    try {
      await axios.delete(`${API_URL}/recipe/${id}`, {
        headers: {
          authorization: `Bearer ${getAuthToken()}`,
        },
      });
      setAllRecipes((prev) => prev.filter((recipe) => recipe._id !== id));
      const updatedFavs = favItems.filter((recipe) => recipe._id !== id);
      setFavItems(updatedFavs);
      saveStoredFavourites(updatedFavs);
    } catch (err) {
      setStatusError(extractApiError(err, "Could not delete recipe."));
    }
  };

  const toggleFavourite = (e, item) => {
    e.stopPropagation();
    const exists = favItems.some((recipe) => recipe._id === item._id);
    const updatedFavs = exists
      ? favItems.filter((recipe) => recipe._id !== item._id)
      : [...favItems, item];

    setFavItems(updatedFavs);
    saveStoredFavourites(updatedFavs);

    if (isFavPage) {
      setAllRecipes(updatedFavs);
    }
  };

  const heading = isMyRecipesPage
    ? "My Recipes"
    : isFavPage
      ? "Favorite Recipes"
      : activeFilterCount > 0
        ? `Matching Recipes (${filteredRecipes.length})`
        : "Trending Recipes";

  return (
    <div className="catalog-layout">
      {/* Left Filter Sidebar */}
      <aside className="filter-sidebar" aria-label="Recipe filters">
        <div className="filter-group">
          <button
            type="button"
            className="filter-group-header"
            onClick={() => toggleSection("ingredients")}
            aria-expanded={openSections.ingredients}
          >
            <span>Ingredients</span>
            {openSections.ingredients ? <FaChevronUp /> : <FaChevronDown />}
          </button>
          {openSections.ingredients && (
            <div className="filter-options">
              {DEFAULT_INGREDIENT_FILTERS.map((ing) => (
                <label key={ing} className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedIngredients.includes(ing)}
                    onChange={() => toggleArrayValue(setSelectedIngredients, ing)}
                  />
                  <span>{ing}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="filter-group">
          <button
            type="button"
            className="filter-group-header"
            onClick={() => toggleSection("cookTime")}
            aria-expanded={openSections.cookTime}
          >
            <span>Cook Time</span>
            {openSections.cookTime ? <FaChevronUp /> : <FaChevronDown />}
          </button>
          {openSections.cookTime && (
            <div className="filter-options">
              {COOK_TIME_FILTERS.map((opt) => (
                <label key={opt.id} className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedTimes.includes(opt.id)}
                    onChange={() => toggleArrayValue(setSelectedTimes, opt.id)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="filter-group">
          <button
            type="button"
            className="filter-group-header"
            onClick={() => toggleSection("difficulty")}
            aria-expanded={openSections.difficulty}
          >
            <span>Difficulty</span>
            {openSections.difficulty ? <FaChevronUp /> : <FaChevronDown />}
          </button>
          {openSections.difficulty && (
            <div className="filter-options">
              {DIFFICULTY_OPTIONS.map((diff) => (
                <label key={diff} className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedDifficulties.includes(diff)}
                    onChange={() => toggleArrayValue(setSelectedDifficulties, diff)}
                  />
                  <span>{diff}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="filter-group">
          <button
            type="button"
            className="filter-group-header"
            onClick={() => toggleSection("mealType")}
            aria-expanded={openSections.mealType}
          >
            <span>Meal Type</span>
            {openSections.mealType ? <FaChevronUp /> : <FaChevronDown />}
          </button>
          {openSections.mealType && (
            <div className="filter-options">
              {MEAL_TYPE_OPTIONS.map((meal) => (
                <label key={meal} className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedMealTypes.includes(meal)}
                    onChange={() => toggleArrayValue(setSelectedMealTypes, meal)}
                  />
                  <span>{meal}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {activeFilterCount > 0 ? (
          <button type="button" className="clear-filters-btn" onClick={clearAllFilters}>
            Clear filters ({activeFilterCount})
          </button>
        ) : null}
      </aside>

      {/* Right Recipe Grid */}
      <section className="recipes-main" aria-label={heading}>
        <div className="recipes-header-row">
          <div className="recipes-heading-wrap">
            <h2 className="trending-heading">{heading}</h2>
            {settings.quickCookOnly ? (
              <span className="active-pref-chip">Quick cook ≤ 30m</span>
            ) : null}
          </div>

          <div className="recipes-controls">
            <select
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort recipes"
            >
              <option value="trending">Sort: Trending</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="fastest">Sort: Fastest</option>
              <option value="newest">Sort: Newest</option>
            </select>
            <button
              type="button"
              className="share-recipe-btn"
              onClick={onShareClick}
            >
              <FaPlus aria-hidden="true" />
              <span>Share Recipe</span>
            </button>
          </div>
        </div>

        {statusError ? (
          <p className="form-error status-banner" role="alert">
            {statusError}
          </p>
        ) : null}

        {filteredRecipes.length === 0 ? (
          <div className="empty-state">
            <h3>
              {activeFilterCount > 0
                ? "No recipes match your current filters"
                : isMyRecipesPage
                  ? "You haven't published any recipes yet"
                  : isFavPage
                    ? "No favorite recipes saved yet"
                    : "No recipes available yet"}
            </h3>
            <p>
              {activeFilterCount > 0
                ? "Try unchecking an ingredient or clearing your search."
                : isMyRecipesPage
                  ? "Publish your first dish to see it here."
                  : isFavPage
                    ? "Tap the heart icon on any recipe card to save it here."
                    : "Be the first to share a recipe with the community."}
            </p>
            {activeFilterCount > 0 ? (
              <button type="button" className="btn-secondary" onClick={clearAllFilters}>
                Reset all filters
              </button>
            ) : isMyRecipesPage ? (
              <Link to="/addRecipe" className="btn-primary">
                Add your first recipe
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="card-container">
            {filteredRecipes.map((item) => {
              const isFav = favItems.some((res) => res._id === item._id);
              const imgSrc = getImageUrl(item.coverImage, foodImg);
              const difficulty = item.difficulty || "Medium";
              const hasRating = typeof item.rating === "number" && item.rating > 0;
              const ratingLabel = hasRating ? item.rating.toFixed(1) : "New";

              return (
                <article
                  key={item._id}
                  className="card"
                  onClick={() => navigate(`/recipe/${item._id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/recipe/${item._id}`);
                    }
                  }}
                >
                  <div className="card-image-wrap">
                    <img
                      src={imgSrc}
                      alt={item.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = foodImg;
                      }}
                    />
                    <button
                      type="button"
                      className={`card-heart-btn ${isFav ? "is-fav" : ""}`}
                      onClick={(e) => toggleFavourite(e, item)}
                      aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
                      title={isFav ? "Remove from favorites" : "Save to favorites"}
                    >
                      {isFav ? <FaHeart /> : <FaRegHeart />}
                    </button>

                    {isMyRecipesPage ? (
                      <div className="card-owner-actions" onClick={(e) => e.stopPropagation()}>
                        <Link
                          to={`/editRecipe/${item._id}`}
                          className="card-owner-btn"
                          aria-label={`Edit ${item.title}`}
                          title="Edit recipe"
                        >
                          <FaEdit />
                        </Link>
                        <button
                          type="button"
                          onClick={(e) => onDelete(e, item._id)}
                          className="card-owner-btn owner-delete"
                          aria-label={`Delete ${item.title}`}
                          title="Delete recipe"
                        >
                          <MdDelete />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="card-body">
                    <h3 className="title">{item.title}</h3>
                    <div className="timer">
                      <BsStopwatch aria-hidden="true" />
                      <span>{item.time || "Quick prep"}</span>
                    </div>
                    <div className="card-footer-row">
                      <span className="difficulty-pill">{difficulty}</span>
                      <span className="rating-badge" aria-label={`Rating ${ratingLabel}`}>
                        <FaStar className="rating-star" aria-hidden="true" />
                        <span>{ratingLabel}</span>
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
