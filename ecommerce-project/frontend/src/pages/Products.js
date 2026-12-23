import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from '../api/axios';
import { NavigationBar } from '../components/Home/NavigationBar';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { products as fallbackProducts } from '../data/products';
import '../styles/home.css';
import '../styles/catalog.css';
import '../App.css';

const FALLBACK = 'https://via.placeholder.com/400x420/171717/737373?text=No+Image';

const INITIAL_PRODUCTS = (fallbackProducts || []).map((product) => ({
  ...product,
  _id: product._id || product.id,
}));

const RATING_OPTIONS = [
  { value: 'any', label: 'Any rating', min: 0 },
  { value: '4', label: '4 stars & up', min: 4 },
  { value: '3', label: '3 stars & up', min: 3 },
];

const COLLECTION_OPTIONS = [
  { value: 'all', label: 'All picks' },
  { value: 'featured', label: 'Featured only' },
  { value: 'new', label: 'New arrivals' },
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price_asc', label: 'Price low to high' },
  { value: 'price_desc', label: 'Price high to low' },
  { value: 'rating', label: 'Best rated' },
  { value: 'popular', label: 'Most popular' },
];

const formatCurrency = (amount) =>
  typeof amount === 'number'
    ? `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
    : amount;

/* Crisp inline Lucide-style icons (no extra npm dependency required) */
const IconCheck = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconStar = ({ filled = true, size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const IconChevronDown = () => (
  <svg className="catalog-sort-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const IconSliders = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

const IconSearch = () => (
  <svg className="catalog-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const IconX = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconHeart = ({ filled }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const IconCompare = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="17 1 21 5 17 9" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <polyline points="7 23 3 19 7 15" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);

const matchesProduct = (product, filters, priceBounds, ignoreCategory = false) => {
  const minRating =
    RATING_OPTIONS.find((opt) => opt.value === filters.rating)?.min ?? 0;
  const price = Number(product.price || 0);
  const stock = product.stock === undefined ? 1 : Number(product.stock || 0);
  const rating = Number(product.rating || 0);

  const categoryMatch =
    ignoreCategory ||
    filters.categories.length === 0 ||
    filters.categories.includes(product.category);

  const priceMatch =
    price >= filters.price[0] &&
    (filters.price[1] >= priceBounds[1] || price <= filters.price[1]);

  const stockMatch = !filters.inStock || stock > 0;
  const ratingMatch = rating >= minRating;

  const collectionMatch =
    filters.collection === 'all' ||
    (filters.collection === 'featured' && Boolean(product.featured)) ||
    (filters.collection === 'new' && Boolean(product.isNew));

  return categoryMatch && priceMatch && stockMatch && ratingMatch && collectionMatch;
};

const FilterPanel = ({
  idPrefix,
  categories,
  products,
  filters,
  priceBounds,
  priceStep,
  onToggleCategory,
  onPriceChange,
  onInStockChange,
  onRatingChange,
  onCollectionChange,
}) => {
  const [minBound, maxBound] = priceBounds;
  const [minVal, maxVal] = filters.price;
  const rangeSpan = Math.max(1, maxBound - minBound);
  const leftPercent = ((minVal - minBound) / rangeSpan) * 100;
  const rightPercent = 100 - ((maxVal - minBound) / rangeSpan) * 100;

  return (
    <div className="catalog-filter-panel">
      {/* Category */}
      <fieldset className="catalog-filter-group">
        <legend className="catalog-filter-legend">Category</legend>
        {categories.map((category) => {
          const count = products.filter(
            (product) =>
              product.category === category &&
              matchesProduct(product, filters, priceBounds, true)
          ).length;
          const checked = filters.categories.includes(category);
          const disabled = count === 0 && !checked;
          const inputId = `${idPrefix}-cat-${category}`;

          return (
            <label
              key={category}
              htmlFor={inputId}
              className={`catalog-check-row${disabled ? ' is-disabled' : ''}`}
            >
              <input
                id={inputId}
                type="checkbox"
                className="catalog-check-input"
                checked={checked}
                disabled={disabled}
                onChange={() => onToggleCategory(category)}
              />
              <span className="catalog-check-circle">
                {checked && <IconCheck />}
              </span>
              <span className="catalog-check-label">{category}</span>
              <span className="catalog-check-count">{count}</span>
            </label>
          );
        })}
      </fieldset>

      {/* Price */}
      <fieldset className="catalog-filter-group">
        <legend className="catalog-filter-legend">Price</legend>
        <div className="catalog-slider-wrap">
          <div className="catalog-slider-track">
            <div
              className="catalog-slider-range"
              style={{ left: `${leftPercent}%`, right: `${rightPercent}%` }}
            />
          </div>
          <input
            type="range"
            aria-label="Minimum price"
            className="catalog-slider-input"
            min={minBound}
            max={maxBound}
            step={priceStep}
            value={minVal}
            onChange={(e) => {
              const nextMin = Math.min(Number(e.target.value), maxVal - priceStep);
              onPriceChange([Math.max(minBound, nextMin), maxVal]);
            }}
          />
          <input
            type="range"
            aria-label="Maximum price"
            className="catalog-slider-input"
            min={minBound}
            max={maxBound}
            step={priceStep}
            value={maxVal}
            onChange={(e) => {
              const nextMax = Math.max(Number(e.target.value), minVal + priceStep);
              onPriceChange([minVal, Math.min(maxBound, nextMax)]);
            }}
          />
        </div>
        <div className="catalog-price-values">
          <span>{formatCurrency(minVal)}</span>
          <span>
            {formatCurrency(maxVal)}
            {maxVal >= maxBound ? '+' : ''}
          </span>
        </div>
      </fieldset>

      {/* In stock toggle */}
      <div
        className="catalog-switch-row"
        onClick={() => onInStockChange(!filters.inStock)}
      >
        <span className="catalog-switch-label">In stock only</span>
        <button
          type="button"
          role="switch"
          aria-checked={filters.inStock}
          aria-label="In stock only"
          className="catalog-switch"
          onClick={(e) => {
            e.stopPropagation();
            onInStockChange(!filters.inStock);
          }}
        >
          <span className="catalog-switch-thumb" />
        </button>
      </div>

      {/* Rating */}
      <fieldset className="catalog-filter-group">
        <legend className="catalog-filter-legend">Rating</legend>
        {RATING_OPTIONS.map((option) => {
          const inputId = `${idPrefix}-rating-${option.value}`;
          return (
            <label key={option.value} htmlFor={inputId} className="catalog-radio-row">
              <input
                id={inputId}
                type="radio"
                name={`${idPrefix}-rating`}
                className="catalog-check-input"
                checked={filters.rating === option.value}
                onChange={() => onRatingChange(option.value)}
              />
              <span className="catalog-radio-dot" />
              <span className="catalog-check-label" style={{ display: 'inline-flex', alignItems: 'center' }}>
                {option.min > 0 && (
                  <span className="catalog-stars-inline">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <IconStar key={idx} filled={idx < option.min} size={11} />
                    ))}
                  </span>
                )}
                {option.label}
              </span>
            </label>
          );
        })}
      </fieldset>

      {/* Collection */}
      <fieldset className="catalog-filter-group">
        <legend className="catalog-filter-legend">Collection</legend>
        {COLLECTION_OPTIONS.map((option) => {
          const inputId = `${idPrefix}-collection-${option.value}`;
          return (
            <label key={option.value} htmlFor={inputId} className="catalog-radio-row">
              <input
                id={inputId}
                type="radio"
                name={`${idPrefix}-collection`}
                className="catalog-check-input"
                checked={filters.collection === option.value}
                onChange={() => onCollectionChange(option.value)}
              />
              <span className="catalog-radio-dot" />
              <span className="catalog-check-label">{option.label}</span>
            </label>
          );
        })}
      </fieldset>
    </div>
  );
};

const Products = ({ theme, onToggleTheme }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [addedId, setAddedId] = useState(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [compareIds, setCompareIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('compareProducts') || '[]');
    } catch (_) {
      return [];
    }
  });
  const [showCompare, setShowCompare] = useState(true);

  const priceBounds = useMemo(() => {
    const prices = products.map((p) => Number(p.price || 0)).filter((n) => n >= 0);
    if (prices.length === 0) return [0, 1000];
    const maxRaw = Math.max(...prices);
    const maxRounded = maxRaw <= 1000 ? Math.ceil(maxRaw / 100) * 100 : Math.ceil(maxRaw / 1000) * 1000;
    return [0, Math.max(500, maxRounded)];
  }, [products]);

  const priceStep = priceBounds[1] > 5000 ? 500 : 100;

  const [filters, setFilters] = useState({
    categories: [],
    price: [0, 33000],
    inStock: false,
    rating: 'any',
    collection: 'all',
  });

  useEffect(() => {
    setFilters((prev) => {
      const clampedMin = Math.max(priceBounds[0], Math.min(prev.price[0], priceBounds[1]));
      const clampedMax = prev.price[1] >= priceBounds[1] || prev.price[1] === 33000
        ? priceBounds[1]
        : Math.max(clampedMin, prev.price[1]);
      if (clampedMin === prev.price[0] && clampedMax === prev.price[1]) return prev;
      return { ...prev, price: [clampedMin, clampedMax] };
    });
  }, [priceBounds]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const query = params.get('search') || '';
    const cat = params.get('category') || '';
    setSearchInput(query);
    setSearch(query);
    if (cat && cat !== 'all') {
      setFilters((prev) => ({
        ...prev,
        categories: [cat],
      }));
    }
  }, [location.search]);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { limit: 500 };
      if (search) params.search = search;
      if (sortBy && sortBy !== 'featured') params.sort = sortBy;
      const { data } = await axios.get('/api/products', { params });
      if (data && Array.isArray(data.products)) {
        setProducts(data.products.map((product) => ({ ...product, _id: product._id || product.id })));
      } else {
        setProducts([]);
      }
    } catch (_) {
      if (search) {
        const tokens = search.toLowerCase().split(/\s+/).filter(Boolean);
        const matched = INITIAL_PRODUCTS.filter((product) => {
          const searchable = `${product.name || ''} ${product.brand || ''} ${product.category || ''} ${product.subcategory || ''} ${(product.keywords || []).join(' ')} ${product.description || ''}`.toLowerCase();
          return tokens.every((token) => searchable.includes(token));
        });
        setProducts(matched);
      } else {
        setProducts(INITIAL_PRODUCTS);
      }
      setError('');
    } finally {
      setLoading(false);
    }
  }, [search, sortBy]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    localStorage.setItem('compareProducts', JSON.stringify(compareIds));
  }, [compareIds]);

  const categories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const next = products.filter((product) =>
      matchesProduct(product, filters, priceBounds, false)
    );
    if (sortBy === 'price_asc') next.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    if (sortBy === 'price_desc') next.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    if (sortBy === 'rating') next.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    if (sortBy === 'popular') next.sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0));
    return next;
  }, [products, filters, priceBounds, sortBy]);

  const activeFilters = useMemo(() => {
    const list = [];
    filters.categories.forEach((category) => {
      list.push({
        key: `cat-${category}`,
        label: category,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            categories: prev.categories.filter((c) => c !== category),
          })),
      });
    });
    if (filters.price[0] > priceBounds[0] || filters.price[1] < priceBounds[1]) {
      list.push({
        key: 'price',
        label: `${formatCurrency(filters.price[0])} to ${formatCurrency(filters.price[1])}`,
        onRemove: () => setFilters((prev) => ({ ...prev, price: priceBounds })),
      });
    }
    if (filters.inStock) {
      list.push({
        key: 'stock',
        label: 'In stock',
        onRemove: () => setFilters((prev) => ({ ...prev, inStock: false })),
      });
    }
    if (filters.rating !== 'any') {
      const opt = RATING_OPTIONS.find((r) => r.value === filters.rating);
      list.push({
        key: 'rating',
        label: opt ? opt.label : filters.rating,
        onRemove: () => setFilters((prev) => ({ ...prev, rating: 'any' })),
      });
    }
    if (filters.collection !== 'all') {
      const opt = COLLECTION_OPTIONS.find((c) => c.value === filters.collection);
      list.push({
        key: 'collection',
        label: opt ? opt.label : filters.collection,
        onRemove: () => setFilters((prev) => ({ ...prev, collection: 'all' })),
      });
    }
    return list;
  }, [filters, priceBounds]);

  const compareProducts = useMemo(
    () => products.filter((product) => compareIds.includes(product._id)),
    [products, compareIds]
  );

  const toggleCategory = (category) => {
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter((c) => c !== category)
        : [...prev.categories, category],
    }));
  };

  const clearAllFilters = () => {
    setFilters({
      categories: [],
      price: priceBounds,
      inStock: false,
      rating: 'any',
      collection: 'all',
    });
    if (search) {
      setSearch('');
      setSearchInput('');
      navigate('/products');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const clean = searchInput.trim();
    setSearch(clean);
    navigate(clean ? `/products?search=${encodeURIComponent(clean)}` : '/products');
  };

  const handleClearSearch = () => {
    setSearch('');
    setSearchInput('');
    navigate('/products');
  };

  const handleAddToCart = (product) => {
    addToCart(product);
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 1500);
  };

  const toggleCompare = (productId) => {
    setCompareIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId].slice(0, 3)
    );
  };

  const resultLabel = `${filteredProducts.length} ${filteredProducts.length === 1 ? 'product' : 'products'}`;

  const filterPanelProps = {
    categories,
    products,
    filters,
    priceBounds,
    priceStep,
    onToggleCategory: toggleCategory,
    onPriceChange: (price) => setFilters((prev) => ({ ...prev, price })),
    onInStockChange: (inStock) => setFilters((prev) => ({ ...prev, inStock })),
    onRatingChange: (rating) => setFilters((prev) => ({ ...prev, rating })),
    onCollectionChange: (collection) => setFilters((prev) => ({ ...prev, collection })),
  };

  return (
    <div className="page-wrapper">
      <NavigationBar theme={theme} onToggleTheme={onToggleTheme} />

      <section className="catalog-section" data-slot="category-page">
        <div className="catalog-container">
          {/* Editorial Header */}
          <header className="catalog-header catalog-enter">
            <span className="catalog-eyebrow">Shop</span>
            <h1 className="catalog-title">Everyday essentials</h1>
            <p className="catalog-subtitle">
              Groceries, apparel, gear and home staples curated for daily life. Free delivery over ₹999 and easy returns.
            </p>
            <div>
              <Link
                to="/sneaker-hero"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 4,
                  padding: '8px 14px',
                  borderRadius: 9999,
                  border: '1px solid var(--cat-border-strong)',
                  background: 'var(--cat-surface)',
                  color: 'var(--cat-fg)',
                  fontSize: 13,
                  fontWeight: 500,
                  textDecoration: 'none',
                  transition: 'background 0.15s ease, color 0.15s ease',
                }}
              >
                Featured drop: Kestrel Vapor Pace 3 →
              </Link>
            </div>
          </header>

          {/* Main Grid: Sticky Sidebar + Results */}
          <div className="catalog-layout">
            {/* Desktop Sticky Sidebar */}
            <aside
              className="catalog-sidebar catalog-enter"
              style={{ animationDelay: '100ms' }}
              aria-label="Filters"
            >
              <div className="catalog-sidebar-header">
                <span className="catalog-sidebar-title">Filters</span>
                <button
                  type="button"
                  className="catalog-clear-ghost"
                  onClick={clearAllFilters}
                  disabled={activeFilters.length === 0 && !search}
                >
                  Clear all
                </button>
              </div>
              <FilterPanel idPrefix="desktop" {...filterPanelProps} />
            </aside>

            {/* Results Column */}
            <div
              className="catalog-results catalog-enter"
              style={{ animationDelay: '160ms' }}
            >
              <div className="catalog-toolbar">
                <div className="catalog-toolbar-top">
                  <div className="catalog-toolbar-left">
                    <button
                      type="button"
                      className="catalog-mobile-filter-btn"
                      onClick={() => setMobileSheetOpen(true)}
                    >
                      <IconSliders />
                      <span>Filters</span>
                      {activeFilters.length > 0 && <span>({activeFilters.length})</span>}
                    </button>
                    <p className="catalog-result-count" aria-live="polite">
                      {loading ? 'Loading…' : resultLabel}
                    </p>
                  </div>

                  <form onSubmit={handleSearch} className="catalog-search-form">
                    <IconSearch />
                    <input
                      type="text"
                      placeholder="Search catalog..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className="catalog-search-input"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        aria-label="Clear search"
                        className="catalog-search-clear"
                        onClick={handleClearSearch}
                      >
                        <IconX size={13} />
                      </button>
                    )}
                  </form>
                </div>

                {/* Full-width minimalist Sort bar */}
                <div className="catalog-sort-wrap">
                  <select
                    aria-label="Sort products"
                    className="catalog-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <IconChevronDown />
                </div>

                {/* Active Filter Pills */}
                {(activeFilters.length > 0 || search) && (
                  <ul className="catalog-active-filters" aria-label="Active filters">
                    {search && (
                      <li className="catalog-filter-pill">
                        <span>“{search}”</span>
                        <button
                          type="button"
                          aria-label="Remove search filter"
                          onClick={handleClearSearch}
                        >
                          <IconX />
                        </button>
                      </li>
                    )}
                    {activeFilters.map((filter) => (
                      <li key={filter.key} className="catalog-filter-pill">
                        <span>{filter.label}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${filter.label}`}
                          onClick={filter.onRemove}
                        >
                          <IconX />
                        </button>
                      </li>
                    ))}
                    <li>
                      <button
                        type="button"
                        className="catalog-clear-ghost"
                        onClick={clearAllFilters}
                      >
                        Clear all
                      </button>
                    </li>
                  </ul>
                )}
              </div>

              {/* Loading */}
              {loading && (
                <div className="catalog-loading">
                  <div className="spinner" />
                  <span>Loading products…</span>
                </div>
              )}

              {/* Error */}
              {error && !loading && (
                <div className="catalog-empty">
                  <h3>Unable to load products</h3>
                  <p>{error}</p>
                  <button type="button" className="catalog-empty-btn" onClick={fetchProducts}>
                    Retry
                  </button>
                </div>
              )}

              {/* Empty */}
              {!loading && !error && filteredProducts.length === 0 && (
                <div className="catalog-empty">
                  <h3>Nothing matches those filters</h3>
                  <p>
                    Try a wider price range, clear your search, or pick fewer categories.
                  </p>
                  <button type="button" className="catalog-empty-btn" onClick={clearAllFilters}>
                    Clear filters
                  </button>
                </div>
              )}

              {/* Product Grid */}
              {!loading && !error && filteredProducts.length > 0 && (
                <div className="catalog-grid">
                  {filteredProducts.map((product, index) => {
                    const outOfStock = product.stock !== undefined && Number(product.stock) <= 0;
                    const wishlisted = isInWishlist(product._id);
                    const compared = compareIds.includes(product._id);
                    const added = addedId === product._id;

                    return (
                      <article
                        key={product._id}
                        className="catalog-card"
                        style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
                      >
                        <div
                          className="catalog-card-media"
                          onClick={() => navigate(`/products/${product._id}`)}
                        >
                          <img
                            src={product.image || FALLBACK}
                            alt={product.name}
                            className={`catalog-card-img${outOfStock ? ' is-out' : ''}`}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = FALLBACK;
                            }}
                          />
                          {(outOfStock || product.discount) && (
                            <span className="catalog-card-badge">
                              {outOfStock ? 'Sold out' : product.discount}
                            </span>
                          )}
                          <div
                            className={`catalog-card-quick-actions${wishlisted || compared ? ' has-active' : ''}`}
                          >
                            <button
                              type="button"
                              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                              title="Wishlist"
                              className={`catalog-icon-btn${wishlisted ? ' is-wishlisted' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleWishlist(product._id);
                              }}
                            >
                              <IconHeart filled={wishlisted} />
                            </button>
                            <button
                              type="button"
                              aria-label={compared ? 'Remove from compare' : 'Compare product'}
                              title="Compare"
                              className={`catalog-icon-btn${compared ? ' is-active' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleCompare(product._id);
                              }}
                            >
                              <IconCompare />
                            </button>
                          </div>
                        </div>

                        <div className="catalog-card-body">
                          <div className="catalog-card-top">
                            <h3 className="catalog-card-title">
                              <Link to={`/products/${product._id}`}>{product.name}</Link>
                            </h3>
                            <span className="catalog-card-price">
                              {formatCurrency(Number(product.price || 0))}
                            </span>
                          </div>
                          <div className="catalog-card-meta">
                            <span>{product.category}</span>
                            {product.brand && <span>{product.brand}</span>}
                          </div>
                          <div className="catalog-card-rating">
                            <span className="catalog-stars-inline">
                              {Array.from({ length: 5 }).map((_, idx) => (
                                <IconStar
                                  key={idx}
                                  filled={idx < Math.round(Number(product.rating || 0))}
                                  size={11}
                                />
                              ))}
                            </span>
                            <span>{Number(product.rating || 0).toFixed(1)}</span>
                            {product.sold !== undefined && (
                              <span>({Number(product.sold).toLocaleString('en-IN')})</span>
                            )}
                          </div>
                          <div className="catalog-card-actions">
                            <button
                              type="button"
                              disabled={outOfStock}
                              className={`catalog-btn-add${added ? ' is-added' : ''}`}
                              onClick={() => handleAddToCart(product)}
                            >
                              {outOfStock ? 'Out of stock' : added ? '✓ Added to cart' : 'Add to cart'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Compare Tray */}
              {compareProducts.length > 0 && (
                <section className="compare-tray">
                  <div className="compare-tray-header">
                    <div>
                      <h2>Compare products</h2>
                      <p>Up to 3 items can be compared side by side</p>
                    </div>
                    <div className="compare-tray-actions">
                      <button type="button" onClick={() => setShowCompare((value) => !value)}>
                        {showCompare ? 'Hide' : 'Show'}
                      </button>
                      <button type="button" onClick={() => setCompareIds([])}>
                        Clear
                      </button>
                    </div>
                  </div>
                  {showCompare && (
                    <div className="compare-grid">
                      {compareProducts.map((product) => (
                        <article key={product._id} className="compare-card">
                          <img
                            src={product.image || FALLBACK}
                            alt={product.name}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = FALLBACK;
                            }}
                          />
                          <h3>{product.name}</h3>
                          <p>{formatCurrency(Number(product.price || 0))}</p>
                          <span>★ {Number(product.rating || 0).toFixed(1)}</span>
                          <span>{product.category}</span>
                          <span>
                            {Number(product.stock || 0) > 0
                              ? `${product.stock} in stock`
                              : 'Out of stock'}
                          </span>
                          <button type="button" onClick={() => toggleCompare(product._id)}>
                            Remove
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Bottom Sheet Filter Drawer */}
      {mobileSheetOpen && (
        <div
          className="catalog-sheet-backdrop"
          onClick={() => setMobileSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
        >
          <div
            className="catalog-sheet-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="catalog-sheet-header">
              <div>
                <h3>Filters</h3>
                <p>Results update as you change them.</p>
              </div>
              <button
                type="button"
                aria-label="Close filters"
                className="catalog-clear-ghost"
                onClick={() => setMobileSheetOpen(false)}
              >
                <IconX size={18} />
              </button>
            </div>
            <div className="catalog-sheet-body">
              <FilterPanel idPrefix="mobile" {...filterPanelProps} />
            </div>
            <div className="catalog-sheet-footer">
              <button
                type="button"
                className="catalog-sheet-btn-secondary"
                onClick={clearAllFilters}
                disabled={activeFilters.length === 0 && !search}
              >
                Clear all
              </button>
              <button
                type="button"
                className="catalog-sheet-btn-primary"
                onClick={() => setMobileSheetOpen(false)}
              >
                {filteredProducts.length === 0
                  ? 'No matches'
                  : `Show ${filteredProducts.length} ${filteredProducts.length === 1 ? 'result' : 'results'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
