import React from "react";
import { Link } from "react-router-dom";
import SneakerProductHero from "../components/ui/SneakerProductHero";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import "../App.css";

const SHOWCASE_PRODUCT_ID = "kestrel-vapor-pace-3";

const VARIANTS = [
  {
    name: "Cloud",
    swatch: "#e5e7eb",
    tint: "#94a3b8",
    src: "/images/sneakers/cloud.png",
    stock: { 36: 9, 37: 3, 38: 0, 39: 6 },
  },
  {
    name: "Cobalt",
    swatch: "#2563eb",
    tint: "#3b82f6",
    src: "/images/sneakers/cobalt.png",
    stock: { 36: 5, 37: 11, 38: 4, 39: 2 },
  },
  {
    name: "Onyx",
    swatch: "#171717",
    tint: "#525252",
    src: "/images/sneakers/onyx.png",
    soldOut: ["36"],
    stock: { 36: 0, 37: 7, 38: 8, 39: 3 },
  },
];

const SIZES = [
  { label: "36", price: 3299, rating: 4.3, reviews: 86, stock: 9 },
  { label: "37", price: 3499, rating: 4.7, reviews: 142, stock: 3 },
  { label: "38", price: 3599, rating: 4.6, reviews: 98, stock: 4 },
  { label: "39", price: 3699, rating: 4.9, reviews: 59, stock: 6 },
];

export default function SneakerShowcase({ theme, onToggleTheme }) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const handleAddToCart = ({ variant, size, price }) => {
    addToCart({
      _id: `${SHOWCASE_PRODUCT_ID}-${variant.name.toLowerCase()}-${size}`,
      id: `${SHOWCASE_PRODUCT_ID}-${variant.name.toLowerCase()}-${size}`,
      name: `Kestrel Vapor Pace 3 (${variant.name}, Size ${size})`,
      price,
      image: variant.src,
      category: "Shoes",
      quantity: 1,
    });
  };

  const handleLikeChange = (liked) => {
    const currentlyLiked = isInWishlist(SHOWCASE_PRODUCT_ID);
    if (liked !== currentlyLiked) {
      toggleWishlist(SHOWCASE_PRODUCT_ID);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        color: "var(--text-dark)",
        position: "relative",
      }}
    >
      <header
        style={{
          position: "fixed",
          top: 16,
          left: 20,
          right: 20,
          zIndex: 50,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pointerEvents: "none",
        }}
      >
        <Link
          to="/products"
          style={{
            pointerEvents: "auto",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            borderRadius: 9999,
            border: "1px solid var(--border)",
            background: "color-mix(in oklab, var(--bg) 78%, transparent)",
            backdropFilter: "blur(10px)",
            color: "var(--text-dark)",
            fontSize: 13,
            fontWeight: 500,
            textDecoration: "none",
          }}
        >
          ← Back to catalog
        </Link>

        <button
          type="button"
          onClick={onToggleTheme}
          style={{
            pointerEvents: "auto",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            borderRadius: 9999,
            border: "1px solid var(--border)",
            background: "color-mix(in oklab, var(--bg) 78%, transparent)",
            backdropFilter: "blur(10px)",
            color: "var(--text-dark)",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          {theme === "dark" ? "☀ Light" : "☾ Dark"}
        </button>
      </header>

      <SneakerProductHero
        variants={VARIANTS}
        defaultVariant={0}
        eyebrow="Featured Drop · Running Shoe"
        title="Kestrel Vapor Pace 3"
        description="The Vapor Pace 3 pairs a springy foam core with a featherweight knit, so it gives back on race day and still feels kind on an easy Tuesday jog."
        sizes={SIZES}
        currency="₹"
        lowStock={3}
        toast="Added to Cart"
        onAddToCart={handleAddToCart}
        onLikeChange={handleLikeChange}
        height="100svh"
      />
    </div>
  );
}
