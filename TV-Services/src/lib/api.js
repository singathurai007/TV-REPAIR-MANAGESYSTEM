export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export const GOOGLE_CLIENT_ID =
  '1070445715577-3lihpl5gji1eaemsmk0j9qcee0lglk1f.apps.googleusercontent.com';

export function getAuthToken() {
  if (typeof window === 'undefined') return null;
  return (
    sessionStorage.getItem('accessToken') ||
    localStorage.getItem('accessToken') ||
    null
  );
}

export function getAuthUserEmail() {
  if (typeof window === 'undefined') return null;
  return (
    sessionStorage.getItem('auth_user_email') ||
    localStorage.getItem('auth_user_email') ||
    null
  );
}

export function setAuthSession(token, email) {
  if (typeof window === 'undefined') return;
  if (token) {
    sessionStorage.setItem('accessToken', token);
    localStorage.setItem('accessToken', token);
  }
  if (email) {
    sessionStorage.setItem('auth_user_email', email);
    localStorage.setItem('auth_user_email', email);
  }
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem('accessToken');
  localStorage.removeItem('accessToken');
  sessionStorage.removeItem('auth_user_email');
  localStorage.removeItem('auth_user_email');
}

export async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = getAuthToken();
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    const errorMsg =
      data?.message ||
      (Array.isArray(data?.messages) ? data.messages.join(', ') : null) ||
      data?.error ||
      `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

// Auth API calls
export async function loginUser(credentials) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  const email = data?.user?.email || credentials.email;
  if (data?.accessToken) {
    setAuthSession(data.accessToken, email);
  }
  return data;
}

export async function registerUser(details) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(details),
  });
  const email = data?.user?.email || details.email;
  if (data?.accessToken) {
    setAuthSession(data.accessToken, email);
  }
  return data;
}

export async function verifyOtp({ email, otp }) {
  const data = await request('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });
  const verifiedEmail = data?.user?.email || email;
  if (data?.accessToken) {
    setAuthSession(data.accessToken, verifiedEmail);
  }
  return data;
}

export async function resendOtp({ email }) {
  return request('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function googleLogin({ credential, email }) {
  const data = await request('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  });
  const googleEmail = data?.user?.email || email || 'google.user@example.com';
  if (data?.accessToken) {
    setAuthSession(data.accessToken, googleEmail);
  }
  return data;
}

export async function forgotPassword({ email }) {
  return request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function verifyResetToken(token) {
  return request(`/auth/verify-reset-token?token=${encodeURIComponent(token)}`, {
    method: 'GET',
  });
}

export async function resetPassword({ token, newPassword }) {
  return request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  });
}

// Shop Profile API calls
export async function getShopProfile(fallbackEmail) {
  const email = fallbackEmail || getAuthUserEmail();
  const query = email ? `?email=${encodeURIComponent(email)}` : '';
  return request(`/shop-profile${query}`, {
    method: 'GET',
  });
}

export async function saveShopProfile(profile) {
  const email = getAuthUserEmail();
  const body = email ? { ...profile, email } : profile;
  return request('/shop-profile', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

