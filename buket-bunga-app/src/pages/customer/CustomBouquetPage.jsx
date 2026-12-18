/**
 * CustomBouquetPage.jsx — Halaman Rangkai Buket Custom (Konsultasi Admin + Upload Foto Contoh)
 * Sistem Informasi Buket Bunga — RIBINKKOCH
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../app/routes.jsx';
import { useCart } from '../../context/useCart.js';

const BOUQUET_TYPES = [
  { id: 'bunga',    label: 'Buket Bunga Segar', icon: '🌹', desc: 'Rangkaian bunga segar pilihan' },
  { id: 'snack',    label: 'Buket Snack',       icon: '🍿', desc: 'Aneka snack manis & gurih favorit' },
  { id: 'money',    label: 'Money Bouquet',     icon: '💵', desc: 'Rangkaian uang estetik sesuai request' },
  { id: 'skincare', label: 'Buket Skincare',    icon: '✨', desc: 'Rangkaian kado skincare / kosmetik' },
  { id: 'mix',      label: 'Mix / Kombinasi',   icon: '💐', desc: 'Gabungan bunga + snack / uang / kado' },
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
  { id: 'S',  label: 'Mini (S)',         desc: 'Tinggi ±28 cm, manis & ringkas' },
  { id: 'M',  label: 'Medium (M)',       desc: 'Tinggi ±40 cm, ukuran favorit' },
  { id: 'L',  label: 'Large (L)',        desc: 'Tinggi ±52 cm, tampil mewah' },
  { id: 'XL', label: 'Extra Large (XL)', desc: 'Tinggi ±65 cm, super spesial' },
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
  { id: 'card',   label: 'Kartu Ucapan Eksklusif', icon: '💌' },
  { id: 'led',    label: 'Lampu LED Fairy Light',  icon: '✨' },
  { id: 'topper', label: 'Topper Ucapan Akrilik',  icon: '🏷️' },
  { id: 'choco',  label: 'Cokelat Tambahan',       icon: '🍫' },
  { id: 'doll',   label: 'Boneka Mini / Wisuda',   icon: '🧸' },
];

/** Kompres dan ubah file gambar contoh menjadi Base64 agar ringan disimpan */
function processReferenceImage(file, maxWidth = 700, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function CustomBouquetPage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [bouquetTypeId, setBouquetTypeId] = useState('bunga');
  const [selectedFlowers, setSelectedFlowers] = useState(['Mawar Pink Pastel', 'Baby Breath']);
  const [sizeId, setSizeId] = useState('M');
  const [wrapId, setWrapId] = useState('pink-pastel');
  const [ribbonId, setRibbonId] = useState('satin-pink');
  const [selectedAddonIds, setSelectedAddonIds] = useState(['card']);
  const [budgetEstimate, setBudgetEstimate] = useState('');
  const [customRequest, setCustomRequest] = useState('');
  const [greetingCard, setGreetingCard] = useState('');
  const [referenceImage, setReferenceImage] = useState(null);
  const [imageError, setImageError] = useState('');
  const [quantity, setQuantity] = useState(1);

  const selectedType = BOUQUET_TYPES.find((t) => t.id === bouquetTypeId) || BOUQUET_TYPES[0];
  const selectedSize = SIZE_OPTIONS.find((s) => s.id === sizeId) || SIZE_OPTIONS[1];
  const selectedWrap = WRAP_COLORS.find((w) => w.id === wrapId) || WRAP_COLORS[0];
  const selectedRibbon = RIBBON_COLORS.find((r) => r.id === ribbonId) || RIBBON_COLORS[0];
  const selectedAddons = ADDON_OPTIONS.filter((a) => selectedAddonIds.includes(a.id));

  const showFlowerPicker = bouquetTypeId === 'bunga' || bouquetTypeId === 'mix';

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

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError('Format file harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }
    try {
      const base64 = await processReferenceImage(file);
      setReferenceImage(base64);
      setImageError('');
    } catch {
      setImageError('Gagal memproses foto contoh. Coba pilih foto lain.');
    }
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
      budgetEstimate.trim() ? `Budget: ${budgetEstimate.trim()}` : null,
      customRequest.trim() ? `Request: ${customRequest.trim()}` : null,
      greetingCard.trim() ? `Kartu Ucapan: "${greetingCard.trim()}"` : null,
      referenceImage ? 'Disertai foto contoh referensi' : null,
    ].filter(Boolean);

    return {
      id: `custom-${Date.now()}`,
      name: `Custom ${selectedType.label} (${selectedSize.id})`,
      category: 'Custom',
      price: 0,
      stock: 99,
      image: referenceImage || null,
      referenceImage: referenceImage || null,
      isCustom: true,
      needsConsultation: true,
      description: summaryParts.join(' • '),
      customDetails: {
        type: selectedType.label,
        icon: selectedType.icon,
        size: selectedSize.label,
        flowers: flowerText,
        wrapColor: selectedWrap.label,
        ribbonColor: selectedRibbon.label,
        addons: addonLabels,
        budget: budgetEstimate.trim(),
        customRequest: customRequest.trim(),
        greetingCard: greetingCard.trim(),
      },
    };
  }

  function handleAddToCart() {
    const customProduct = buildCustomProduct();
    addToCart(customProduct, quantity);
  }

  function handleConsultOrderNow() {
    const customProduct = buildCustomProduct();
    addToCart(customProduct, quantity);
    navigate(ROUTES.ORDER_FORM);
  }

  return (
    <div className="container page-section" style={{ maxWidth: '1120px' }}>
      {/* Header Halaman */}
      <div style={{ textAlign: 'center', maxWidth: '700px', margin: '0 auto var(--space-8)' }}>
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
          ✨ Desain &amp; Konsultasi Bersama Admin
        </span>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', marginBottom: 'var(--space-2)' }}>
          Custom Buket RIBINKKOCH
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
          Tentukan konsep buket yang Anda inginkan dan unggah foto contohnya (jika ada). Harga akhir akan dikonfirmasi Admin setelah konsultasi sesuai detail &amp; ketersediaan bahan.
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
              Tentukan konsep utama rangkaian buket yang ingin Anda pesan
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

          {/* 4. Upload Foto Contoh Buket (Opsional) */}
          <section className="card card-body">
            <h2 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-1)' }}>
              4. Kirim Foto Contoh / Referensi Buket (Opsional)
            </h2>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
              Punya gambar contoh bunga atau model buket yang diinginkan? Unggah di sini agar Admin bisa melihat referensinya langsung.
            </p>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-4)',
                flexWrap: 'wrap',
                padding: 'var(--space-4)',
                border: '1.5px dashed var(--color-border)',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg)',
              }}
            >
              <div
                style={{
                  width: '88px',
                  height: '88px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-pink-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  border: '1px solid var(--color-border)',
                  flexShrink: 0,
                }}
              >
                {referenceImage ? (
                  <img
                    src={referenceImage}
                    alt="Foto contoh buket"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: '2rem' }} aria-hidden="true">📷</span>
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                  <input
                    type="file"
                    id="custom-ref-photo"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    style={{ fontSize: 'var(--font-size-xs)', maxWidth: '100%' }}
                  />
                  {referenceImage && (
                    <button
                      type="button"
                      onClick={() => setReferenceImage(null)}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '11px', padding: '4px 10px', minHeight: '30px' }}
                    >
                      🗑️ Hapus Foto
                    </button>
                  )}
                </div>
                <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
                  Format JPG, PNG, atau WebP. Foto akan otomatis dikirim ke Admin bersama pengajuan Anda.
                </p>
                {imageError && <span className="form-error">⚠️ {imageError}</span>}
              </div>
            </div>
          </section>

          {/* 5. Tambahan, Budget & Permintaan Khusus */}
          <section className="card card-body">
            <h2 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-1)' }}>
              5. Tambahan Aksesoris, Budget &amp; Catatan Request
            </h2>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
              Opsional — lengkapi detail agar Admin bisa menyiapkan estimasi terbaik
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
                      gap: '8px',
                      padding: 'var(--space-3)',
                      borderRadius: 'var(--radius-md)',
                      border: checked ? '1.5px solid var(--color-pink-primary)' : '1px solid var(--color-border)',
                      background: checked ? 'var(--color-pink-soft)' : 'var(--color-bg)',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-xs)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addon.id)}
                      style={{ accentColor: 'var(--color-pink-primary)' }}
                    />
                    <span>{addon.icon} {addon.label}</span>
                  </label>
                );
              })}
            </div>

            <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
              <label className="form-label" htmlFor="custom-budget-field">
                Perkiraan Budget / Anggaran (Opsional)
              </label>
              <input
                id="custom-budget-field"
                type="text"
                className="form-input"
                placeholder="Contoh: Rp 150.000 - Rp 200.000 atau Fleksibel tanya Admin"
                value={budgetEstimate}
                onChange={(e) => setBudgetEstimate(e.target.value)}
              />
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
                    : 'Contoh: Dominasi bunga pink lembut, banyak baby breath, bentuk bulat rapi seperti foto contoh...'
                }
                value={customRequest}
                onChange={(e) => setCustomRequest(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="custom-greeting-field">
                Teks Kartu Ucapan (Opsional)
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

        {/* Kolom Kanan: Live Preview & Konsultasi Admin */}
        <aside
          className="card card-body custom-preview-card"
          style={{
            border: '1.5px solid var(--color-pink-soft)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-4)', paddingBottom: 'var(--space-2)', borderBottom: '1px solid var(--color-border)' }}>
            Ringkasan Pengajuan Custom
          </h2>

          {/* Visual Preview / Foto Contoh */}
          <div
            style={{
              background: `linear-gradient(145deg, ${selectedWrap.hex} 0%, #FFFFFF 100%)`,
              border: `2px solid ${selectedWrap.border}`,
              borderRadius: 'var(--radius-lg)',
              padding: referenceImage ? 0 : 'var(--space-6)',
              textAlign: 'center',
              marginBottom: 'var(--space-5)',
              position: 'relative',
              overflow: 'hidden',
              minHeight: referenceImage ? '190px' : 'auto',
            }}
          >
            {referenceImage ? (
              <>
                <img
                  src={referenceImage}
                  alt="Contoh referensi buket"
                  style={{ width: '100%', maxHeight: '240px', objectFit: 'cover' }}
                />
                <span
                  style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    background: 'rgba(255, 255, 255, 0.92)',
                    fontSize: '11px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  📷 Foto Contoh Terlampir
                </span>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>

          {/* Rincian Pilihan */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', fontSize: 'var(--font-size-xs)', marginBottom: 'var(--space-4)' }}>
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
            {budgetEstimate.trim() && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Budget:</span>
                <strong style={{ textAlign: 'right' }}>{budgetEstimate.trim()}</strong>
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

          {/* Info Harga Konsultasi Admin */}
          <div
            style={{
              background: 'var(--color-yellow-soft)',
              border: '1px solid var(--color-yellow-primary)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-3) var(--space-4)',
              marginBottom: 'var(--space-5)',
              fontSize: 'var(--font-size-xs)',
              color: 'var(--color-warning)',
              lineHeight: 'var(--line-height-relaxed)',
            }}
          >
            💬 <strong>Harga Ditentukan Setelah Konsultasi Admin</strong>
            <div style={{ marginTop: '2px', color: 'var(--color-text-secondary)' }}>
              Ajukan desain Anda terlebih dahulu, lalu Admin akan menghubungi Anda &amp; menginput rincian harga kesepakatan pada status pesanan Anda.
            </div>
          </div>

          {/* Tombol Aksi */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <button
              type="button"
              id="btn-custom-order-now"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={handleConsultOrderNow}
            >
              📩 Ajukan Custom &amp; Konsul Admin
            </button>
            <button
              type="button"
              id="btn-custom-add-cart"
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={handleAddToCart}
            >
              🛒 Simpan ke Keranjang
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
