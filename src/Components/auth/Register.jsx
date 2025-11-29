import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Register = ({ onSuccess, onSwitchToLogin }) => {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('farmer');
  const [error, setError] = useState('');

  const isValidGmail = (value) => {
    if (!value) return false;
    if (/\s/.test(value)) return false;
    const gmailRegex = /^[A-Za-z0-9._+-]+@gmail\.com$/;
    return gmailRegex.test(value);
  };

  const isStrongPassword = (value) => {
    if (!value) return false;
    if (/\s/.test(value)) return false;
    if (value.length < 8) return false;
    if (!/[A-Z]/.test(value)) return false;
    if (!/[a-z]/.test(value)) return false;
    if (!/[0-9]/.test(value)) return false;
    if (!/[!@#$%&*?+\-]/.test(value)) return false;
    if (!/^[\x20-\x7E]+$/.test(value)) return false;
    return true;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!isValidGmail(email)) {
      setError('Please enter a valid Gmail address (example@gmail.com).');
      return;
    }

    if (!isStrongPassword(password)) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and symbol (! @ # $ % & * ? + -).'
      );
      return;
    }

    try {
      register(name, email, password, role);
      onSuccess?.();
    } catch (err) {
      setError(err.message || 'Registration failed');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{
        padding: '32px',
        maxWidth: '400px',
        width: '100%',
        background: 'rgba(255, 255, 255, 0.05)',
        borderRadius: '16px',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
        backdropFilter: 'blur(10px)'
      }}>
        <h2 style={{ textAlign: 'center', marginBottom: '24px' }}>Create account</h2>
        {error && <div style={{ color: 'tomato', marginBottom: 12, textAlign: 'center' }}>{error}</div>}
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="farmer">Farmer</option>
            <option value="buyer">Buyer</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit">Register</button>
        </form>
        <div style={{ marginTop: 8, textAlign: 'center' }}>
          Already have an account? <a style={{ color: '#61dafb', cursor: 'pointer' }} onClick={onSwitchToLogin}>Login</a>
        </div>
      </div>
    </div>
  );
};

export default Register;


