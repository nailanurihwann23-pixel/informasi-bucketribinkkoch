/**
 * CatalogPage.jsx — Halaman Katalog Buket Bunga
 * Sistem Informasi Buket Bunga
 */

import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/routes.jsx';
import { useProducts } from '../../context/ProductsContext.jsx';
import ProductCard from '../../components/customer/ProductCard.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';

export default function CatalogPage() {
  const { products, categories, loading, error } = useProducts();
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);

  // Filter produk berdasarkan kategori, query pencarian, dan opsi stok
  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      // Filter kategori
      if (selectedCategory !== 'Semua' && item.category !== selectedCategory) {
        return false;
      }
      // Filter hanya stok tersedia
      if (inStockOnly && item.stock <= 0) {
        return false;
      }
      // Filter query pencarian nama / deskripsi
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = item.name.toLowerCase().includes(query);
        const matchDesc = item.description?.toLowerCase().includes(query);
        const matchCat = item.category?.toLowerCase().includes(query);
        if (!matchName && !matchDesc && !matchCat) return false;
      }
      return true;
    });
  }, [products, selectedCategory, searchQuery, inStockOnly]);

  function handleResetFilters() {
    setSelectedCategory('Semua');
    setSearchQuery('');
    setInStockOnly(false);
  }

  return (
    <div className="container page-section">
      {/* ── Page Header ────────────────────────────────────── */}
      <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto var(--space-6)' }}>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', marginBottom: 'var(--space-2)' }}>
          Katalog Buket Bunga
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-base)' }}>
          Temukan rangkaian buket terbaik untuk merayakan berbagai momen berharga Anda.
        </p>
      </div>

      {/* ── Banner Custom Buket ────────────────────────────── */}
      <div
        className="card card-body"
        style={{
          marginBottom: 'var(--space-6)',
          background: 'linear-gradient(135deg, var(--color-pink-soft) 0%, var(--color-yellow-soft) 100%)',
          border: '1px solid var(--color-pink-soft)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 'var(--space-4)',
        }}
      >
        <div>
          <strong style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-pink-dark)' }}>
            ✨ Ingin Rangkaian Buket Sesuai Keinginan Sendiri?
          </strong>
          <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
            Pilih sendiri jenis bunga/snack/uang, ukuran, warna pembungkus, pita, hingga aksesoris tambahan.
          </p>
        </div>
        <Link to={ROUTES.CUSTOM_BOUQUET} className="btn btn-primary btn-sm">
          🎨 Desain Custom Buket →
        </Link>
      </div>

      {/* ── Filter Bar & Pencarian ─────────────────────────── */}
      <div className="filter-bar">
        {/* Kategori Pills */}
        <div className="category-pills" role="radiogroup" aria-label="Filter kategori bunga">
          <button
            type="button"
            className={`category-pill ${selectedCategory === 'Semua' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('Semua')}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search input & In-stock Checkbox */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap', flex: '1 1 240px', justifyContent: 'flex-end' }}>
          <div style={{ position: 'relative', flex: '1 1 180px', minWidth: 0 }}>
            <input
              type="search"
              className="form-input"
              placeholder="Cari buket..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari produk buket bunga"
              style={{ paddingRight: searchQuery ? '32px' : 'var(--space-3)', height: '38px' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-text-secondary)',
                  fontSize: '14px',
                }}
                aria-label="Hapus kata kunci pencarian"
              >
                ✕
              </button>
            )}
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              fontSize: 'var(--font-size-xs)',
              cursor: 'pointer',
              color: 'var(--color-text-secondary)',
              userSelect: 'none',
            }}
          >
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />
            Hanya yang tersedia
          </label>
        </div>
      </div>

      {/* ── Ringkasan Hasil ─────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
        <span>
          Menampilkan <strong>{filteredProducts.length}</strong> produk
          {selectedCategory !== 'Semua' && ` dalam kategori "${selectedCategory}"`}
          {searchQuery && ` untuk "${searchQuery}"`}
        </span>
        {(selectedCategory !== 'Semua' || searchQuery || inStockOnly) && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleResetFilters}
            style={{ fontSize: 'var(--font-size-xs)', padding: '2px 8px', height: 'auto', minHeight: 'unset' }}
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* ── Konten Grid Produk ─────────────────────────────── */}
      {loading ? (
        <LoadingSpinner label="Memuat produk katalog..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon="🌸"
          title="Buket tidak ditemukan"
          description="Tidak ada buket yang cocok dengan kriteria pencarian atau filter yang Anda pilih."
          action={
            <button className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
              Reset Pencarian &amp; Filter
            </button>
          }
        />
      ) : (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
