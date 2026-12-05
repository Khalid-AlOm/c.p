import { uid } from '../utils/format.js';

const USERS_KEY = 'filex_users_v1';
const SESSION_KEY = 'filex_session_v1';

export const DEMO_USER = {
  id: 'user_demo',
  name: 'Alex Morgan',
  email: 'alex@filex.app',
  password: 'demo1234',
};

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    if (!list.some((u) => u.email.toLowerCase() === DEMO_USER.email)) {
      list.unshift(DEMO_USER);
      localStorage.setItem(USERS_KEY, JSON.stringify(list));
    }
    return list;
  } catch {
    return [DEMO_USER];
  }
}

function writeUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (err) {
    console.warn('Failed saving users', err);
  }
}

function sanitizeUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session || !session.id || !session.email) return null;
    return session;
  } catch {
    return null;
  }
}

export function signIn({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { ok: false, error: 'Please enter your email address.' };
  if (!password) return { ok: false, error: 'Please enter your password.' };

  const users = readUsers();
  const match = users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!match || match.password !== password) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const session = sanitizeUser(match);
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function signUp({ name, email, password }) {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName) return { ok: false, error: 'Please enter your name.' };
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password || password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const users = readUsers();
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  const newUser = {
    id: uid('u'),
    name: cleanName,
    email: cleanEmail,
    password,
  };
  users.push(newUser);
  writeUsers(users);

  const session = sanitizeUser(newUser);
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function signInDemo() {
  readUsers();
  const session = sanitizeUser(DEMO_USER);
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function signOut() {
  localStorage.removeItem(SESSION_KEY);
}
