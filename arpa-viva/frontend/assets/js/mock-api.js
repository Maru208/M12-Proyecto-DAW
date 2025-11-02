// ===== Arpa Viva · Mock API (sin backend) =====
// Guarda usuarios en localStorage y simula /register y /login
// Mantiene el mismo "contrato" que el backend real para que luego
// desactivar USE_MOCK = false cuando conecte con backend

const USE_MOCK = true; // al poner el backend ponerlo en false****
const API_BASE = '/api/auth'; //para cuando tengamos la ruta 

const LS_USERS = 'arpa_viva_users';
const LS_SESSION = 'arpa_viva_session';

function loadUsers() {
  try { return JSON.parse(localStorage.getItem(LS_USERS)) || []; }
  catch { return []; }
}
function saveUsers(list) {
  localStorage.setItem(LS_USERS, JSON.stringify(list));
}
function setSession(user) {
  localStorage.setItem(LS_SESSION, JSON.stringify({ email: user.email, name: user.name, level: user.level }));
}
function clearSession() { localStorage.removeItem(LS_SESSION); }

async function mockRequest(path, { method = 'GET', body } = {}) {
  // pequeño retardo para simular red
  await new Promise(r => setTimeout(r, 250));

  // Normaliza path
  if (path.startsWith(API_BASE)) path = path.slice(API_BASE.length);

  if (path === '/register' && method === 'POST') {
    const { name, email, password, level } = body || {};
    // validaciones minimas
    const errors = {};
    if (!name || name.trim().length < 2) errors.name = 'Nombre inválido';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Email inválido';
    if (!password || password.length < 8) errors.password = 'Contraseña débil';
    if (!level) errors.level = 'Nivel obligatorio';
    if (Object.keys(errors).length) {
      const e = new Error('Datos inválidos'); e.status = 400; e.errors = errors; throw e;
    }
    // email duplicado
    const users = loadUsers();
    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      const e = new Error('Email ya registrado'); e.status = 409; throw e;
    }
    // guardar usuario (sin hash, solo para demo)
    users.push({ name: name.trim(), email: email.trim(), password, level });
    saveUsers(users);
    return { message: 'Usuario creado correctamente (mock)' };
  }

  if (path === '/login' && method === 'POST') {
    const { email, password } = body || {};
    if (!email || !password) { const e = new Error('Datos inválidos'); e.status = 400; throw e; }
    const users = loadUsers();
    const user = users.find(u => u.email.toLowerCase() === (email||'').toLowerCase());
    if (!user || user.password !== password) {
      const e = new Error('Credenciales incorrectas'); e.status = 401; throw e;
    }
    setSession(user);
    return { message: 'Login correcto (mock)', user: { email: user.email, name: user.name, level: user.level } };
  }

  if (path === '/logout' && method === 'POST') {
    clearSession();
    return { message: 'Sesión cerrada (mock)' };
  }

  // Si llaman a /me
  if (path === '/me' && method === 'GET') {
    const s = localStorage.getItem(LS_SESSION);
    if (!s) { const e = new Error('No autenticado'); e.status = 401; throw e; }
    return { user: JSON.parse(s) };
  }

  // Por defecto 404
  const e = new Error('Endpoint no encontrado (mock)');
  e.status = 404;
  throw e;
}

// request() común (USE_MOCK)
async function request(path, { method = 'GET', body } = {}) {
  if (USE_MOCK) return mockRequest(path, { method, body });

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
  });

  const text = await res.text().catch(() => '');
  let data = null; try { data = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) {
    const msg = data?.message || `Error ${res.status}`;
    const errors = data?.errors || null;
    const err = new Error(msg);
    err.status = res.status; err.errors = errors; err.raw = text;
    throw err;
  }
  return data ?? {};
}
