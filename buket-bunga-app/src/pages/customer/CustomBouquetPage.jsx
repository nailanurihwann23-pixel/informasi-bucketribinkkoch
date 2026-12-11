/**
 * CustomBouquetPage.jsx — Halaman Rangkai Buket Custom Sesuai Keinginan Pelanggan
 * Sistem Informasi Buket Bunga — RIBINKKOCH
 */

import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../app/routes.jsx';
import { formatRupiah } from '../../utils/currency.js';
import { useCart } from '../../context/useCart.js';

const BOUQUET_TYPES = [
  { id: 'bunga',    label: 'Buket Bunga Segar', icon: '🌹', basePrice: 120000, desc: 'Rangkaian bunga segar pilihan' },
  { id: 'snack',    label: 'Buket Snack',       icon: '🍿', basePrice: 85000,  desc: 'Aneka snack manis & gurih favorit' },
  { id: 'money',    label: 'Money Bouquet',     icon: '💵', basePrice: 100000, desc: 'Jasa rangkai uang (belum termasuk nominal)' },
  { id: 'skincare', label: 'Buket Skincare',    icon: '✨', basePrice: 135000, desc: 'Rangkaian kado skincare / kosmetik' },
  { id: 'mix',      label: 'Mix / Kombinasi',   icon: '💐', basePrice: 165000, desc: 'Gabungan bunga + snack / kado spesial' },
];

const FLOWER_OPTIONS = [
  'Mawar Merah',
  'Mawar Pink Pastel',
  'Tulip Pastel',
  'Bunga Matahari',
  'Baby Breath',
  'Peony',
  'Lily Putih',
  'Campur Sesuai Tema',
];

const SIZE_OPTIONS = [
  { id: 'S',  label: 'Mini (S)',         extraPrice: 0,      desc: 'Tinggi ±28 cm, manis & ringkas' },
  { id: 'M',  label: 'Medium (M)',       extraPrice: 45000,  desc: 'Tinggi ±40 cm, ukuran favorit' },
  { id: 'L',  label: 'Large (L)',        extraPrice: 95000,  desc: 'Tinggi ±52 cm, tampil mewah' },
  { id: 'XL', label: 'Extra Large (XL)', extraPrice: 160000, desc: 'Tinggi ±65 cm, super spesial' },
];

const WRAP_COLORS = [
  { id: 'pink-pastel',  label: 'Pink Pastel',   hex: '#FBCFE8', border: '#F472B6' },
  { id: 'putih-cream',  label: 'Putih Cream',   hex: '#FEF3C7', border: '#F59E0B' },
  { id: 'hitam-elegan', label: 'Hitam Elegan',  hex: '#27272A', border: '#18181B' },
  { id: 'lilac',        label: 'Lilac Ungu',    hex: '#DDD6FE', border: '#8B5CF6' },
  { id: 'sky-blue',     label: 'Sky Blue',      hex: '#BAE6FD', border: '#38BDF8' },
  { id: 'sage-green',   label: 'Sage Green',    hex: '#BBF7D0', border: '#34D399' },
  { id: 'kraft',        label: 'Kraft Natural', hex: '#D6B48C', border: '#A16207' },
];

const RIBBON_COLORS = [
  { id: 'satin-pink', label: 'Satin Pink',    hex: '#E84A7F' },
  { id: 'gold',       label: 'Gold Mewah',    hex: '#EAB308' },
  { id: 'putih',      label: 'Putih Mutiara', hex: '#F1F5F9' },
  { id: 'hitam',      label: 'Hitam Satin',   hex: '#18181B' },
  { id: 'maroon',     label: 'Maroon',        hex: '#881337' },
];

const ADDON_OPTIONS = [
  { id: 'card',    label: 'Kartu Ucapan Eksklusif', price: 0,     icon: '💌' },
  { id: 'led',     label: 'Lampu LED Fairy Light',  price: 15000, icon: '✨' },
  { id: 'topper',  label: 'Topper Ucapan Akrilik',  price: 20000, icon: '🏷️' },
  { id: 'choco',   label: 'Cokelat Tambahan',       price: 25000, icon: '🍫' },
  { id: 'doll',    label: 'Boneka Mini / Wisuda',   price: 30000, icon: '🧸' },
];

export default function CustomBouquetPage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [bouquetTypeId, setBouquetTypeId] = useState('bunga');
  const [selectedFlowers, setSelectedFlowers] = useState(['Mawar Pink Pastel', 'Baby Breath']);
  const [sizeId, setSizeId] = useState('M');
  const [wrapId, setWrapId] = useState('pink-pastel');
  const [ribbonId, setRibbonId] = useState('satin-pink');
  const [selectedAddonIds, setSelectedAddonIds] = useState(['card']);
  const [customRequest, setCustomRequest] = useState('');
  const [greetingCard, setGreetingCard] = useState('');
  const [quantity, setQuantity] = useState(1);

  const selectedType = BOUQUET_TYPES.find((t) => t.id === bouquetTypeId) || BOUQUET_TYPES[0];
  const selectedSize = SIZE_OPTIONS.find((s) => s.id === sizeId) || SIZE_OPTIONS[1];
  const selectedWrap = WRAP_COLORS.find((w) => w.id === wrapId) || WRAP_COLORS[0];
  const selectedRibbon = RIBBON_COLORS.find((r) => r.id === ribbonId) || RIBBON_COLORS[0];
  const selectedAddons = ADDON_OPTIONS.filter((a) => selectedAddonIds.includes(a.id));

  const showFlowerPicker = bouquetTypeId === 'bunga' || bouquetTypeId === 'mix';

  const addonsTotal = useMemo(
    () => selectedAddons.reduce((sum, a) => sum + a.price, 0),
    [selectedAddons]
  );

  const unitPrice = selectedType.basePrice + selectedSize.extraPrice + addonsTotal;
  const totalPrice = unitPrice * quantity;

  function toggleFlower(flower) {
    setSelectedFlowers((prev) => {
      if (prev.includes(flower)) {
        return prev.length > 1 ? prev.filter((f) => f !== flower) : prev;
      }
      return [...prev, flower];
    });
  }

  function toggleAddon(id) {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function buildCustomProduct() {
    const addonLabels = selectedAddons.map((a) => a.label);
    const flowerText = showFlowerPicker && selectedFlowers.length > 0
      ? selectedFlowers.join(', ')
      : null;

    const summaryParts = [
      `Ukuran: ${selectedSize.label}`,
      flowerText ? `Bunga: ${flowerText}` : null,
      `Kertas: ${selectedWrap.label}`,
      `Pita: ${selectedRibbon.label}`,
      addonLabels.length > 0 ? `Tambahan: ${addonLabels.join(', ')}` : null,
      customRequest.trim() ? `Request: ${customRequest.trim()}` : null,
      greetingCard.trim() ? `Kartu Ucapan: "${greetingCard.trim()}"` : null,
    ].filter(Boolean);

    return {
      id: `custom-${Date.now()}`,
      name: `Custom ${selectedType.label} (${selectedSize.id})`,
      category: 'Custom',
      price: unitPrice,
      stock: 99,
      image: null,
      isCustom: true,
      description: summaryParts.join(' • '),
      customDetails: {
        type: selectedType.label,
        icon: selectedType.icon,
        size: selectedSize.label,
        flowers: flowerText,
        wrapColor: selectedWrap.label,
        ribbonColor: selectedRibbon.label,
        addons: addonLabels,
        customRequest: customRequest.trim(),
        greetingCard: greetingCard.trim(),
      },
    };
  }

  function handleAddToCart() {
    const customProduct = buildCustomProduct();
    addToCart(customProduct, quantity);
  }

  function handleOrderNow() {
    const customProduct = buildCustomProduct();
    addToCart(customProduct, quantity);
    navigate(ROUTES.ORDER_FORM);
  }

  return (
    <div className="container page-section" style={{ maxWidth: '1120px' }}>
      {/* Header Halaman */}
      <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto var(--space-8)' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: '4px 14px',
            borderRadius: 'var(--radius-full)',
            background: 'var(--color-pink-soft)',
            color: 'var(--color-pink-primary)',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 'var(--font-weight-semibold)',
            marginBottom: 'var(--space-3)',
          }}
        >
          ✨ Desain Sesuai Keinginan Anda
        </span>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', marginBottom: 'var(--space-2)' }}>
          Custom Buket RIBINKKOCH
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
          Pilih sendiri jenis isian, ukuran, warna pembungkus, pita, hingga tambahan aksesoris sesuai selera dan anggaran Anda.
        </p>
      </div>

      <div className="custom-bouquet-grid">
        {/* Kolom Kiri: Pilihan Kustomisasi */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* 1. Jenis Buket */}
          <section className="card card-body">
            <h2 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-1)' }}>
              1. Pilih Jenis Buket
            </h2>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
              Tentukan konsep utama rangkaian buket Anda
            </p>
            <div className="custom-option-grid">
              {BOUQUET_TYPES.map((type) => {
                const active = bouquetTypeId === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    className={`custom-option-card ${active ? 'active' : ''}`}
                    onClick={() => setBouquetTypeId(type.id)}
                  >
                    <span style={{ fontSize: '1.5rem' }}>{type.icon}</span>
                    <strong style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-primary)' }}>
                      {type.label}
                    </strong>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                      {type.desc}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-pink-primary)', marginTop: 'auto' }}>
                      Mulai {formatRupiah(type.basePrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 1b. Pilihan Bunga (untuk Bunga Segar & Mix) */}
          {showFlowerPicker && (
            <section className="card card-body">
              <h2 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-1)' }}>
                Pilih Jenis Bunga
              </h2>
              <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-3)' }}>
                Bisa pilih lebih dari satu jenis bunga ({selectedFlowers.length} dipilih)
              </p>
              <div className="category-pills">
                {FLOWER_OPTIONS.map((flower) => {
                  const active = selectedFlowers.includes(flower);
                  return (
                    <button
                      key={flower}
                      type="button"
                      className={`category-pill ${active ? 'active' : ''}`}
                      onClick={() => toggleFlower(flower)}
                    >
                      {active ? '✓ ' : ''}{flower}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2. Ukuran Buket */}
          <section className="card card-body">
            <h2 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-1)' }}>
              2. Pilih Ukuran Buket
            </h2>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
              Sesuaikan ukuran buket dengan momen spesial Anda
            </p>
            <div className="custom-option-grid">
              {SIZE_OPTIONS.map((sz) => {
                const active = sizeId === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    className={`custom-option-card ${active ? 'active' : ''}`}
                    onClick={() => setSizeId(sz.id)}
                  >
                    <strong style={{ fontSize: 'var(--font-size-sm)' }}>{sz.label}</strong>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>{sz.desc}</span>
                    <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-pink-primary)', marginTop: 'auto' }}>
                      {sz.extraPrice === 0 ? 'Termasuk' : `+ ${formatRupiah(sz.extraPrice)}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Warna Kertas Pembungkus & Pita */}
          <section className="card card-body">
            <h2 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-3)' }}>
              3. Warna Pembungkus (Wrapping) &amp; Pita
            </h2>

            <div style={{ marginBottom: 'var(--space-5)' }}>
              <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                Warna Kertas Cellophane: <span style={{ color: 'var(--color-pink-primary)' }}>{selectedWrap.label}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {WRAP_COLORS.map((w) => {
                  const active = wrapId === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWrapId(w.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-full)',
                        border: active ? '2px solid var(--color-pink-primary)' : '1px solid var(--color-border)',
                        background: active ? 'var(--color-pink-soft)' : 'var(--color-white)',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      <span
                        style={{
                          width: '16px',
                          height: '16px',
                          borderRadius: '50%',
                          background: w.hex,
                          border: `1px solid ${w.border}`,
                          flexShrink: 0,
                        }}
                      />
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                Warna Pita Satin: <span style={{ color: 'var(--color-pink-primary)' }}>{selectedRibbon.label}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {RIBBON_COLORS.map((r) => {
                  const active = ribbonId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRibbonId(r.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-full)',
                        border: active ? '2px solid var(--color-pink-primary)' : '1px solid var(--color-border)',
                        background: active ? 'var(--color-pink-soft)' : 'var(--color-white)',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      <span
                        style={{
                          width: '14px',
                          height: '14px',
                          borderRadius: '50%',
                          background: r.hex,
                          border: '1px solid var(--color-border)',
                          flexShrink: 0,
                        }}
                      />
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. Tambahan & Permintaan Khusus */}
          <section className="card card-body">
            <h2 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-1)' }}>
              4. Tambahan Aksesoris &amp; Catatan Request
            </h2>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
              Opsional — lengkapi buket dengan aksesoris dan tulis detail khusus yang Anda inginkan
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 'var(--space-2)', marginBottom: 'var(--space-5)' }}>
              {ADDON_OPTIONS.map((addon) => {
                const checked = selectedAddonIds.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--space-2)',
                      padding: 'var(--space-3)',
                      borderRadius: 'var(--radius-md)',
                      border: checked ? '1.5px solid var(--color-pink-primary)' : '1px solid var(--color-border)',
                      background: checked ? 'var(--color-pink-soft)' : 'var(--color-bg)',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-xs)',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        style={{ accentColor: 'var(--color-pink-primary)' }}
                      />
                      <span>{addon.icon} {addon.label}</span>
                    </span>
                    <strong style={{ color: addon.price === 0 ? 'var(--color-success)' : 'var(--color-pink-primary)', whiteSpace: 'nowrap' }}>
                      {addon.price === 0 ? 'Gratis' : `+${formatRupiah(addon.price)}`}
                    </strong>
                  </label>
                );
              })}
            </div>

            <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
              <label className="form-label" htmlFor="custom-request-field">
                Detail Isian / Permintaan Khusus
              </label>
              <textarea
                id="custom-request-field"
                rows={3}
                className="form-input"
                placeholder={
                  bouquetTypeId === 'money'
                    ? 'Contoh: Pakai pecahan Rp 50.000 x 10 lembar model kipas, warna dominan hitam-gold...'
                    : bouquetTypeId === 'snack'
                    ? 'Contoh: Isi Pocky stroberi, Silverqueen, Beng-beng, warna wrapping pink muda...'
                    : 'Contoh: Dominasi bunga pink lembut, banyak baby breath, bentuk bulat rapi...'
                }
                value={customRequest}
                onChange={(e) => setCustomRequest(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="custom-greeting-field">
                Teks Kartu Ucapan (Gratis)
              </label>
              <input
                id="custom-greeting-field"
                type="text"
                className="form-input"
                placeholder="Contoh: Happy Graduation, Naila! Semoga sukses selalu 🌸"
                value={greetingCard}
                onChange={(e) => setGreetingCard(e.target.value)}
              />
            </div>
          </section>
        </div>

        {/* Kolom Kanan: Live Preview & Ringkasan */}
        <aside
          className="card card-body custom-preview-card"
          style={{
            border: '1.5px solid var(--color-pink-soft)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-4)', paddingBottom: 'var(--space-2)', borderBottom: '1px solid var(--color-border)' }}>
            Preview Buket Custom Anda
          </h2>

          {/* Visual Preview Card */}
          <div
            style={{
              background: `linear-gradient(145deg, ${selectedWrap.hex} 0%, #FFFFFF 100%)`,
              border: `2px solid ${selectedWrap.border}`,
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-6)',
              textAlign: 'center',
              marginBottom: 'var(--space-5)',
              position: 'relative',
            }}
          >
            <div style={{ fontSize: '4rem', lineHeight: 1.1, marginBottom: 'var(--space-2)' }} aria-hidden="true">
              {selectedType.icon}
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: 'var(--radius-full)',
                background: 'rgba(255, 255, 255, 0.92)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 600,
                color: 'var(--color-text-primary)',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: selectedRibbon.hex,
                  border: '1px solid var(--color-border)',
                }}
              />
              Pita {selectedRibbon.label} • {selectedSize.label}
            </div>
          </div>

          {/* Rincian Pilihan */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', fontSize: 'var(--font-size-xs)', marginBottom: 'var(--space-5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Jenis Buket:</span>
              <strong style={{ textAlign: 'right' }}>{selectedType.label}</strong>
            </div>
            {showFlowerPicker && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Bunga:</span>
                <strong style={{ textAlign: 'right' }}>{selectedFlowers.join(', ')}</strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Ukuran:</span>
              <strong>{selectedSize.label}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Pembungkus:</span>
              <strong>{selectedWrap.label}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Pita:</span>
              <strong>{selectedRibbon.label}</strong>
            </div>
            {selectedAddons.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Tambahan:</span>
                <strong style={{ textAlign: 'right' }}>{selectedAddons.map((a) => a.label).join(', ')}</strong>
              </div>
            )}
          </div>

          {/* Kuantitas */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', paddingTop: 'var(--space-3)', borderTop: '1px dashed var(--color-border)' }}>
            <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>Jumlah Buket:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ width: '32px', height: '32px', padding: 0, minHeight: '32px' }}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Kurangi jumlah"
              >
                -
              </button>
              <span style={{ minWidth: '28px', textAlign: 'center', fontWeight: 700 }}>{quantity}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ width: '32px', height: '32px', padding: 0, minHeight: '32px' }}
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tambah jumlah"
              >
                +
              </button>
            </div>
          </div>

          {/* Harga */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
            <div>
              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                Harga Satuan: {formatRupiah(unitPrice)}
              </div>
              <strong style={{ fontSize: 'var(--font-size-base)' }}>Estimasi Total:</strong>
            </div>
            <strong style={{ fontSize: 'var(--font-size-2xl)', color: 'var(--color-pink-primary)' }}>
              {formatRupiah(totalPrice)}
            </strong>
          </div>

          {/* Tombol Aksi */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <button
              type="button"
              id="btn-custom-order-now"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={handleOrderNow}
            >
              🌸 Pesan Buket Custom Ini
            </button>
            <button
              type="button"
              id="btn-custom-add-cart"
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={handleAddToCart}
            >
              🛒 Tambah ke Keranjang
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
