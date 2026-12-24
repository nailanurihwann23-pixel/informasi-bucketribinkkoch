/**
 * ForgotPasswordBox.jsx — Form Lupa Kata Sandi (verifikasi username/email + nomor HP terdaftar)
 * Sistem Informasi Buket Bunga — RIBINKKOCH
 */

import { useState } from 'react';
import { resetPassword } from '../../services/mockService.js';
import PasswordInput from '../ui/PasswordInput.jsx';

export default function ForgotPasswordBox({ role, initialIdentifier = '', onBack, onSuccess }) {
  const [form, setForm] = useState({
    identifier: initialIdentifier,
    phone: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.identifier.trim() || !form.phone.trim() || !form.newPassword || !form.confirmPassword) {
      setError('Semua kolom wajib diisi untuk verifikasi akun.');
      return;
    }
    if (form.newPassword.length < 6) {
      setError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword({
        identifier: form.identifier.trim(),
        phone: form.phone.trim(),
        newPassword: form.newPassword,
        role,
      });
      onSuccess?.(res.username || form.identifier.trim());
    } catch (err) {
      setError(err.message || 'Gagal mereset kata sandi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Form lupa kata sandi">
      <div
        style={{
          background: 'var(--color-bg)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-3) var(--space-4)',
          marginBottom: 'var(--space-4)',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--color-text-secondary)',
          lineHeight: 1.5,
        }}
      >
        🔑 Masukkan <strong>Username / Email</strong> dan <strong>Nomor WhatsApp / HP</strong> yang terdaftar untuk membuat kata sandi baru.
      </div>

      <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
        <label className="form-label" htmlFor="forgot-identifier">
          Username / Email Terdaftar <span className="required">*</span>
        </label>
        <input
          id="forgot-identifier"
          className="form-input"
          type="text"
          name="identifier"
          value={form.identifier}
          onChange={handleChange}
          placeholder={role === 'admin' ? 'Contoh: admin' : 'Contoh: user atau email@domain.com'}
          disabled={submitting}
        />
      </div>

      <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
        <label className="form-label" htmlFor="forgot-phone">
          Nomor WhatsApp / HP Terdaftar <span className="required">*</span>
        </label>
        <input
          id="forgot-phone"
          className="form-input"
          type="tel"
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder={role === 'admin' ? 'Contoh: 081299998888' : 'Contoh: 081200000001'}
          disabled={submitting}
        />
      </div>

      <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
        <label className="form-label" htmlFor="forgot-newPassword">
          Kata Sandi Baru <span className="required">*</span>
        </label>
        <PasswordInput
          id="forgot-newPassword"
          name="newPassword"
          value={form.newPassword}
          onChange={handleChange}
          placeholder="Minimal 6 karakter"
          autoComplete="new-password"
          disabled={submitting}
        />
      </div>

      <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
        <label className="form-label" htmlFor="forgot-confirmPassword">
          Ulangi Kata Sandi Baru <span className="required">*</span>
        </label>
        <PasswordInput
          id="forgot-confirmPassword"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={handleChange}
          placeholder="Ketik ulang kata sandi baru"
          autoComplete="new-password"
          disabled={submitting}
        />
      </div>

      {error && (
        <div
          className="form-error"
          role="alert"
          style={{
            marginBottom: 'var(--space-4)',
            padding: 'var(--space-2) var(--space-3)',
            background: '#fee2e2',
            borderRadius: 'var(--radius-sm)',
            color: '#dc2626',
            fontSize: 'var(--font-size-xs)',
          }}
        >
          ⚠️ {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack} disabled={submitting}>
          ← Kembali ke Halaman Masuk
        </button>
      </div>
    </form>
  );
}
