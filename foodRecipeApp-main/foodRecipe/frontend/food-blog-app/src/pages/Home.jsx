import { useState } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import RecipeItems from "../components/RecipeItems";
import Modal from "../components/Modal";
import InputForm from "../components/InputForm";
import { getAuthToken } from "../constants";

const HERO_BANNER_URL =
  "https://images.unsplash.com/photo-1506368249639-73a05d6f6488?auto=format&fit=crop&w=1600&q=80";

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const outletCtx = useOutletContext() || {};
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const isHomeRoute = location.pathname === "/";
  const isMyRecipes = location.pathname === "/myRecipe";
  const isFav = location.pathname === "/favRecipe";

  const handleShareClick = () => {
    if (getAuthToken()) {
      navigate("/addRecipe");
    } else {
      setIsOpen(true);
    }
  };

  const heroTitle = isMyRecipes
    ? "Your personal recipe box"
    : isFav
      ? "Your saved favorite dishes"
      : "Find something good to cook";

  const heroSubtitle = isMyRecipes
    ? "Create, edit, and manage every dish you've shared"
    : isFav
      ? "Quick access to the recipes you loved most"
      : "Quick picks based on what you have on hand";

  return (
    <>
      <section className={`hero-banner ${!isHomeRoute ? "hero-compact" : ""}`}>
        <div
          className="hero-bg"
          style={{ backgroundImage: `url(${HERO_BANNER_URL})` }}
          aria-hidden="true"
        />
        <div className="hero-overlay" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-icon-badge" aria-hidden="true">
            <FaSearch />
          </div>
          <h1>{heroTitle}</h1>
          <p>{heroSubtitle}</p>
        </div>

        <div className="floating-search-wrap">
          <div className="floating-search">
            <FaSearch className="floating-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="floating-search-input"
              placeholder="Search ingredients or recipes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search ingredients or recipes"
            />
            {searchQuery ? (
              <button
                type="button"
                className="floating-search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                ×
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {isOpen && (
        <Modal onClose={() => setIsOpen(false)}>
          <InputForm
            setIsOpen={() => {
              setIsOpen(false);
              navigate("/addRecipe");
            }}
          />
        </Modal>
      )}

      <div id="recipes-grid" className="catalog-container">
        <RecipeItems
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery("")}
          onShareClick={handleShareClick}
          externalSettingsVersion={outletCtx.settingsVersion}
        />
      </div>
    </>
  );
}
