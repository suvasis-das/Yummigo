import { useState } from "react";
import { Link, useLoaderData, useNavigate } from "react-router-dom";
import axios from "axios";
import { BsStopwatch } from "react-icons/bs";
import { FaHeart, FaRegStar, FaStar } from "react-icons/fa";
import profileImg from "../assets/profile.png";
import foodImg from "../assets/foodRecipe.png";
import Modal from "../components/Modal";
import InputForm from "../components/InputForm";
import {
  API_URL,
  extractApiError,
  getAuthToken,
  getImageUrl,
  getStoredFavourites,
  getStoredUser,
  saveStoredFavourites,
} from "../constants";

export default function RecipeDetails() {
  const initialRecipe = useLoaderData();
  const navigate = useNavigate();
  const currentUser = getStoredUser();

  const [recipe, setRecipe] = useState(initialRecipe);
  const [favItems, setFavItems] = useState(() => getStoredFavourites());
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [ratingMsg, setRatingMsg] = useState("");
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [error, setError] = useState("");

  if (!recipe) {
    return (
      <div className="empty-state page-fallback">
        <h2>Recipe not found</h2>
        <Link to="/" className="btn-primary">
          Back to recipes
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(currentUser?._id && recipe.createdBy === currentUser._id);
  const isFav = favItems.some((item) => item._id === recipe._id);
  const ingredientsList = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
    : String(recipe.ingredients || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const toggleFav = () => {
    const updated = isFav
      ? favItems.filter((item) => item._id !== recipe._id)
      : [...favItems, recipe];
    setFavItems(updated);
    saveStoredFavourites(updated);
  };

  const handleRate = async (stars) => {
    if (!getAuthToken()) {
      setAuthPromptOpen(true);
      return;
    }
    setRatingSubmitting(true);
    setError("");
    setRatingMsg("");
    try {
      const res = await axios.post(
        `${API_URL}/recipe/${recipe._id}/rate`,
        { rating: stars },
        {
          headers: { authorization: `Bearer ${getAuthToken()}` },
        }
      );
      setRecipe(res.data);
      setRatingMsg(`Thanks! You rated this ${stars}/5.`);
    } catch (err) {
      setError(extractApiError(err, "Could not submit rating."));
    } finally {
      setRatingSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this recipe permanently?")) return;
    setError("");
    try {
      await axios.delete(`${API_URL}/recipe/${recipe._id}`, {
        headers: { authorization: `Bearer ${getAuthToken()}` },
      });
      const updatedFavs = favItems.filter((item) => item._id !== recipe._id);
      saveStoredFavourites(updatedFavs);
      navigate("/myRecipe");
    } catch (err) {
      setError(extractApiError(err, "Failed to delete recipe."));
    }
  };

  const displayRating =
    typeof recipe.rating === "number" && recipe.rating > 0 ? recipe.rating.toFixed(1) : "New";

  return (
    <article className="detail-page">
      <div className="detail-topbar">
        <Link to="/" className="back-link">
          ← All Recipes
        </Link>
        <div className="detail-actions">
          <button
            type="button"
            className={`btn-secondary detail-fav-btn ${isFav ? "is-fav" : ""}`}
            onClick={toggleFav}
          >
            <FaHeart aria-hidden="true" />
            <span>{isFav ? "Saved" : "Save"}</span>
          </button>
          {isOwner ? (
            <>
              <Link to={`/editRecipe/${recipe._id}`} className="btn-secondary">
                Edit
              </Link>
              <button type="button" className="btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </>
          ) : null}
        </div>
      </div>

      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="detail-hero">
        <div className="detail-image-wrap">
          <img
            src={getImageUrl(recipe.coverImage, foodImg)}
            alt={recipe.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = foodImg;
            }}
          />
        </div>
        <div className="detail-meta">
          <div className="profile">
            <img src={profileImg} alt="Chef avatar" width="40" height="40" />
            <div>
              <span className="profile-label">Recipe by</span>
              <p className="profile-email">{recipe.email || "Community Chef"}</p>
            </div>
          </div>

          <h1 className="detail-title">{recipe.title}</h1>

          <div className="detail-badges">
            {recipe.time ? (
              <span className="detail-time-pill">
                <BsStopwatch aria-hidden="true" />
                <span>{recipe.time}</span>
              </span>
            ) : null}
            <span className="difficulty-pill">{recipe.difficulty || "Medium"}</span>
            <span className="meal-pill">{recipe.mealType || "Dinner"}</span>
            <span className="rating-badge">
              <FaStar className="rating-star" aria-hidden="true" />
              <span>
                {displayRating}
                {recipe.ratingCount > 0 ? ` (${recipe.ratingCount})` : ""}
              </span>
            </span>
          </div>

          <div className="rate-box">
            <span className="rate-label">Rate this recipe:</span>
            <div className="rate-stars" role="group" aria-label="Rate 1 to 5 stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className="rate-star-btn"
                  disabled={ratingSubmitting}
                  onClick={() => handleRate(star)}
                  aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                >
                  {(recipe.rating || 0) >= star ? <FaStar /> : <FaRegStar />}
                </button>
              ))}
            </div>
            {ratingMsg ? <span className="rate-feedback">{ratingMsg}</span> : null}
          </div>
        </div>
      </div>

      <div className="recipe-details-grid">
        <section className="detail-card">
          <h2>Ingredients</h2>
          <ul className="ingredients-list">
            {ingredientsList.map((item, idx) => (
              <li key={`${item}-${idx}`}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="detail-card">
          <h2>Instructions</h2>
          <div className="instructions-text">{recipe.instructions}</div>
        </section>
      </div>

      {authPromptOpen && (
        <Modal onClose={() => setAuthPromptOpen(false)}>
          <InputForm setIsOpen={() => setAuthPromptOpen(false)} />
        </Modal>
      )}
    </article>
  );
}
