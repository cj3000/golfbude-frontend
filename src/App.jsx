import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  CreditCard,
  User,
  Users,
  KeyRound,
  ShoppingBag,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  Copy,
  Check,
  Sparkles,
  LogOut,
  LogIn,
  Gift,
  Award,
  RefreshCw,
  SlidersHorizontal,
  Edit3,
  Trash2,
  Database,
  ArrowRight,
  Eye,
  EyeOff,
  Save,
  MapPin,
  Phone,
  Camera
} from 'lucide-react';

// --- N8N AUTH CONFIGURATION ---

const N8N_WEBHOOK_BASE = (
  import.meta.env.VITE_N8N_WEBHOOK_URL || 'https://n8n.scholzgolf.de/webhook'
).replace(/\/+$/, '');

const AUTH_STORAGE_KEY = 'golfbude_auth_session';

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token || !parsed?.user) return null;

    const parts = parsed.token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(
        atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
      );
      if (payload?.exp && Date.now() >= payload.exp * 1000) {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredSession(session) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

function clearStoredSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

// Prüft, ob ein User Admin- oder Trainer-Rechte hat
function canAccessAdmin(user) {
  const role = String(user?.role || '').toLowerCase();
  return role === 'admin' || role === 'trainer' || role.includes('admin');
}

function getAppMode() {
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (path.includes('/pro') || params.get('mode') === 'pro') return 'pro';
  return 'golfbude';
}

// --- INITIAL MOCK DATA & CONFIGURATION ---

const DAYS_OF_WEEK = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

const PRICES = {
  golfbude: 35,
  christoph: 85
};

const getWeekDates = (weekOffset = 0) => {
  const now = new Date();
  const currentDay = now.getDay();
  const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday + weekOffset * 7);

  return DAYS_OF_WEEK.map((dayName, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const formatted = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
    return { dayName, isoDate, formatted, fullDate: d };
  });
};

const getDatesForRange = (weekOff = 0, dayOff = 0, mode = 'week') => {
  const week = getWeekDates(weekOff);
  if (mode === 'week') return week;

  const baseDate = new Date(`${week[0].isoDate}T12:00:00`);
  baseDate.setDate(baseDate.getDate() + dayOff);

  const count = mode === '3day' ? 3 : 1;
  return Array.from({ length: count }, (_, idx) => {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + idx);
    const dayIdx = d.getDay() === 0 ? 6 : d.getDay() - 1;
    const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const formatted = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
    return { dayName: DAYS_OF_WEEK[dayIdx], isoDate, formatted, fullDate: d };
  });
};

const generateNukiPin = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const getInitials = (name) => {
  if (!name) return 'GB';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('');
};

export default function App() {
  // --- AUTH & USER STATE ---
  const initialSession = useMemo(() => loadStoredSession(), []);
  const [token, setToken] = useState(initialSession?.token || '');
  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(initialSession?.token && initialSession?.user)
  );
  
  
    const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [activeTab, setActiveTab] = useState('calendar'); // 'calendar' | 'bookings' | 'shop' | 'profile' | 'admin'
  const [appMode, setAppMode] = useState(() => getAppMode());
  const [winterMode, setWinterMode] = useState(true); // true = Winter (Pro blockiert Golfbude mit)

  const isProMode = appMode === 'pro';

  // Beim Wechsel direkt URL + Standard-Filter anpassen (ohne Reload)
const switchAppMode = (nextMode) => {
  setAppMode(nextMode);
  setSlotFilter(nextMode === 'pro' ? 'christoph' : 'golfbude');
  setTopupScope(nextMode === 'pro' ? 'lessons' : 'sim'); // <-- neu
  const url = new URL(window.location.href);
  url.searchParams.set('mode', nextMode);
  window.history.replaceState({}, '', url.toString());
};


  // Farb- & Text-Konfiguration je nach UI
  const ui = isProMode
    ? {
        title: 'Golf Academy',
        subtitle: 'Einzeltraining & Gruppenkurse mit Christoph',
        headerBg: 'bg-slate-900',
        badgeBg: 'bg-sky-700 border-sky-500/40',
        accentText: 'text-sky-300',
        walletBox: 'bg-slate-800/90 border-slate-700',
        ctaBtn: 'bg-sky-500 hover:bg-sky-400 text-slate-950'
      }
    : {
        title: 'Golfbude Simulator',
        subtitle: 'TrackMan Indoor Golf • 24/7 buchen',
        headerBg: 'bg-emerald-950',
        badgeBg: 'bg-emerald-700 border-emerald-500/40',
        accentText: 'text-emerald-300',
        walletBox: 'bg-emerald-900/90 border-emerald-700/70',
        ctaBtn: 'bg-emerald-500 hover:bg-emerald-400 text-emerald-950'
      };


  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Register State
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [registerSuccess, setRegisterSuccess] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

 
    const normalizeUser = (u = {}) => ({
  id: u.id ?? u.Id,
  name: u.name || u.email || 'Mitglied',
  email: u.email || '',
  membership: u.membership || 'Member',
  balance: Number(u.credits ?? u.balance ?? 0), // Universal (falls weiter genutzt)
  creditsSim: Number(u.credits_sim ?? u.creditsSim ?? 0),
  creditsLessons: Number(u.credits_lessons ?? u.creditsLessons ?? 0),
  creditsGroup: Number(u.credits_group ?? u.creditsGroup ?? 0),
  role: u.role || 'member',
  avatarUrl: u.avatarUrl || u.avatar_url || '',
  phone: u.phone || '',
  street: u.street || '',
  zip: u.zip || '',
  city: u.city || '',
  handicap: u.handicap || '',
  packages: u.packages || ['1x TrackMan Analyse frei']
});


   const [user, setUser] = useState(() =>
    initialSession?.user ? normalizeUser(initialSession.user) : normalizeUser({})
  );
  const userIsAdmin = canAccessAdmin(user);


  // Profil-Formular State
  const [profileForm, setProfileForm] = useState({
    name: user.name,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    street: user.street,
    zip: user.zip,
    city: user.city,
    handicap: user.handicap
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: user.name || '',
      avatarUrl: user.avatarUrl || '',
      phone: user.phone || '',
      street: user.street || '',
      zip: user.zip || '',
      city: user.city || '',
      handicap: user.handicap || ''
    });
  }, [user]);

  // Admin-Route über URL (?view=admin oder #admin) öffnen, sofern Rolle passt
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsAdmin =
      params.get('view') === 'admin' || window.location.hash === '#admin';
    if (wantsAdmin && isLoggedIn && canAccessAdmin(user)) {
      setActiveTab('admin');
    }
  }, [isLoggedIn, user]);

  // Passwort-Reset State ('login' | 'register' | 'forgot' | 'reset')
  const [resetToken, setResetToken] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');
  const [isResetSubmitting, setIsResetSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('reset_token');
    if (t) {
      setResetToken(t);
      setAuthMode('reset');
      setIsLoggedIn(false);
    }
  }, []);

  // --- CALENDAR & BOOKING STATE ---
  const [weekOffset, setWeekOffset] = useState(0);
  const [dayOffset, setDayOffset] = useState(0);
  const [viewMode, setViewMode] = useState('week'); // 'day' | '3day' | 'week'
  const [slotFilter, setSlotFilter] = useState(() =>
  getAppMode() === 'pro' ? 'christoph' : 'golfbude'
);
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [bookings, setBookings] = useState([]);

  const visibleDates = useMemo(
    () => getDatesForRange(weekOffset, dayOffset, viewMode),
    [weekOffset, dayOffset, viewMode]
  );

  // Kompatibilitäts-Alias, falls ältere Stellen noch weekDates lesen
  const weekDates = useMemo(() => getWeekDates(weekOffset), [weekOffset]);

  // Echte Buchungen aus NocoDB laden (abhängig von Login & sichtbarem Zeitraum)
  useEffect(() => {
    if (!isLoggedIn || !token || !visibleDates.length) return;

    const fromIso = visibleDates[0]?.isoDate;
    const toIso = visibleDates[visibleDates.length - 1]?.isoDate;
    if (!fromIso || !toIso) return;

    let cancelled = false;

    const loadBookings = async () => {
      try {
        const res = await fetch(
          `${N8N_WEBHOOK_BASE}/bookings?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));

        if (!cancelled && data?.ok && Array.isArray(data.bookings)) {
          const formatted = data.bookings.map((b) => {
            const dObj = new Date(`${b.date}T12:00:00`);
            const dayIdx = dObj.getDay() === 0 ? 6 : dObj.getDay() - 1;
            const dayName = DAYS_OF_WEEK[dayIdx] || '';
            const dayStr = String(dObj.getDate()).padStart(2, '0');
            const monthStr = String(dObj.getMonth() + 1).padStart(2, '0');

            return {
              ...b,
              dateFormatted: `${dayName}, ${dayStr}.${monthStr}.`
            };
          });
          setBookings(formatted);
        }
      } catch (err) {
        console.error('Buchungen konnten nicht geladen werden:', err);
      }
    };

    loadBookings();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, token, visibleDates]);

  useEffect(() => {
  if (!isLoggedIn || !token) return;
  let cancelled = false;

  const loadGroupEvents = async () => {
    try {
      const res = await fetch(`${N8N_WEBHOOK_BASE}/group-events`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (!cancelled && data?.ok && Array.isArray(data.groupEvents)) {
        const formatted = data.groupEvents.map((ev) => {
          const dObj = new Date(`${ev.date}T12:00:00`);
          const dayIdx = dObj.getDay() === 0 ? 6 : dObj.getDay() - 1;
          const dayName = DAYS_OF_WEEK[dayIdx] || '';
          const dayStr = String(dObj.getDate()).padStart(2, '0');
          const monthStr = String(dObj.getMonth() + 1).padStart(2, '0');
          return {
            ...ev,
            dateFormatted: `${dayName}, ${dayStr}.${monthStr}.`
          };
        });
        setGroupEvents(formatted);
      }
    } catch (err) {
      console.error('Gruppentermine konnten nicht geladen werden:', err);
    }
  };

  loadGroupEvents();
  return () => {
    cancelled = true;
  };
}, [isLoggedIn, token]);

  const [groupEvents, setGroupEvents] = useState([]);

  

  const [vouchers, setVouchers] = useState([
    { code: 'GOLF20', value: 20, scope: 'all', used: false, label: '20 € Universal-Gutschein' },
    { code: 'BUDE15', value: 15, scope: 'golfbude', used: false, label: '15 € Golfbude Gutschein' },
    { code: 'PRO25', value: 25, scope: 'christoph', used: false, label: '25 € Trainer-Gutschein' }
  ]);

  const [transactions, setTransactions] = useState([
    { id: 'tx_1', date: '01.12.2026', text: 'Guthaben-Aufladung + Bonus', amount: +220.0, invoice: 'RE-2026-0891' },
    { id: 'tx_2', date: '05.12.2026', text: 'Einzeltraining mit Christoph', amount: -85.0, invoice: 'Verrechnung' },
    { id: 'tx_3', date: '09.12.2026', text: 'Gutschein Einlösung (START10)', amount: +10.0, invoice: 'Gutschein' }
  ]);

  // --- UI & MODAL STATES ---
  const [bookingModal, setBookingModal] = useState(null);
  const [selectedBookingType, setSelectedBookingType] = useState('golfbude');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherError, setVoucherError] = useState('');

  const [rescheduleModal, setRescheduleModal] = useState(null);
  const [cancelModal, setCancelModal] = useState(null);
  const [isCancellingBooking, setIsCancellingBooking] = useState(false);
  const [isReschedulingBooking, setIsReschedulingBooking] = useState(false);

  const [rescheduleHour, setRescheduleHour] = useState(12);
  const [rescheduleDayIdx, setRescheduleDayIdx] = useState(0);

  const [toast, setToast] = useState(null);
    const showToast = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__golfbudeToastTimer);
    window.__golfbudeToastTimer = window.setTimeout(() => setToast(null), 4000);
  };

  const [copiedPinId, setCopiedPinId] = useState(null);

  const [customVoucherScope, setCustomVoucherScope] = useState('all');
  const [customVoucherAmount, setCustomVoucherAmount] = useState(50);
  const [adminUserAdjustAmount, setAdminUserAdjustAmount] = useState(50);
const [topupScope, setTopupScope] = useState(() =>
  getAppMode() === 'pro' ? 'lessons' : 'sim'
); // 'sim' | 'lessons' | 'group'
const [adminWalletScope, setAdminWalletScope] = useState('sim'); // 'sim' | 'lessons' | 'group'
const [adminSection, setAdminSection] = useState('courses'); // 'overview' | 'courses' | 'services' | 'wallets' | 'vouchers'
const [editingGroupId, setEditingGroupId] = useState(null);
const [editGroupForm, setEditGroupForm] = useState(null);

const startEditGroupEvent = (ev) => {
  setEditingGroupId(ev.id);
  setEditGroupForm({
    title: ev.title || '',
    instructor: ev.instructor || 'Christoph',
    date: ev.date || '',
    hour: Number(ev.hour ?? 18),
    duration: Number(ev.duration ?? 2),
    price: Number(ev.price ?? 0),
    maxSpots: Number(ev.maxSpots ?? 6),
    description: ev.description || ''
  });
};

const handleUpdateGroupEvent = async (id) => {
  if (!editGroupForm?.title?.trim() || !editGroupForm?.date) {
    showToast('Titel und Datum sind Pflichtfelder.', 'error');
    return;
  }

  const payload = {
    id,
    title: editGroupForm.title.trim(),
    instructor: editGroupForm.instructor.trim() || 'Christoph',
    date: editGroupForm.date,
    hour: Number(editGroupForm.hour),
    duration: Number(editGroupForm.duration),
    price: Number(editGroupForm.price),
    maxSpots: Number(editGroupForm.maxSpots),
    description: editGroupForm.description.trim()
  };

  try {
    const res = await authFetch('/update-group-event', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      showToast(data.error || 'Kurs konnte nicht aktualisiert werden.', 'error');
      return;
    }

    const dObj = new Date(`${payload.date}T12:00:00`);
    const dayIdx = dObj.getDay() === 0 ? 6 : dObj.getDay() - 1;
    const dateFormatted = `${DAYS_OF_WEEK[dayIdx] || ''}, ${String(dObj.getDate()).padStart(2, '0')}.${String(dObj.getMonth() + 1).padStart(2, '0')}.`;

    setGroupEvents((prev) =>
      prev.map((ev) => (ev.id === id ? { ...ev, ...payload, dateFormatted } : ev))
    );
    setEditingGroupId(null);
    setEditGroupForm(null);
    showToast('Gruppenkurs aktualisiert.');
  } catch (err) {
    showToast(err.message || 'Fehler beim Speichern.', 'error');
  }
};

const handleDeleteGroupEvent = async (ev) => {
  try {
    const res = await authFetch('/delete-group-event', {
      method: 'POST',
      body: JSON.stringify({ id: ev.id })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      showToast(data.error || 'Kurs konnte nicht gelöscht werden.', 'error');
      return;
    }

    setGroupEvents((prev) => prev.filter((item) => item.id !== ev.id));
    if (editingGroupId === ev.id) {
      setEditingGroupId(null);
      setEditGroupForm(null);
    }
    showToast(`Kurs "${ev.title}" gelöscht.`);
  } catch (err) {
    showToast(err.message || 'Fehler beim Löschen.', 'error');
  }
};

  
const [newGroupForm, setNewGroupForm] = useState({
  title: '',
  instructor: 'Christoph',
  date: new Date().toISOString().slice(0, 10),
  hour: 18,
  duration: 2,
  price: 25,
  maxSpots: 6,
  description: '',
  repeatInterval: 'none', // 'none' | 'weekly' | 'biweekly'
  repeatCount: 4, // inkl. Starttermin (1..24)
  bookingMode: 'single', // 'single' | 'package' | 'both'
  packagePrice: 0
});

const [isCreatingGroup, setIsCreatingGroup] = useState(false);

const buildOccurrenceDates = (startIso, interval, count) => {
  const safeCount =
    interval === 'none' ? 1 : Math.max(1, Math.min(24, Number(count) || 1));
  const stepDays = interval === 'biweekly' ? 14 : 7;
  const base = new Date(`${startIso}T12:00:00`);

  return Array.from({ length: safeCount }, (_, idx) => {
    const d = new Date(base);
    if (idx > 0) d.setDate(base.getDate() + idx * stepDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  });
};

const handleCreateGroupEvent = async (e) => {
  e.preventDefault();
  const cleanTitle = newGroupForm.title.trim();
  if (!cleanTitle || !newGroupForm.date) {
    showToast('Bitte Titel und Datum angeben.', 'error');
    return;
  }

  const dates = buildOccurrenceDates(
    newGroupForm.date,
    newGroupForm.repeatInterval,
    newGroupForm.repeatCount
  );
  // Neu: gemeinsame Serien-ID, sobald es mehr als 1 Termin ist
  const seriesId = dates.length > 1 ? `ser_${Date.now()}` : null;
  const bookingMode = dates.length > 1 ? newGroupForm.bookingMode : 'single';
  const packagePrice =
    dates.length > 1 && bookingMode !== 'single'
      ? Number(newGroupForm.packagePrice || newGroupForm.price * dates.length)
      : 0;
  
  setIsCreatingGroup(true);
  const createdEvents = [];

   try {
    for (const isoDate of dates) {
      const res = await authFetch('/create-group-event', {
        method: 'POST',
        body: JSON.stringify({
          title: cleanTitle,
          instructor: newGroupForm.instructor.trim() || 'Christoph',
          date: isoDate,
          hour: Number(newGroupForm.hour),
          duration: Number(newGroupForm.duration),
          price: Number(newGroupForm.price),
          maxSpots: Number(newGroupForm.maxSpots),
          description: newGroupForm.description.trim(),
          seriesId,
          bookingMode,
          packagePrice
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false || !data.groupEvent) {
        showToast(
          data.error || `Termin am ${isoDate} konnte nicht angelegt werden.`,
          'error'
        );
        break;
      }

      const ev = data.groupEvent;
      const dObj = new Date(`${ev.date}T12:00:00`);
      const dayIdx = dObj.getDay() === 0 ? 6 : dObj.getDay() - 1;
      createdEvents.push({
        ...ev,
        enrolledUserIds: Array.isArray(ev.enrolledUserIds) ? ev.enrolledUserIds : [],
        dateFormatted: `${DAYS_OF_WEEK[dayIdx] || ''}, ${String(dObj.getDate()).padStart(
          2,
          '0'
        )}.${String(dObj.getMonth() + 1).padStart(2, '0')}.`
      });
    }

    if (createdEvents.length > 0) {
      setGroupEvents((prev) => [...prev, ...createdEvents]);
      setNewGroupForm((prev) => ({ ...prev, title: '', description: '' }));
      showToast(
        createdEvents.length === 1
          ? `Gruppenkurs "${cleanTitle}" in NocoDB angelegt!`
          : `${createdEvents.length} Serien-Termine für "${cleanTitle}" angelegt!`
      );
    }
  } catch (err) {
    showToast(err.message || 'Verbindung zum Server fehlgeschlagen.', 'error');
  } finally {
    setIsCreatingGroup(false);
  }
};

const getCustomerKey = (c, idx = 0) =>
  String(c?.id ?? c?.Id ?? c?.email ?? `row-${idx}`);

const [customers, setCustomers] = useState([]);
const [customerSearch, setCustomerSearch] = useState('');
const [editingCustomerId, setEditingCustomerId] = useState(null);
const [editCustomerForm, setEditCustomerForm] = useState(null);
const [customerTopupAmount, setCustomerTopupAmount] = useState(50);
const [customerTopupScope, setCustomerTopupScope] = useState('sim');
const [customerTopupScopes, setCustomerTopupScopes] = useState({});


useEffect(() => {
  if (!isLoggedIn || !token || !userIsAdmin || adminSection !== 'customers') return;
  let cancelled = false;

  (async () => {
    try {
      const res = await authFetch('/admin-users', { method: 'GET' });
      if (!res.ok) throw new Error('no endpoint');
      const data = await res.json().catch(() => ({}));
     if (!cancelled && Array.isArray(data.users)) {
  const normalizedUsers = data.users.map((u, idx) => {
    const norm = normalizeUser(u);
    return { ...norm, id: norm.id ?? u.Id ?? u.email ?? `user-${idx}` };
  });
  setCustomers(normalizedUsers);
}

    } catch {
      // Fallback: aktuellen User anzeigen, bis GET /admin-users in n8n steht
      if (!cancelled) setCustomers([user]);
    }
  })();

  return () => {
    cancelled = true;
  };
}, [isLoggedIn, token, userIsAdmin, adminSection, user]);

const getCustomerHours = (customerId) => {
  const userBookings = bookings
    .filter(
      (b) => String(b.userId) === String(customerId) && b.status === 'confirmed'
    )
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || Number(b.hour) - Number(a.hour));

  const sumBy = (pred) =>
    userBookings
      .filter(pred)
      .reduce((acc, b) => acc + Number(b.duration || 1), 0);

  return {
    simHours: sumBy((b) => b.type === 'golfbude'),
    trainerHours: sumBy((b) => b.type === 'christoph'),
    groupHours: sumBy((b) => b.type === 'group'),
    history: userBookings.map((b) => ({
      id: b.id,
      date: b.dateFormatted || b.date,
      hour: b.hour,
      duration: Number(b.duration || 1),
      type: b.type,
      title: b.title || (b.type === 'christoph' ? 'Einzeltraining' : b.type === 'group' ? 'Gruppenkurs' : 'Simulator')
    }))
  };
};




const filteredCustomers = customers.filter((c) => {
  const q = customerSearch.trim().toLowerCase();
  if (!q) return true;
  return (
    String(c.name || '').toLowerCase().includes(q) ||
    String(c.email || '').toLowerCase().includes(q)
  );
});

const handleExportEmailsCsv = () => {
  const emails = filteredCustomers
    .map((c) => c.email)
    .filter(Boolean);
  if (!emails.length) {
    showToast('Keine E-Mail-Adressen zum Exportieren gefunden.', 'info');
    return;
  }
  const csv = ['name,email,membership,role', ...filteredCustomers.map((c) =>
    `"${String(c.name || '').replace(/"/g, '""')}","${c.email || ''}","${c.membership || ''}","${c.role || ''}"`
  )].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'golfbude-kunden-emails.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast(`${emails.length} Kunden-E-Mails als CSV exportiert.`);
};



  // --- AUTH HANDLERS ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch(`${N8N_WEBHOOK_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim().toLowerCase(),
          password: loginPassword
        })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok || !data.token) {
        setLoginError(data.error || 'E-Mail oder Passwort ungültig.');
        return;
      }

      const normalized = normalizeUser(data.user);
      saveStoredSession({ token: data.token, user: normalized });
      setToken(data.token);
      setUser(normalized);
      setIsLoggedIn(true);
      setLoginPassword('');
      setActiveTab(canAccessAdmin(normalized) && window.location.hash === '#admin' ? 'admin' : 'calendar');
      showToast(`Willkommen zurück, ${normalized.name}!`);
    } catch {
      setLoginError('Verbindung zum Login-Server fehlgeschlagen.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegisterError('');
    setRegisterSuccess('');
    setIsRegistering(true);

    try {
      const normalizedEmail = registerEmail.trim().toLowerCase();
      const res = await fetch(`${N8N_WEBHOOK_BASE}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: registerName.trim(),
          email: normalizedEmail,
          password: registerPassword
        })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.ok === false) {
        setRegisterError(data.error || 'Registrierung fehlgeschlagen.');
        return;
      }

      setLoginEmail(normalizedEmail);
      setLoginPassword('');
      setRegisterPassword('');
      setRegisterSuccess(
        data.message || 'Konto erfolgreich erstellt. Du kannst dich jetzt einloggen.'
      );
      setAuthMode('login');
      showToast('Konto erfolgreich erstellt! Bitte jetzt einloggen.');
    } catch {
      setRegisterError('Verbindung zum Registrierungs-Server fehlgeschlagen.');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleLogout = () => {
    clearStoredSession();
    setToken('');
    setIsLoggedIn(false);
    setAuthMode('login');
    setLoginPassword('');
    setLoginError('');
    setActiveTab('calendar');
  };
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetMessage('');
    setIsResetSubmitting(true);

    try {
      const res = await fetch(`${N8N_WEBHOOK_BASE}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim().toLowerCase() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResetError(data.error || 'Anfrage fehlgeschlagen.');
        return;
      }
      setResetMessage(
        data.message || 'Falls ein Konto existiert, wurde ein Reset-Link versendet.'
      );
    } catch {
      setResetError('Verbindung zum Server fehlgeschlagen.');
    } finally {
      setIsResetSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetMessage('');
    setIsResetSubmitting(true);

    try {
      const res = await fetch(`${N8N_WEBHOOK_BASE}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        setResetError(data.error || 'Link ungültig oder abgelaufen.');
        return;
      }
      window.history.replaceState({}, '', window.location.pathname);
      setRegisterSuccess(
        data.message || 'Passwort erfolgreich geändert. Du kannst dich jetzt einloggen.'
      );
      setNewPassword('');
      setAuthMode('login');
    } catch {
      setResetError('Verbindung zum Server fehlgeschlagen.');
    } finally {
      setIsResetSubmitting(false);
    }
  };

  const authFetch = async (path, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };

    const res = await fetch(`${N8N_WEBHOOK_BASE}${path}`, {
      ...options,
      headers
    });

    if (res.status === 401) {
      handleLogout();
      throw new Error('Sitzung abgelaufen — bitte erneut einloggen.');
    }

    return res;
  };

  // --- PROFIL SPEICHERN ---
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);

    const updatedUser = {
      ...user,
      ...profileForm
    };

    try {
      const res = await authFetch('/update-profile', {
        method: 'POST',
        body: JSON.stringify({
          name: profileForm.name.trim(),
          avatar_url: profileForm.avatarUrl.trim(),
          phone: profileForm.phone.trim(),
          street: profileForm.street.trim(),
          zip: profileForm.zip.trim(),
          city: profileForm.city.trim(),
          handicap: profileForm.handicap.trim()
        })
      });

      if (!res.ok) {
        throw new Error('Profil konnte nicht gespeichert werden.');
      }

      setUser(updatedUser);
      saveStoredSession({ token, user: updatedUser });
      showToast('Dein Profil wurde in NocoDB gespeichert.');
    } catch {
      // Fallback: lokal speichern, solange /update-profile noch nicht angelegt ist
      setUser(updatedUser);
      saveStoredSession({ token, user: updatedUser });
      showToast('Profil lokal aktualisiert (Webhook /update-profile noch nicht verbunden).', 'info');
    } finally {
      setIsSavingProfile(false);
    }
  };

   // --- AVAILABILITY LOGIC ---
  const getSlotStatus = (isoDate, hour) => {
    const groupEvent = groupEvents.find(
      (ev) => ev.date === isoDate && hour >= ev.hour && hour < ev.hour + ev.duration
    );
    if (groupEvent) {
      const isUserEnrolled = groupEvent.enrolledUserIds.includes(user.id);
      const isFull = groupEvent.enrolledUserIds.length >= groupEvent.maxSpots;
      return {
        status: 'group',
        groupEvent,
        isStartHour: hour === groupEvent.hour,
        isUserEnrolled,
        isFull,
        golfbudeFree: false,
        christophFree: false
      };
    }

    const activeBookings = bookings.filter(
      (b) => b.status === 'confirmed' && b.date === isoDate && b.hour === hour
    );

    const golfbudeBlocked = activeBookings.some((b) =>
      (b.resourcesBlocked || []).includes('golfbude')
    );
    const christophBlocked = activeBookings.some((b) =>
      (b.resourcesBlocked || []).includes('christoph')
    );
    const userOwnBooking = activeBookings.find((b) => b.userId === user.id);

    const golfbudeFree = !golfbudeBlocked;
    const christophTrainingFree = winterMode
      ? !golfbudeBlocked && !christophBlocked
      : !christophBlocked;

    if (userOwnBooking) {
      return {
        status: 'own_booking',
        booking: userOwnBooking,
        golfbudeFree: false,
        christophFree: false
      };
    }

    if (!golfbudeFree && !christophTrainingFree) {
      return {
        status: 'booked',
        golfbudeFree: false,
        christophFree: false
      };
    }

    return {
      status: 'available',
      golfbudeFree,
      christophFree: christophTrainingFree
    };
  };


  // --- BOOKING & SHOP HANDLERS ---
  const openSlotBookingModal = (dateObj, hour, slotInfo) => {
    if (!isLoggedIn) {
      showToast('Bitte logge dich zuerst ein, um einen Termin zu buchen.', 'error');
      return;
    }
    setVoucherInput('');
    setAppliedVoucher(null);
    setVoucherError('');

    if (slotFilter === 'christoph' && slotInfo.christophFree) {
      setSelectedBookingType('christoph');
    } else if (slotInfo.golfbudeFree) {
      setSelectedBookingType('golfbude');
    } else if (slotInfo.christophFree) {
      setSelectedBookingType('christoph');
    }

    setBookingModal({ mode: 'slot', dateObj, hour, slotInfo });
  };

  const openGroupBookingModal = (groupEvent) => {
    if (!isLoggedIn) {
      showToast('Bitte logge dich zuerst ein, um einen Gruppentermin zu buchen.', 'error');
      return;
    }
    if (groupEvent.enrolledUserIds.includes(user.id)) {
      showToast('Du bist für diesen Gruppentermin bereits angemeldet!', 'info');
      return;
    }
    if (groupEvent.enrolledUserIds.length >= groupEvent.maxSpots) {
      showToast('Dieser Gruppentermin ist leider bereits ausgebucht.', 'error');
      return;
    }
    setVoucherInput('');
    setAppliedVoucher(null);
    setVoucherError('');
    setBookingModal({ mode: 'group', groupEvent });
  };

  const handleApplyVoucher = () => {
    setVoucherError('');
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;

    const found = vouchers.find((v) => v.code === code && !v.used);
    if (!found) {
      setVoucherError('Gutschein ungültig oder bereits eingelöst.');
      return;
    }

    if (bookingModal.mode === 'slot') {
      if (found.scope !== 'all' && found.scope !== selectedBookingType) {
        setVoucherError(
          `Dieser Gutschein gilt nur für: ${
            found.scope === 'golfbude' ? 'Golfbude Simulator' : 'Trainerstunden'
          }.`
        );
        return;
      }
    }

    setAppliedVoucher(found);
  };

  const getWalletForBooking = (mode, bookingType) => {
  if (mode === 'group') {
    return {
      key: 'creditsGroup',
      label: 'Kurs-Guthaben',
      amount: Number(user.creditsGroup || 0)
    };
  }
  if (bookingType === 'christoph') {
    return {
      key: 'creditsLessons',
      label: 'Training-Guthaben',
      amount: Number(user.creditsLessons || 0)
    };
  }
  return {
    key: 'creditsSim',
    label: 'Simulator-Guthaben',
    amount: Number(user.creditsSim || 0)
  };
};

  const calculateFinalPrice = () => {
    if (!bookingModal) return 0;
    const basePrice =
      bookingModal.mode === 'group'
        ? bookingModal.groupEvent.price
        : PRICES[selectedBookingType];
    const discount = appliedVoucher ? appliedVoucher.value : 0;
    return Math.max(0, basePrice - discount);
  };

   const handleConfirmBooking = async () => {
    const finalPrice = calculateFinalPrice();
    const activeWallet = getWalletForBooking(bookingModal.mode, selectedBookingType);

    if (activeWallet.amount < finalPrice) {
      showToast(
        `Nicht genügend ${activeWallet.label}! (${activeWallet.amount.toFixed(2)} € verfügbar, ${finalPrice.toFixed(2)} € benötigt).`,
        'error'
      );
      return;
    }

    setIsSubmittingBooking(true);

      const payload =
    bookingModal.mode === 'slot'
      ? {
          mode: 'slot',
          type: selectedBookingType,
          title:
            selectedBookingType === 'christoph'
              ? winterMode
                ? 'Einzeltraining mit Christoph (inkl. Golfbude)'
                : 'Einzeltraining mit Christoph'
              : 'Golfbude Simulator (Freies Training)',
          date: bookingModal.dateObj.isoDate,
          hour: bookingModal.hour,
          duration: 1,
          price: finalPrice,
          voucherCode: appliedVoucher?.code || null,
          resourcesBlocked:
            selectedBookingType === 'christoph'
              ? winterMode
                ? ['golfbude', 'christoph']
                : ['christoph']
              : ['golfbude']
        }
      : {
          mode: 'group',
          groupEventId: bookingModal.groupEvent.id,
          type: 'group',
          title: `Gruppe: ${bookingModal.groupEvent.title}`,
          date: bookingModal.groupEvent.date,
          hour: bookingModal.groupEvent.hour,
          duration: bookingModal.groupEvent.duration,
          price: finalPrice,
          voucherCode: appliedVoucher?.code || null,
          resourcesBlocked: winterMode ? ['golfbude', 'christoph'] : ['christoph']
        };


    let serverBookingId = `bk_${Date.now()}`;
    let serverPin = generateNukiPin();
    let syncedToServer = false;

    const endpoint = bookingModal.mode === 'group' ? '/book-group-event' : '/create-booking';

    try {
      const res = await authFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        serverBookingId = data.bookingId || serverBookingId;
        serverPin = data.nukiPin || serverPin;
        const updatedUser = {
          ...user,
          balance: typeof data.newBalance === 'number' ? data.newBalance : user.balance,
          creditsSim:
            typeof data.newCreditsSim === 'number'
              ? data.newCreditsSim
              : bookingModal.mode === 'slot' && selectedBookingType === 'golfbude'
              ? Math.max(0, user.creditsSim - finalPrice)
              : user.creditsSim,
          creditsLessons:
            typeof data.newCreditsLessons === 'number'
              ? data.newCreditsLessons
              : bookingModal.mode === 'slot' && selectedBookingType === 'christoph'
              ? Math.max(0, user.creditsLessons - finalPrice)
              : user.creditsLessons,
          creditsGroup:
            typeof data.newCreditsGroup === 'number'
              ? data.newCreditsGroup
              : bookingModal.mode === 'group'
              ? Math.max(0, user.creditsGroup - finalPrice)
              : user.creditsGroup
        };
        setUser(updatedUser);
        saveStoredSession({ token, user: updatedUser });
        syncedToServer = true;
      } else if (!res.ok && res.status !== 404) {
        showToast(data.error || 'Buchung fehlgeschlagen.', 'error');
        setIsSubmittingBooking(false);
        return;
      }
    } catch {
      // Fallback: lokal fortfahren, falls Webhook noch nicht aktiv ist
    }

    if (bookingModal.mode === 'slot') {
      const { dateObj, hour } = bookingModal;
      const newBooking = {
        id: serverBookingId,
        userId: user.id,
        userName: user.name,
        type: selectedBookingType,
        title: payload.title,
        date: dateObj.isoDate,
        dateFormatted: `${dateObj.dayName}, ${dateObj.formatted}`,
        hour,
        price: finalPrice,
        nukiPin: serverPin,
        status: 'confirmed',
        resourcesBlocked: payload.resourcesBlocked
      };

      setBookings((prev) => [...prev, newBooking]);
    } else {
      const ev = bookingModal.groupEvent;
      setGroupEvents((prev) =>
        prev.map((item) =>
          item.id === ev.id
            ? { ...item, enrolledUserIds: [...item.enrolledUserIds, user.id] }
            : item
        )
      );

      setBookings((prev) => [
        ...prev,
        {
          id: serverBookingId,
          groupEventId: ev.id,
          userId: user.id,
          userName: user.name,
          type: 'group',
          title: payload.title,
          date: ev.date,
          dateFormatted: ev.dateFormatted,
          hour: ev.hour,
          duration: ev.duration,
          price: finalPrice,
          nukiPin: serverPin,
          status: 'confirmed',
          resourcesBlocked: ['golfbude', 'christoph']
        }
      ]);
    }

    setTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        date: new Date().toLocaleDateString('de-DE'),
        text: payload.title,
        amount: -finalPrice,
        invoice: syncedToServer ? 'n8n / NocoDB' : 'Guthaben-Abzug (lokal)'
      },
      ...prev
    ]);

    if (appliedVoucher) {
      setVouchers((prev) =>
        prev.map((v) => (v.code === appliedVoucher.code ? { ...v, used: true } : v))
      );
    }

    setBookingModal(null);
    setIsSubmittingBooking(false);
    showToast(
      `Buchung bestätigt! Dein Nuki-Türcode (${serverPin}) wurde generiert${
        syncedToServer ? '.' : ' (lokale Vorschau).'
      }`
    );
  };


  const handleCancelBooking = async (booking) => {
  setIsCancellingBooking(true);
  try {
    const res = await authFetch('/cancel-booking', {
      method: 'POST',
      body: JSON.stringify({ bookingId: booking.id })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      showToast(data.error || 'Stornierung fehlgeschlagen.', 'error');
      return;
    }

    const updatedBalance =
      typeof data.newBalance === 'number'
        ? data.newBalance
        : user.balance + booking.price;

    const updatedUser = { ...user, balance: updatedBalance };
    setUser(updatedUser);
    saveStoredSession({ token, user: updatedUser });

    if (booking.type === 'group' && booking.groupEventId) {
      setGroupEvents((prev) =>
        prev.map((ev) =>
          ev.id === booking.groupEventId
            ? {
                ...ev,
                enrolledUserIds: ev.enrolledUserIds.filter((id) => id !== user.id)
              }
            : ev
        )
      );
    }

    setBookings((prev) => prev.filter((b) => b.id !== booking.id));
    setTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        date: new Date().toLocaleDateString('de-DE'),
        text: `Storno-Erstattung: ${booking.title}`,
        amount: +booking.price,
        invoice: 'Storno / NocoDB'
      },
      ...prev
    ]);

    setCancelModal(null);
    showToast(
      `Buchung storniert. ${booking.price.toFixed(2)} € wurden deinem Guthaben gutgeschrieben.`
    );
  } catch (err) {
    showToast(err.message || 'Verbindung zum Server fehlgeschlagen.', 'error');
  } finally {
    setIsCancellingBooking(false);
  }
};



  const handleOpenReschedule = (booking) => {
    setRescheduleModal(booking);
    setRescheduleHour(booking.hour);
    const dayIndex = weekDates.findIndex((d) => d.isoDate === booking.date);
    setRescheduleDayIdx(dayIndex >= 0 ? dayIndex : 0);
  };

  const handleConfirmReschedule = async () => {
  if (!rescheduleModal || isReschedulingBooking) return;

  const targetDateObj = weekDates[rescheduleDayIdx];
  if (!targetDateObj) return;

  const conflict = bookings.some(
    (b) =>
      b.id !== rescheduleModal.id &&
      b.status === 'confirmed' &&
      b.date === targetDateObj.isoDate &&
      b.hour === rescheduleHour &&
      b.resourcesBlocked.some((res) => rescheduleModal.resourcesBlocked.includes(res))
  );

  if (conflict) {
    showToast(
      'Dieser Zeitslot ist leider bereits belegt. Bitte wähle eine andere Uhrzeit.',
      'error'
    );
    return;
  }

  setIsReschedulingBooking(true);
  try {
    const res = await authFetch('/reschedule-booking', {
      method: 'POST',
      body: JSON.stringify({
        bookingId: rescheduleModal.id,
        newDate: targetDateObj.isoDate,
        newHour: rescheduleHour
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      showToast(data.error || 'Umbuchung fehlgeschlagen.', 'error');
      return;
    }

    const updatedPin = data.nukiPin || generateNukiPin();
    const updatedDate = data.newDate || targetDateObj.isoDate;
    const updatedHour =
      typeof data.newHour === 'number' ? data.newHour : rescheduleHour;

    setBookings((prev) =>
      prev.map((b) =>
        b.id === rescheduleModal.id
          ? {
              ...b,
              date: updatedDate,
              dateFormatted: `${targetDateObj.dayName}, ${targetDateObj.formatted}`,
              hour: updatedHour,
              nukiPin: updatedPin
            }
          : b
      )
    );

    setRescheduleModal(null);
    showToast(`Termin erfolgreich umgebucht! Neuer Nuki-PIN: ${updatedPin}`);
  } catch (err) {
    showToast(err.message || 'Verbindung zum Server fehlgeschlagen.', 'error');
  } finally {
    setIsReschedulingBooking(false);
  }
};

  const handleTopUpBalance = async (
  payAmount,
  creditAmount,
  label,
  { skipToast = false, recordTransaction = true, scope = topupScope, targetUserId = null } = {}
) => {
  const endpoint = `${N8N_WEBHOOK_BASE}/topup-balance`;

  try {
    const res = await authFetch('/topup-balance', {
      method: 'POST',
      body: JSON.stringify({
        payAmount,
        creditAmount,
        label,
        walletScope: scope,
        ...(targetUserId ? { targetUserId } : {})
      })
    });


    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      showToast(data.error || `HTTP ${res.status} bei ${endpoint}`, 'error');
      return null;
    }

    const fallbackSim =
      scope === 'sim'
        ? Math.max(0, Number(user.creditsSim || 0) + creditAmount)
        : Number(user.creditsSim || 0);
    const fallbackLessons =
      scope === 'lessons'
        ? Math.max(0, Number(user.creditsLessons || 0) + creditAmount)
        : Number(user.creditsLessons || 0);
    const fallbackGroup =
      scope === 'group'
        ? Math.max(0, Number(user.creditsGroup || 0) + creditAmount)
        : Number(user.creditsGroup || 0);

    const updatedUser = {
      ...user,
      balance: typeof data.newBalance === 'number' ? data.newBalance : user.balance,
      creditsSim:
        typeof data.newCreditsSim === 'number' ? data.newCreditsSim : fallbackSim,
      creditsLessons:
        typeof data.newCreditsLessons === 'number'
          ? data.newCreditsLessons
          : fallbackLessons,
      creditsGroup:
        typeof data.newCreditsGroup === 'number'
          ? data.newCreditsGroup
          : fallbackGroup
    };

    setUser(updatedUser);
    saveStoredSession({ token, user: updatedUser });

    const invoiceNum =
      data.invoice || `RE-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    if (recordTransaction) {
      setTransactions((prev) => [
        {
          id: `tx_${Date.now()}`,
          date: new Date().toLocaleDateString('de-DE'),
          text: label,
          amount: creditAmount,
          invoice: invoiceNum
        },
        ...prev
      ]);
    }

    if (!skipToast) {
      const scopeLabel =
        scope === 'lessons'
          ? 'Training'
          : scope === 'group'
          ? 'Kurse'
          : 'Simulator';
      showToast(
        `${creditAmount.toFixed(2)} € ${scopeLabel}-Guthaben aktualisiert! Beleg ${invoiceNum}`
      );
    }

    return updatedUser;
  } catch (err) {
    showToast(`${err.message || 'Netzwerkfehler'} (${endpoint})`, 'error');
    return null;
  }
};




  const handleBuyPackage = (pkgTitle, price, creditBonus = 0) => {
    const updatedUser = {
      ...user,
      balance: user.balance + creditBonus,
      packages: [...user.packages, pkgTitle]
    };
    setUser(updatedUser);
    saveStoredSession({ token, user: updatedUser });
    const invoiceNum = `RE-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        date: new Date().toLocaleDateString('de-DE'),
        text: `Paketkauf: ${pkgTitle}`,
        amount: creditBonus > 0 ? +creditBonus : 0,
        invoice: invoiceNum
      },
      ...prev
    ]);
    showToast(`"${pkgTitle}" erfolgreich gebucht! Rechnung ${invoiceNum} wurde hinterlegt.`);
  };

  const handleBuyVoucher = () => {
    const scopePrefix =
      customVoucherScope === 'golfbude'
        ? 'BUDE'
        : customVoucherScope === 'christoph'
        ? 'PRO'
        : 'GOLF';
    const newCode = `${scopePrefix}${customVoucherAmount}-${Math.floor(10 + Math.random() * 89)}`;
    const scopeLabel =
      customVoucherScope === 'golfbude'
        ? 'Nur Golfbude'
        : customVoucherScope === 'christoph'
        ? 'Nur Trainerstunden'
        : 'Universal (Golfbude & Trainer)';

    setVouchers((prev) => [
      {
        code: newCode,
        value: customVoucherAmount,
        scope: customVoucherScope,
        used: false,
        label: `${customVoucherAmount} € Gutschein (${scopeLabel})`
      },
      ...prev
    ]);
    const invoiceNum = `RE-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        date: new Date().toLocaleDateString('de-DE'),
        text: `Gutschein gekauft (${newCode})`,
        amount: 0,
        invoice: invoiceNum
      },
      ...prev
    ]);
    showToast(`Gutschein erstellt! Code: ${newCode} (Kann direkt bei Buchung eingelöst werden)`);
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard?.writeText(text);
    setCopiedPinId(id);
    setTimeout(() => setCopiedPinId(null), 2000);
  };

  const myBookings = bookings
    .filter((b) => b.userId === user.id && b.status === 'confirmed')
    .sort((a, b) => a.date.localeCompare(b.date) || a.hour - b.hour);


    // --- RENDER: LOGIN & REGISTER SCREEN ---
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-600/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl"></div>

        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden z-10 border border-slate-200">
          <div className="bg-emerald-900 p-8 text-center text-white">
            <div className="w-16 h-16 bg-emerald-800 border border-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Award className="w-9 h-9 text-emerald-300" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Golfbude & Academy</h1>
            <p className="text-emerald-200 text-sm mt-1">
              Indoor Simulator • TrackMan • Training mit Christoph
            </p>
          </div>

          {authMode === 'login' && (
            <form onSubmit={handleLogin} className="p-8 space-y-5">
              {registerSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-xl px-3.5 py-2.5">
                  {registerSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  E-Mail Adresse (Mitgliedskonto)
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="max@golfclub-beispiel.de"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Passwort
                </label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('forgot');
                    setForgotEmail(loginEmail);
                    setResetError('');
                    setResetMessage('');
                  }}
                  className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer"
                >
                  Passwort vergessen?
                </button>
              </div>

              {loginError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-xl px-3.5 py-2.5">
                  {loginError}
                </div>
              )}

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900">
                  <span className="font-semibold">Sicherer Mitglieder-Login:</span> Authentifizierung
                  über n8n & NocoDB mit verschlüsseltem JWT-Session-Token.
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-5 h-5" />
                {isLoggingIn ? 'Wird angemeldet...' : 'Mit Membership einloggen'}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setLoginError('');
                    setRegisterError('');
                    setRegisterSuccess('');
                  }}
                  className="text-xs font-semibold text-emerald-800 hover:text-emerald-600 underline cursor-pointer"
                >
                  Noch kein Konto? Neu registrieren
                </button>
              </div>
            </form>
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="p-8 space-y-5">
              <p className="text-xs text-slate-600">
                Gib deine E-Mail-Adresse ein. Wir senden dir einen Link zum Zurücksetzen deines Passworts.
              </p>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="max@golfclub-beispiel.de"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 outline-none text-slate-800"
              />
              {resetError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl px-3.5 py-2.5">
                  {resetError}
                </div>
              )}
              {resetMessage && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl px-3.5 py-2.5">
                  {resetMessage}
                </div>
              )}
              <button
                type="submit"
                disabled={isResetSubmitting}
                className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl cursor-pointer"
              >
                {isResetSubmitting ? 'Wird gesendet...' : 'Reset-Link anfordern'}
              </button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="text-xs font-semibold text-emerald-800 underline cursor-pointer"
                >
                  Zurück zum Login
                </button>
              </div>
            </form>
          )}

          {authMode === 'reset' && (
            <form onSubmit={handleResetPassword} className="p-8 space-y-5">
              <p className="text-xs text-slate-600">
                Vergib jetzt ein neues Passwort für dein Golfbude-Konto.
              </p>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Neues Passwort (mind. 6 Zeichen)"
                  className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 outline-none text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  aria-label={showNewPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {resetError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl px-3.5 py-2.5">
                  {resetError}
                </div>
              )}
              <button
                type="submit"
                disabled={isResetSubmitting}
                className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl cursor-pointer"
              >
                {isResetSubmitting ? 'Speichert...' : 'Neues Passwort speichern'}
              </button>
            </form>
          )}

          {authMode === 'register' && (
            <form onSubmit={handleRegister} className="p-8 space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Vollständiger Name
                </label>
                <input
                  type="text"
                  required
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  placeholder="Lisa Muster"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  E-Mail Adresse
                </label>
                <input
                  type="email"
                  required
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  placeholder="lisa@golfclub-beispiel.de"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Passwort
                </label>
                <div className="relative">
                  <input
                    type={showRegisterPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder="Mindestens 6 Zeichen"
                    className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword((prev) => !prev)}
                    aria-label={showRegisterPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showRegisterPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {registerError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-xl px-3.5 py-2.5">
                  {registerError}
                </div>
              )}

              <button
                type="submit"
                disabled={isRegistering}
                className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <User className="w-5 h-5" />
                {isRegistering ? 'Konto wird erstellt...' : 'Konto erstellen'}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setRegisterError('');
                  }}
                  className="text-xs font-semibold text-emerald-800 hover:text-emerald-600 underline cursor-pointer"
                >
                  Schon ein Konto? Zum Login
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }


  // --- RENDER: MAIN APP ---
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md animate-bounce">
          <div
            className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-xl border text-white ${
              toast.type === 'error'
                ? 'bg-red-600 border-red-500'
                : toast.type === 'info'
                ? 'bg-slate-800 border-slate-700'
                : 'bg-emerald-800 border-emerald-600'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-5 h-5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-300" />
            )}
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        </div>
      )}

    <header className={`${ui.headerBg} text-white shadow-lg sticky top-0 z-30 transition-colors`}>
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="flex flex-wrap items-center justify-between py-3.5 gap-4">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 ${ui.badgeBg} rounded-xl flex items-center justify-center shadow-inner border`}>
          <Award className="w-6 h-6 text-white/90" />
        </div>
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight leading-none">
            {ui.title}
          </h1>
          <p className={`text-xs ${ui.accentText} mt-1`}>{ui.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Umschalter zwischen beiden URLs/UIs */}
        <button
          onClick={() => switchAppMode(isProMode ? 'golfbude' : 'pro')}
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 transition cursor-pointer"
        >
          {isProMode ? 'Zur Golfbude →' : 'Zum Training →'}
        </button>

        {/* Wallet-Box: zeigt nur die relevanten Töpfe der jeweiligen UI */}
        <div className={`${ui.walletBox} border rounded-xl px-3.5 py-2 flex items-center gap-3`}>
          {isProMode ? (
            <div className="flex items-center gap-3 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-sky-300 font-semibold">
                  Training
                </div>
                <div className="font-bold text-white">
                  {Number(user.creditsLessons || 0).toFixed(2).replace('.', ',')} €
                </div>
              </div>
              <div className="border-l border-slate-600 pl-3">
                <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                  Kurse
                </div>
                <div className="font-bold text-white">
                  {Number(user.creditsGroup || 0).toFixed(2).replace('.', ',')} €
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs">
              <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
                Simulator
              </div>
              <div className="font-bold text-white">
                {Number(user.creditsSim || 0).toFixed(2).replace('.', ',')} €
              </div>
            </div>
          )}

          <button
            onClick={() => setActiveTab('shop')}
            className={`${ui.ctaBtn} font-bold text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition cursor-pointer shadow-sm`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Aufladen</span>
          </button>
        </div>

        {/* Profil & Logout */}
        <div className="hidden md:flex items-center gap-3 pl-2 border-l border-emerald-800">
          <button
            onClick={() => setActiveTab('profile')}
            className="flex items-center gap-2.5 text-right hover:opacity-90 cursor-pointer"
            title="Profil öffnen"
          >
            <div>
              <div className="text-sm font-semibold">{user.name}</div>
              <div className="inline-flex items-center gap-1 text-[11px] bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-full font-medium">
                <Sparkles className="w-3 h-3" />
                {user.membership}
              </div>
            </div>
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-9 h-9 rounded-full object-cover border border-emerald-500/50"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-emerald-700 border border-emerald-500/50 flex items-center justify-center text-xs font-bold text-emerald-100">
                {getInitials(user.name)}
              </div>
            )}
          </button>
          <button
            onClick={handleLogout}
            title="Abmelden"
            className="p-2 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-emerald-300 hover:text-white transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-0 pt-1 border-t border-emerald-900/80">
      <button
        onClick={() => setActiveTab('calendar')}
        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
          activeTab === 'calendar'
            ? 'border-emerald-400 text-white bg-emerald-900/40'
            : 'border-transparent text-emerald-300 hover:text-white hover:bg-emerald-900/20'
        }`}
      >
        <CalendarIcon className="w-4 h-4" />
        Wochenansicht (Buchen)
      </button>

      <button
        onClick={() => setActiveTab('bookings')}
        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
          activeTab === 'bookings'
            ? 'border-emerald-400 text-white bg-emerald-900/40'
            : 'border-transparent text-emerald-300 hover:text-white hover:bg-emerald-900/20'
        }`}
      >
        <KeyRound className="w-4 h-4" />
        Meine Buchungen & Nuki
        {myBookings.length > 0 && (
          <span className="bg-emerald-500 text-emerald-950 text-xs font-bold px-2 py-0.5 rounded-full">
            {myBookings.length}
          </span>
        )}
      </button>

      <button
        onClick={() => setActiveTab('shop')}
        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
          activeTab === 'shop'
            ? 'border-emerald-400 text-white bg-emerald-900/40'
            : 'border-transparent text-emerald-300 hover:text-white hover:bg-emerald-900/20'
        }`}
      >
        <ShoppingBag className="w-4 h-4" />
        Shop
      </button>

      <button
        onClick={() => setActiveTab('profile')}
        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
          activeTab === 'profile'
            ? 'border-emerald-400 text-white bg-emerald-900/40'
            : 'border-transparent text-emerald-300 hover:text-white hover:bg-emerald-900/20'
        }`}
      >
        <User className="w-4 h-4" />
        Mein Profil
      </button>

      {userIsAdmin && (
        <button
          onClick={() => setActiveTab('admin')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ml-auto ${
            activeTab === 'admin'
              ? 'border-amber-400 text-amber-300 bg-emerald-900/40'
              : 'border-transparent text-emerald-400/80 hover:text-amber-200'
          }`}
        >
          <Database className="w-4 h-4" />
          Admin-Bereich
        </button>
      )}
    </nav>
  </div>
</header>


           <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* TAB: KALENDER */}
        {activeTab === 'calendar' && (() => {
          const jumpToDate = (isoDate) => {
            if (!isoDate) return;
            const target = new Date(`${isoDate}T12:00:00`);
            if (Number.isNaN(target.getTime())) return;

            const now = new Date();
            const currentDay = now.getDay();
            const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
            const currentMonday = new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate() + diffToMonday,
              12
            );

            const targetDay = target.getDay();
            const targetDiffToMonday = targetDay === 0 ? -6 : 1 - targetDay;
            const targetMonday = new Date(
              target.getFullYear(),
              target.getMonth(),
              target.getDate() + targetDiffToMonday,
              12
            );

            const weeksDiff = Math.round(
              (targetMonday - currentMonday) / (7 * 24 * 60 * 60 * 1000)
            );
            const daysFromTargetMonday = Math.round(
              (target - targetMonday) / (24 * 60 * 60 * 1000)
            );

            setWeekOffset(weeksDiff);
            setDayOffset(viewMode === 'week' ? 0 : daysFromTargetMonday);
          };

          const stepRange = (direction) => {
            const step = viewMode === 'week' ? 7 : viewMode === '3day' ? 3 : 1;
            const base = visibleDates[0]?.fullDate || new Date();
            const next = new Date(base);
            next.setDate(base.getDate() + direction * step);
            const iso = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(
              next.getDate()
            ).padStart(2, '0')}`;
            jumpToDate(iso);
          };

          const firstDay = visibleDates[0];
          const lastDay = visibleDates[visibleDates.length - 1];

          return (
            <div className="space-y-6">
              <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => stepRange(-1)}
                    className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                    title="Zurück"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="text-center min-w-[180px]">
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                      {viewMode === 'day'
                        ? 'Tagesansicht'
                        : viewMode === '3day'
                        ? '3-Tage-Ansicht'
                        : weekOffset === 0
                        ? 'Aktuelle Woche'
                        : weekOffset === 1
                        ? 'Nächste Woche'
                        : `Woche ${weekOffset > 0 ? `+${weekOffset}` : weekOffset}`}
                    </div>
                    <div className="text-base font-bold text-slate-900">
                      {firstDay?.isoDate === lastDay?.isoDate
                        ? `${firstDay?.dayName}, ${firstDay?.formatted}2026`
                        : `${firstDay?.formatted} – ${lastDay?.formatted}2026`}
                    </div>
                  </div>
                  <button
                    onClick={() => stepRange(1)}
                    className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                    title="Vorwärts"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>

                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    {[
                      { id: 'day', label: 'Tag' },
                      { id: '3day', label: '3 Tage' },
                      { id: 'week', label: 'Woche' }
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setViewMode(m.id);
                          if (m.id === 'week') setDayOffset(0);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          viewMode === m.id
                            ? 'bg-emerald-800 text-white'
                            : 'text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <label className="relative inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                    <CalendarIcon className="w-4 h-4 text-emerald-700" />
                    <span>Datum</span>
                    <input
                      type="date"
                      value={firstDay?.isoDate || ''}
                      onChange={(e) => jumpToDate(e.target.value)}
                      className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                    />
                  </label>

                  {(weekOffset !== 0 || dayOffset !== 0) && (
                    <button
                      onClick={() => {
                        setWeekOffset(0);
                        setDayOffset(0);
                      }}
                      className="text-xs font-medium text-emerald-700 hover:underline px-2 cursor-pointer"
                    >
                      Heute
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase mr-1 flex items-center gap-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Filter:
                  </span>
                  {[
                    { id: 'all', label: 'Alle Slots' },
                    { id: 'golfbude', label: 'Nur Golfbude (35 €)' },
                    { id: 'christoph', label: 'Training Christoph (85 €)' },
                    { id: 'group', label: 'Gruppentermine' }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setSlotFilter(tab.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
                        slotFilter === tab.id
                          ? 'bg-emerald-800 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <div className={viewMode === 'week' ? 'min-w-[900px]' : 'min-w-[540px]'}>
                    <div
                      className="grid border-b border-slate-200 bg-slate-100/80"
                      style={{
                        gridTemplateColumns: `84px repeat(${visibleDates.length}, minmax(120px, 1fr))`
                      }}
                    >
                      <div className="p-3 text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-center border-r border-slate-200">
                        Uhrzeit
                      </div>
                      {visibleDates.map((d) => {
                        const isWeekend =
                          d.fullDate?.getDay() === 0 || d.fullDate?.getDay() === 6;
                        return (
                          <div
                            key={d.isoDate}
                            className={`p-3 text-center border-r last:border-r-0 border-slate-200 ${
                              isWeekend ? 'bg-slate-100' : ''
                            }`}
                          >
                            <div className="text-xs font-bold uppercase text-emerald-800">
                              {d.dayName}
                            </div>
                            <div className="text-sm font-bold text-slate-800">{d.formatted}</div>
                          </div>
                        );
                      })}
                    </div>

                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        className="grid border-b last:border-b-0 border-slate-100"
                        style={{
                          gridTemplateColumns: `84px repeat(${visibleDates.length}, minmax(120px, 1fr))`
                        }}
                      >
                        <div className="p-2.5 text-xs font-semibold text-slate-500 flex items-center justify-center bg-slate-50/70 border-r border-slate-200">
                          {String(hour).padStart(2, '0')}:00
                        </div>

                        {visibleDates.map((dateObj) => {
  const info = getSlotStatus(dateObj.isoDate, hour);
  const showAsFilteredOut =
    (slotFilter === 'golfbude' &&
      !info.golfbudeFree &&
      info.status !== 'own_booking' &&
      info.status !== 'group') ||
    (slotFilter === 'christoph' &&
      !info.christophFree &&
      info.status !== 'own_booking' &&
      info.status !== 'group') ||
    (slotFilter === 'group' && info.status !== 'group');

  if (showAsFilteredOut) {
    return (
      <div
        key={dateObj.isoDate}
        className="p-1.5 border-r last:border-r-0 border-slate-100 bg-slate-50/40 min-h-[64px]"
      >
        <div className="w-full h-full rounded-lg bg-slate-100/50"></div>
      </div>
    );
  }

  // Ab hier folgt unverändert dein bestehender Rest (`if (info.status === 'own_booking') ...`)



                          if (info.status === 'own_booking') {
                            return (
                              <div
                                key={dateObj.isoDate}
                                className="p-1.5 border-r last:border-r-0 border-slate-100 min-h-[64px]"
                              >
                                <button
                                  onClick={() => setActiveTab('bookings')}
                                  className="w-full h-full rounded-lg bg-emerald-800 text-white p-2 text-left shadow-sm hover:bg-emerald-700 transition flex flex-col justify-between cursor-pointer"
                                >
                                  <div className="text-[11px] font-bold leading-tight line-clamp-1">
                                    {info.booking.type === 'christoph'
                                      ? 'Dein Training'
                                      : 'Deine Golfbude'}
                                  </div>
                                  <div className="flex items-center gap-1 text-[10px] text-emerald-200 font-mono">
                                    <KeyRound className="w-3 h-3" />
                                    {info.booking.nukiPin}
                                  </div>
                                </button>
                              </div>
                            );
                          }

                          if (info.status === 'group') {
                            const ev = info.groupEvent;
                            const freeSpots = ev.maxSpots - ev.enrolledUserIds.length;
                            if (!info.isStartHour) {
                              return (
                                <div
                                  key={dateObj.isoDate}
                                  className="p-1.5 border-r last:border-r-0 border-slate-100 min-h-[64px]"
                                >
                                  <div className="w-full h-full rounded-lg bg-amber-50 border border-dashed border-amber-300 flex items-center justify-center text-[10px] text-amber-700 font-medium">
                                    ↑ {ev.title} (läuft)
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={dateObj.isoDate}
                                className="p-1.5 border-r last:border-r-0 border-slate-100 min-h-[64px]"
                              >
                                <button
                                  onClick={() => openGroupBookingModal(ev)}
                                  className={`w-full h-full rounded-lg p-2 text-left border transition flex flex-col justify-between cursor-pointer ${
                                    info.isUserEnrolled
                                      ? 'bg-emerald-700 text-white border-emerald-600'
                                      : info.isFull
                                      ? 'bg-slate-200 text-slate-500 border-slate-300 cursor-not-allowed'
                                      : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300 shadow-xs'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-0.5">
                                      <Users className="w-3 h-3" /> Gruppe
                                    </span>
                                    <span className="text-[10px] font-bold">
                                      {info.isUserEnrolled
                                        ? 'Gebucht'
                                        : `${freeSpots}/${ev.maxSpots} frei`}
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-bold leading-tight line-clamp-1">
                                    {ev.title}
                                  </div>
                                </button>
                              </div>
                            );
                          }

                          if (info.status === 'booked') {
                            return (
                              <div
                                key={dateObj.isoDate}
                                className="p-1.5 border-r last:border-r-0 border-slate-100 min-h-[64px]"
                              >
                                <div className="w-full h-full rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center text-[11px] text-slate-400 font-medium select-none">
                                  Belegt
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={dateObj.isoDate}
                              className="p-1.5 border-r last:border-r-0 border-slate-100 min-h-[64px]"
                            >
                              <button
                                onClick={() => openSlotBookingModal(dateObj, hour, info)}
                                className={`w-full h-full rounded-lg p-1.5 border text-left transition flex flex-col justify-between cursor-pointer group ${
                                  info.christophFree
                                    ? 'bg-gradient-to-br from-emerald-50 to-sky-50 hover:from-emerald-100 hover:to-sky-100 border-emerald-300'
                                    : 'bg-emerald-50/80 hover:bg-emerald-100 border-emerald-200'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold text-emerald-800">
                                    Golfbude
                                  </span>
                                  <span className="text-[10px] font-semibold text-emerald-700">
                                    35€
                                  </span>
                                </div>
                                {info.christophFree ? (
                                  <div className="flex items-center justify-between bg-sky-600/10 text-sky-900 rounded px-1 py-0.5 mt-1">
                                    <span className="text-[10px] font-bold flex items-center gap-0.5">
                                      <User className="w-2.5 h-2.5" /> +Christoph
                                    </span>
                                    <span className="text-[10px] font-bold">85€</span>
                                  </div>
                                ) : (
                                  <div className="text-[9px] text-slate-400 mt-1">Nur Simulator</div>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <h3 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-600" />
                  Kommende Gruppentermine & Workshops
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {groupEvents.map((ev) => {
                    const isEnrolled = ev.enrolledUserIds.includes(user.id);
                    const spotsLeft = ev.maxSpots - ev.enrolledUserIds.length;
                    return (
                      <div
                        key={ev.id}
                        className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                              {ev.dateFormatted} • {ev.hour}:00 Uhr
                            </span>
                            <span className="text-sm font-bold text-emerald-800">
                              {ev.price.toFixed(2)} €
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-900 text-base">{ev.title}</h4>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            {ev.description}
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <div className="text-xs font-medium text-slate-600">
                            Trainer: <span className="font-semibold">{ev.instructor}</span> •{' '}
                            <span
                              className={
                                spotsLeft <= 2
                                  ? 'text-amber-600 font-bold'
                                  : 'text-emerald-700'
                              }
                            >
                              {spotsLeft} von {ev.maxSpots} Plätzen frei
                            </span>
                          </div>
                          <button
                            onClick={() => openGroupBookingModal(ev)}
                            disabled={isEnrolled || spotsLeft === 0}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                              isEnrolled
                                ? 'bg-emerald-100 text-emerald-800 cursor-default'
                                : spotsLeft === 0
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'bg-emerald-800 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            {isEnrolled
                              ? 'Angemeldet ✓'
                              : spotsLeft === 0
                              ? 'Ausgebucht'
                              : 'Platz buchen'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* TAB: MEINE BUCHUNGEN */}
        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Meine gebuchten Stunden & Nuki Zugang
                </h2>
                <p className="text-sm text-slate-500">
                  Dein persönlicher Nuki Keypad-Code wird jeweils 15 Minuten vor Terminbeginn
                  automatisch freigeschaltet.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('calendar')}
                className="bg-emerald-800 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs transition flex items-center gap-2 self-start cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Neuen Termin buchen
              </button>
            </div>

            {myBookings.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-800">Keine aktiven Buchungen</h3>
                <p className="text-sm text-slate-500 mt-1 mb-5">
                  Du hast aktuell keine bevorstehenden Stunden oder Simulator-Slots gebucht.
                </p>
                <button
                  onClick={() => setActiveTab('calendar')}
                  className="bg-emerald-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-700 transition cursor-pointer"
                >
                  Jetzt freie Slots ansehen
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {myBookings.map((booking) => {
                  const startHourStr = `${String(booking.hour).padStart(2, '0')}:00`;
                  const endHourStr = `${String(booking.hour + (booking.duration || 1)).padStart(2, '0')}:00`;
                  const validFrom = `${String(booking.hour - 1).padStart(2, '0')}:45`;
                  const validUntil = `${String(booking.hour + (booking.duration || 1)).padStart(2, '0')}:15`;

                  return (
                    <div
                      key={booking.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
                    >
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span
                              className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2 ${
                                booking.type === 'christoph'
                                  ? 'bg-sky-100 text-sky-800'
                                  : booking.type === 'group'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {booking.type === 'christoph'
                                ? 'Einzeltraining + Golfbude'
                                : booking.type === 'group'
                                ? 'Gruppentermin'
                                : 'Golfbude Simulator'}
                            </span>
                            <h3 className="text-lg font-bold text-slate-900">{booking.title}</h3>
                            <div className="flex items-center gap-4 text-sm text-slate-600 mt-1.5">
                              <span className="flex items-center gap-1.5 font-medium">
                                <CalendarIcon className="w-4 h-4 text-emerald-700" />
                                {booking.dateFormatted}
                              </span>
                              <span className="flex items-center gap-1.5 font-medium">
                                <Clock className="w-4 h-4 text-emerald-700" />
                                {startHourStr} – {endHourStr} Uhr
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-slate-400">Bezahlt</div>
                            <div className="text-base font-bold text-slate-800">
                              {booking.price.toFixed(2)} €
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 bg-slate-900 text-white rounded-xl p-4 flex items-center justify-between border border-slate-700">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                              <KeyRound className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="text-[11px] uppercase tracking-wider text-emerald-400 font-bold">
                                Nuki Smart Lock Türcode
                              </div>
                              <div className="text-xs text-slate-300">
                                Gültig: {validFrom} bis {validUntil} Uhr
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xl font-bold tracking-widest bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-600 text-emerald-300">
                              {booking.nukiPin}
                            </span>
                            <button
                              onClick={() => copyToClipboard(booking.nukiPin, booking.id)}
                              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                              title="Code kopieren"
                            >
                              {copiedPinId === booking.id ? (
                                <Check className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-between gap-3">
                        <span className="text-[11px] text-slate-500">
                          Kostenlose Stornierung bis 24h vorher
                        </span>
                        <div className="flex items-center gap-2">
                          {booking.type !== 'group' && (
                            <button
                              onClick={() => handleOpenReschedule(booking)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Umbuchen
                            </button>
                          )}
                          <button
                            onClick={() => setCancelModal(booking)}
                            className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Stornieren
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mt-8">
              <div className="p-5 border-b border-slate-200">
                <h3 className="text-base font-bold text-slate-900">Guthaben-Verlauf & Rechnungen</h3>
                <p className="text-xs text-slate-500">
                  Alle Aufladungen, Buchungen und automatisch erstellten Belege
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="px-5 py-3.5 flex items-center justify-between text-sm hover:bg-slate-50"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">{tx.text}</div>
                      <div className="text-xs text-slate-400">
                        {tx.date} • Beleg: {tx.invoice}
                      </div>
                    </div>
                    <div
                      className={`font-bold ${
                        tx.amount > 0
                          ? 'text-emerald-700'
                          : tx.amount < 0
                          ? 'text-slate-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {tx.amount > 0
                        ? `+${tx.amount.toFixed(2)} €`
                        : tx.amount < 0
                        ? `${tx.amount.toFixed(2)} €`
                        : 'Direktzahlung'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

                {/* TAB: SHOP */}
        {activeTab === 'shop' && (() => {
          const activeWalletBalance =
            topupScope === 'lessons'
              ? Number(user.creditsLessons || 0)
              : topupScope === 'group'
              ? Number(user.creditsGroup || 0)
              : Number(user.creditsSim || 0);

          const activeWalletLabel =
            topupScope === 'lessons'
              ? 'Training-Guthaben'
              : topupScope === 'group'
              ? 'Kurse-Guthaben'
              : 'Simulator-Guthaben';

          return (
            <div className="space-y-8">
              <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-emerald-700" />
                      {isProMode
                        ? 'Academy-Guthaben aufladen'
                        : 'Simulator-Guthaben aufladen'}
                    </h2>
                    <p className="text-sm text-slate-500">
                      Sichere dir Bonus-Guthaben bei höheren Aufladungen.
                    </p>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl text-right">
                    <span className="text-xs text-emerald-700 block">
                      {activeWalletLabel}
                    </span>
                    <span className="text-lg font-bold text-emerald-900">
                      {activeWalletBalance.toFixed(2).replace('.', ',')} €
                    </span>
                  </div>
                </div>

                {isProMode && (
                  <div className="grid grid-cols-2 gap-2 mb-5">
                    {[
                      { id: 'lessons', label: 'Training-Guthaben' },
                      { id: 'group', label: 'Kurse-Guthaben' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTopupScope(opt.id)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          topupScope === opt.id
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { pay: 50, get: 50, bonus: null, label: '50 € Guthaben Aufladung' },
                    { pay: 100, get: 105, bonus: '+5 € Bonus', label: '100 € + 5 € Bonus' },
                    {
                      pay: 200,
                      get: 220,
                      bonus: '+20 € Bonus (Beliebt)',
                      featured: true,
                      label: '200 € + 20 € Bonus'
                    },
                    { pay: 500, get: 575, bonus: '+75 € VIP Bonus', label: '500 € + 75 € VIP Bonus' }
                  ].map((tier) => (
                    <div
                      key={tier.pay}
                      className={`rounded-2xl p-5 border flex flex-col justify-between transition ${
                        tier.featured
                          ? 'border-emerald-600 bg-emerald-50/40 shadow-md relative'
                          : 'border-slate-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      {tier.featured && (
                        <span className="absolute -top-3 right-4 bg-emerald-700 text-white text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                          Top-Deal
                        </span>
                      )}
                      <div>
                        <div className="text-2xl font-extrabold text-slate-900">
                          {tier.get.toFixed(0)} €
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Guthabenwert ({tier.pay} € zahlen)
                        </div>
                        {tier.bonus ? (
                          <span className="inline-block mt-2 text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                            {tier.bonus}
                          </span>
                        ) : (
                          <span className="inline-block mt-2 text-xs text-slate-400">
                            Standard-Tarif
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleTopUpBalance(
                            tier.pay,
                            tier.get,
                            `${tier.label} (${activeWalletLabel})`,
                            { scope: topupScope }
                          )
                        }
                        className={`mt-5 w-full ${
                          isProMode
                            ? 'bg-sky-700 hover:bg-sky-600'
                            : 'bg-emerald-800 hover:bg-emerald-700'
                        } text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer`}
                      >
                        Jetzt aufladen ({tier.pay} €)
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Gift className="w-5 h-5 text-emerald-700" />
                      Gutscheine kaufen
                    </h2>
                    <p className="text-sm text-slate-500 mt-1 mb-5">
                      Generierter Code kann sofort im Buchungsfenster eingelöst werden.
                    </p>
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'all', label: 'Universal' },
                          { id: 'golfbude', label: 'Nur Golfbude' },
                          { id: 'christoph', label: 'Nur Trainer' }
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCustomVoucherScope(opt.id)}
                            className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                              customVoucherScope === opt.id
                                ? 'bg-emerald-800 text-white border-emerald-800'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[25, 35, 50, 85, 100].map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setCustomVoucherAmount(val)}
                            className={`px-4 py-2 rounded-xl text-sm font-bold border transition cursor-pointer ${
                              customVoucherAmount === val
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {val} €
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleBuyVoucher}
                        className="w-full bg-emerald-800 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Gift className="w-4 h-4" />
                        Gutschein kaufen ({customVoucherAmount} €)
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
                    <h3 className="text-sm font-bold text-slate-800 mb-3">
                      Verfügbare Gutschein-Codes:
                    </h3>
                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                      {vouchers.map((v) => (
                        <div
                          key={v.code}
                          className={`p-3 rounded-xl border flex items-center justify-between ${
                            v.used
                              ? 'bg-slate-100 border-slate-200 opacity-60'
                              : 'bg-white border-emerald-200'
                          }`}
                        >
                          <div>
                            <div className="font-mono font-bold text-sm text-emerald-900">
                              {v.code}
                            </div>
                            <div className="text-xs text-slate-500">{v.label}</div>
                          </div>
                          {v.used ? (
                            <span className="text-xs font-semibold text-slate-400">
                              Eingelöst
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                copyToClipboard(v.code, v.code);
                                showToast(`Code ${v.code} kopiert!`);
                              }}
                              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-2.5 py-1.5 rounded-lg cursor-pointer"
                            >
                              {copiedPinId === v.code ? 'Kopiert!' : 'Kopieren'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          );
        })()}


        {/* TAB: MEIN PROFIL */}
        {activeTab === 'profile' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="bg-emerald-900 text-white p-6 flex flex-col sm:flex-row sm:items-center gap-5">
                {profileForm.avatarUrl ? (
                  <img
                    src={profileForm.avatarUrl}
                    alt={profileForm.name || user.name}
                    className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-400 shadow-md"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-emerald-700 border-2 border-emerald-400 flex items-center justify-center text-2xl font-bold text-emerald-100 shadow-md">
                    {getInitials(profileForm.name || user.name)}
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-bold">{user.name}</h2>
                  <p className="text-emerald-200 text-sm">{user.email}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="text-xs font-semibold bg-emerald-800 border border-emerald-600 px-2.5 py-0.5 rounded-full">
                      Mitgliedschaft: {user.membership}
                    </span>
                    <span className="text-xs font-semibold bg-emerald-800 border border-emerald-600 px-2.5 py-0.5 rounded-full capitalize">
                      Rolle: {user.role}
                    </span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Vollständiger Name
                    </label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5 flex items-center gap-1">
                      <Camera className="w-3.5 h-3.5" /> Avatar-Bild URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://.../mein-bild.jpg"
                      value={profileForm.avatarUrl}
                      onChange={(e) => setProfileForm((p) => ({ ...p, avatarUrl: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> Telefonnummer
                    </label>
                    <input
                      type="tel"
                      placeholder="+49 170 1234567"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Handicap (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="z.B. 18,4"
                      value={profileForm.handicap}
                      onChange={(e) => setProfileForm((p) => ({ ...p, handicap: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <div className="text-xs font-bold uppercase text-slate-500 mb-3 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                    Rechnungs- & Wohnadresse
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        placeholder="Straße & Hausnummer"
                        value={profileForm.street}
                        onChange={(e) => setProfileForm((p) => ({ ...p, street: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        placeholder="PLZ"
                        value={profileForm.zip}
                        onChange={(e) => setProfileForm((p) => ({ ...p, zip: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="Ort"
                        value={profileForm.city}
                        onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-xl text-sm flex items-center gap-2 transition cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    {isSavingProfile ? 'Speichert...' : 'Profil speichern'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

                      {/* TAB: ADMIN-BEREICH (NUR FÜR ROLE ADMIN / TRAINER) */}
        {activeTab === 'admin' && userIsAdmin && (
          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
              <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-amber-950">
                <span className="font-bold">Admin-Bereich (Rollen-gesichert):</span> Nur sichtbar
                für Accounts mit <code className="bg-amber-100 px-1 rounded">role: admin</code>{' '}
                oder <code className="bg-amber-100 px-1 rounded">trainer</code> in NocoDB (auch
                direkt über <code className="bg-amber-100 px-1 rounded">#admin</code> erreichbar).
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6 items-start">
              {/* Linke Ordnerleiste */}
           <aside className="bg-white rounded-2xl border border-slate-200 p-2 space-y-1 shadow-xs md:sticky md:top-28">
  {[
    { id: 'courses', label: 'Gruppenkurse' },
    { id: 'customers', label: 'Kundenverwaltung' },
    { id: 'overview', label: 'Kalender & Winter' },
    { id: 'wallets', label: 'Kundenguthaben' },
    { id: 'services', label: 'Dienste & Preise' },
    { id: 'vouchers', label: 'Pakete & Gutscheine' }
  ].map((item) => {
    const isActive = adminSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setAdminSection(item.id)}
        className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-between border-l-4 ${
          isActive
            ? isProMode
              ? 'bg-sky-700 text-white border-sky-300 shadow-sm'
              : 'bg-emerald-700 text-white border-emerald-300 shadow-sm'
            : 'bg-transparent text-slate-700 border-transparent hover:bg-slate-100'
        }`}
      >
        <span>{item.label}</span>
        {isActive && <span className="w-2 h-2 rounded-full bg-white" />}
      </button>
    );
  })}
</aside>


              {/* Rechter Inhaltsbereich */}
              <div className="space-y-6 min-w-0">
                {adminSection === 'courses' && (
                  <>
                    {/* Formular: Neuen Gruppenkurs anlegen */}
                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          Neuen Gruppenkurs anlegen
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Speichert den Termin direkt in NocoDB und macht ihn sofort im
                          Academy-Kalender buchbar.
                        </p>
                      </div>

                      <form onSubmit={handleCreateGroupEvent} className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                              Kurstitel
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="z.B. Putt- & Chipping-Clinic"
                              value={newGroupForm.title}
                              onChange={(e) =>
                                setNewGroupForm((p) => ({ ...p, title: e.target.value }))
                              }
                              className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                              Trainer / Leitung
                            </label>
                            <input
                              type="text"
                              value={newGroupForm.instructor}
                              onChange={(e) =>
                                setNewGroupForm((p) => ({ ...p, instructor: e.target.value }))
                              }
                              className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          <div className="col-span-2 sm:col-span-1">
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                              Datum
                            </label>
                            <input
                              type="date"
                              required
                              value={newGroupForm.date}
                              onChange={(e) =>
                                setNewGroupForm((p) => ({ ...p, date: e.target.value }))
                              }
                              className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                              Start (Uhr)
                            </label>
                            <input
                              type="number"
                              min={8}
                              max={22}
                              value={newGroupForm.hour}
                              onChange={(e) =>
                                setNewGroupForm((p) => ({ ...p, hour: Number(e.target.value) }))
                              }
                              className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                              Dauer (Std.)
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={8}
                              value={newGroupForm.duration}
                              onChange={(e) =>
                                setNewGroupForm((p) => ({ ...p, duration: Number(e.target.value) }))
                              }
                              className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                              Preis (€)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="1"
                              value={newGroupForm.price}
                              onChange={(e) =>
                                setNewGroupForm((p) => ({ ...p, price: Number(e.target.value) }))
                              }
                              className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                              Max. Plätze
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={30}
                              value={newGroupForm.maxSpots}
                              onChange={(e) =>
                                setNewGroupForm((p) => ({
                                  ...p,
                                  maxSpots: Number(e.target.value)
                                }))
                              }
                              className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </div>
                        </div>

                                  

            {/* NEU: Wiederholung / Serie */}
<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
  <div>
    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
      Wiederholung
    </label>
    <select
      value={newGroupForm.repeatInterval}
      onChange={(e) =>
        setNewGroupForm((p) => ({ ...p, repeatInterval: e.target.value }))
      }
      className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
    >
      <option value="none">Einmalig</option>
      <option value="weekly">Wöchentlich (z. B. jeden Freitag)</option>
      <option value="biweekly">Alle 2 Wochen</option>
    </select>
  </div>
  <div>
    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
      Anzahl Termine (inkl. Start)
    </label>
    <input
      type="number"
      min={1}
      max={24}
      disabled={newGroupForm.repeatInterval === 'none'}
      value={newGroupForm.repeatCount}
      onChange={(e) =>
        setNewGroupForm((p) => ({ ...p, repeatCount: Number(e.target.value) }))
      }
      className="w-full px-3 py-2 bg-white text-slate-900 disabled:bg-slate-100 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
    />
  </div>
</div>

{/* HIER Punkt 3 einsetzen */}
{newGroupForm.repeatInterval !== 'none' && (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-sky-50/70 p-3 rounded-xl border border-sky-200">
    <div>
      <label className="block text-[11px] font-bold uppercase text-sky-900 mb-1">
        Buchungsart der Serie
      </label>
      <select
        value={newGroupForm.bookingMode}
        onChange={(e) =>
          setNewGroupForm((p) => ({ ...p, bookingMode: e.target.value }))
        }
        className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
      >
        <option value="single">Nur einzeln buchbar (Drop-in)</option>
        <option value="package">Nur als Komplettpaket</option>
        <option value="both">Beides (Einzeln oder Paket)</option>
      </select>
    </div>
    <div>
      <label className="block text-[11px] font-bold uppercase text-sky-900 mb-1">
        Paketpreis gesamt (€)
      </label>
      <input
        type="number"
        min={0}
        step="1"
        disabled={newGroupForm.bookingMode === 'single'}
        value={newGroupForm.packagePrice}
        placeholder={String(Number(newGroupForm.price || 0) * Number(newGroupForm.repeatCount || 1))}
        onChange={(e) =>
          setNewGroupForm((p) => ({ ...p, packagePrice: Number(e.target.value) }))
        }
        className="w-full px-3 py-2 bg-white text-slate-900 disabled:bg-slate-100 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
      />
    </div>
  </div>
)}
            {/* 3. Beschreibung (wie gehabt) */}


                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                            Beschreibung
                          </label>
                          <textarea
                            rows={2}
                            placeholder="Kurze Infos zum Ablauf, Treffpunkt oder Inhalt..."
                            value={newGroupForm.description}
                            onChange={(e) =>
                              setNewGroupForm((p) => ({ ...p, description: e.target.value }))
                            }
                            className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-600"
                          />
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={isCreatingGroup}
                            className="bg-sky-700 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            {isCreatingGroup ? 'Wird angelegt...' : 'Kurs in NocoDB anlegen'}
                          </button>
                        </div>
                      </form>
                    </div>

                    {/* Liste: Bestehende Gruppenkurse (Bearbeiten + Löschen) */}
                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
                      <h3 className="text-base font-bold text-slate-900">
                        Bestehende Gruppenkurse ({groupEvents.length})
                      </h3>

                      {groupEvents.length === 0 ? (
                        <p className="text-xs text-slate-500 py-3">
                          Noch keine Gruppenkurse in NocoDB vorhanden.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {groupEvents.map((ev) => (
                            <div key={ev.id} className="py-3 flex flex-col gap-2">
                              {editingGroupId === ev.id && editGroupForm ? (
                                <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                                    <input
                                      type="text"
                                      value={editGroupForm.title}
                                      onChange={(e) =>
                                        setEditGroupForm((p) => ({ ...p, title: e.target.value }))
                                      }
                                      className="sm:col-span-2 px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                                    />
                                    <input
                                      type="date"
                                      value={editGroupForm.date}
                                      onChange={(e) =>
                                        setEditGroupForm((p) => ({ ...p, date: e.target.value }))
                                      }
                                      className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                                    />
                                    <input
                                      type="number"
                                      value={editGroupForm.hour}
                                      onChange={(e) =>
                                        setEditGroupForm((p) => ({
                                          ...p,
                                          hour: Number(e.target.value)
                                        }))
                                      }
                                      className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                                    />
                                    <input
                                      type="number"
                                      value={editGroupForm.price}
                                      onChange={(e) =>
                                        setEditGroupForm((p) => ({
                                          ...p,
                                          price: Number(e.target.value)
                                        }))
                                      }
                                      className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                                    />
                                    <div className="flex gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateGroupEvent(ev.id)}
                                        className="flex-1 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg px-2 py-1.5 cursor-pointer"
                                      >
                                        Speichern
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingGroupId(null);
                                          setEditGroupForm(null);
                                        }}
                                        className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg px-2 py-1.5 cursor-pointer"
                                      >
                                        Abbruch
                                      </button>
                                    </div>
                                  </div>
                                  <textarea
                                    rows={2}
                                    value={editGroupForm.description}
                                    onChange={(e) =>
                                      setEditGroupForm((p) => ({
                                        ...p,
                                        description: e.target.value
                                      }))
                                    }
                                    className="w-full px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                                  />
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <div className="text-sm font-bold text-slate-900">{ev.title}</div>
                                    <div className="text-xs text-slate-500">
                                      #{ev.id} • {ev.dateFormatted || ev.date} • {ev.hour}:00 (
                                      {ev.duration}h) • {Number(ev.price || 0).toFixed(2)} € •{' '}
                                      {(ev.enrolledUserIds || []).length}/{ev.maxSpots} Plätze
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => startEditGroupEvent(ev)}
                                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                    >
                                      Bearbeiten
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteGroupEvent(ev)}
                                      className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                                    >
                                      Löschen
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {adminSection === 'customers' && (
  <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="text-base font-bold text-slate-900">
          Kundenverwaltung ({filteredCustomers.length})
        </h3>
        <p className="text-xs text-slate-500">
          Stammdaten pflegen, E-Mails exportieren, Guthaben aufladen & Stunden einsehen.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Name oder E-Mail suchen..."
          value={customerSearch}
          onChange={(e) => setCustomerSearch(e.target.value)}
          className="px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-xs"
        />
        <button
          type="button"
          onClick={() => {
            const list = filteredCustomers.map((c) => c.email).filter(Boolean).join(', ');
            copyToClipboard(list, 'customer-emails');
            showToast('E-Mail-Adressen in die Zwischenablage kopiert.');
          }}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          E-Mails kopieren
        </button>
        <button
          type="button"
          onClick={handleExportEmailsCsv}
          className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
        >
          CSV Export
        </button>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
      <span className="font-bold text-slate-700">Schnell-Aufladung:</span>
      <select
        value={customerTopupScope}
        onChange={(e) => setCustomerTopupScope(e.target.value)}
        className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg font-semibold"
      >
        <option value="sim">Simulator (credits_sim)</option>
        <option value="lessons">Training (credits_lessons)</option>
        <option value="group">Kurse (credits_group)</option>
      </select>
      <input
        type="number"
        min={1}
        value={customerTopupAmount}
        onChange={(e) => setCustomerTopupAmount(Number(e.target.value))}
        className="w-24 px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg font-bold"
      />
    </div>

    <div className="divide-y divide-slate-100">
     {filteredCustomers.map((c, idx) => {
  const rowKey = getCustomerKey(c, idx);
  const stats = getCustomerHours(c.id);
  const isEditing = editingCustomerId === rowKey && editCustomerForm;
    const rowScope = customerTopupScopes[rowKey] || customerTopupScope || 'sim';
const topupAmount = Math.abs(Number(customerTopupAmount) || 0);
const scopeLabelMap = {
  sim: 'Simulator',
  lessons: 'Trainer',
  group: 'Kurse'
};


  return (
    <div key={rowKey} className="py-4 space-y-2.5">

           <div className="flex flex-wrap items-start justify-between gap-3">
  <div>
    <div className="text-sm font-bold text-slate-900">
      {c.name}{' '}
      <span className="text-xs font-normal text-slate-500">({c.email})</span>
    </div>
    <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap gap-3">
      <span>Sim: <strong>{Number(c.creditsSim || 0).toFixed(0)} €</strong> ({stats.simHours}h)</span>
      <span>Trainer: <strong>{Number(c.creditsLessons || 0).toFixed(0)} €</strong> ({stats.trainerHours}h)</span>
      <span>Kurse: <strong>{Number(c.creditsGroup || 0).toFixed(0)} €</strong> ({stats.groupHours}h)</span>
    </div>
  </div>

  <div className="flex flex-wrap items-center gap-2">
    <select
      value={rowScope}
      onChange={(e) =>
        setCustomerTopupScopes((prev) => ({ ...prev, [rowKey]: e.target.value }))
      }
      className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs font-semibold"
    >
      <option value="sim">Simulator (sim)</option>
      <option value="lessons">Trainer (lessons)</option>
      <option value="group">Kurse (group)</option>
    </select>

    <button
      type="button"
      onClick={async () => {
        const updated = await handleTopUpBalance(
          0,
          topupAmount,
          `Admin-Aufladung (${scopeLabelMap[rowScope]}) für ${c.email}`,
          {
            scope: rowScope,
            targetUserId: c.id
          }
        );
        if (updated) {
          setCustomers((prev) =>
            prev.map((item, i) => {
              if (getCustomerKey(item, i) !== rowKey) return item;
              return {
                ...item,
                creditsSim: rowScope === 'sim' ? updated.creditsSim : item.creditsSim,
                creditsLessons:
                  rowScope === 'lessons' ? updated.creditsLessons : item.creditsLessons,
                creditsGroup:
                  rowScope === 'group' ? updated.creditsGroup : item.creditsGroup
              };
            })
          );
        }
      }}
      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
    >
      +{topupAmount} € {scopeLabelMap[rowScope]}
    </button>

    <button
      type="button"
      onClick={() => {
        setEditingCustomerId(rowKey);
        setEditCustomerForm({
          name: c.name || '',
          membership: c.membership || 'Member',
          role: c.role || 'member',
          phone: c.phone || '',
          handicap: c.handicap || ''
        });
      }}
      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
    >
      Bearbeiten
    </button>
  </div>
</div>


            {isEditing && (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <input
                  type="text"
                  value={editCustomerForm.name}
                  onChange={(e) => setEditCustomerForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Name"
                  className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                />
                <input
                  type="text"
                  value={editCustomerForm.membership}
                  onChange={(e) =>
                    setEditCustomerForm((p) => ({ ...p, membership: e.target.value }))
                  }
                  placeholder="Membership"
                  className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                />
                <select
                  value={editCustomerForm.role}
                  onChange={(e) => setEditCustomerForm((p) => ({ ...p, role: e.target.value }))}
                  className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                >
                  <option value="member">client</option>
                  <option value="trainer">trainer</option>
                  <option value="admin">admin</option>
                </select>
                <input
                  type="text"
                  value={editCustomerForm.handicap}
                  onChange={(e) =>
                    setEditCustomerForm((p) => ({ ...p, handicap: e.target.value }))
                  }
                  placeholder="HCP"
                  className="px-2.5 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const next = { ...c, ...editCustomerForm };
                      try {
                        await authFetch('/update-user', {
                          method: 'POST',
                          body: JSON.stringify({ id: c.id, ...editCustomerForm })
                        });
                      } catch {
                        // optionaler Endpoint
                      }
                      setCustomers((prev) =>
                        prev.map((item) => (item.id === c.id ? next : item))
                      );
                      if (String(c.id) === String(user.id)) {
                        setUser(next);
                        saveStoredSession({ token, user: next });
                      }
                      setEditingCustomerId(null);
                      setEditCustomerForm(null);
                      showToast('Kundendaten aktualisiert.');
                    }}
                    className="flex-1 bg-sky-700 text-white text-xs font-bold rounded-lg px-2 py-1.5 cursor-pointer"
                  >
                    Speichern
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCustomerId(null)}
                    className="bg-slate-200 text-slate-800 text-xs font-bold rounded-lg px-2 py-1.5 cursor-pointer"
                  >
                    Abbruch
                  </button>
                </div>
              </div>
            )}

            {stats.history.length > 0 && (
  <details className="bg-slate-50 rounded-xl border border-slate-200 px-3 py-2 text-xs">
    <summary className="font-semibold text-slate-700 cursor-pointer">
      Stunden-Historie ({stats.history.length} Einträge)
    </summary>
    <div className="mt-2 divide-y divide-slate-200">
      {stats.history.map((h) => (
        <div key={h.id} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-slate-800">
            {h.date} • {String(h.hour ?? 0).padStart(2, '0')}:00 Uhr — {h.title}
          </span>
          <span className="font-bold text-slate-600">
            {h.duration}h ({h.type === 'christoph' ? 'Trainer' : h.type === 'group' ? 'Kurs' : 'Simulator'})
          </span>
        </div>
      ))}
    </div>
  </details>
)}

          </div>
        );
      })}
    </div>
  </div>
)}


                {adminSection === 'overview' && (
                  <>
                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          Winter-Modus (Ressourcen-Kopplung)
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {winterMode
                            ? 'Aktiv: Training mit Christoph blockiert automatisch auch die Golfbude.'
                            : 'Inaktiv (Sommer): Training & Golfbude laufen unabhängig voneinander.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWinterMode((prev) => !prev)}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                          winterMode
                            ? 'bg-sky-700 hover:bg-sky-600 text-white'
                            : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                        }`}
                      >
                        {winterMode ? 'Winter: AN (Kopplung aktiv)' : 'Sommer: AUS (Getrennt)'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                        <div className="bg-emerald-900 text-white px-5 py-3.5 flex items-center justify-between">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">
                              Hauptkalender 1
                            </div>
                            <h4 className="font-bold text-base">Ressource: Golfbude (Simulator)</h4>
                          </div>
                          <span className="text-xs bg-emerald-800 px-2.5 py-1 rounded-lg">
                            Nuki aktiv
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                          {HOURS.map((h) => {
                            const todayIso =
                              visibleDates[2]?.isoDate ||
                              visibleDates[0]?.isoDate ||
                              weekDates[2]?.isoDate;
                            const dayBookings = bookings.filter(
                              (b) =>
                                b.date === todayIso &&
                                b.hour === h &&
                                (b.resourcesBlocked || []).includes('golfbude')
                            );
                            const grp = groupEvents.find(
                              (g) => g.date === todayIso && h >= g.hour && h < g.hour + g.duration
                            );
                            return (
                              <div
                                key={h}
                                className="px-5 py-2.5 flex items-center justify-between text-xs"
                              >
                                <span className="font-mono font-bold text-slate-500 w-16">
                                  {String(h).padStart(2, '0')}:00
                                </span>
                                {grp ? (
                                  <span className="flex-1 bg-amber-100 text-amber-900 font-semibold px-3 py-1 rounded-lg">
                                    Blockiert durch Gruppe: {grp.title}
                                  </span>
                                ) : dayBookings.length > 0 ? (
                                  <span className="flex-1 bg-emerald-100 text-emerald-900 font-semibold px-3 py-1 rounded-lg flex justify-between">
                                    <span>
                                      Belegt: {dayBookings[0].userName} ({dayBookings[0].type})
                                    </span>
                                    <span className="font-mono">PIN: {dayBookings[0].nukiPin}</span>
                                  </span>
                                ) : (
                                  <span className="flex-1 text-slate-400 px-3 py-1">Frei</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                        <div className="bg-sky-900 text-white px-5 py-3.5 flex items-center justify-between">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-sky-300 font-bold">
                              Hauptkalender 2
                            </div>
                            <h4 className="font-bold text-base">Ressource: Christoph (Trainer)</h4>
                          </div>
                          <span className="text-xs bg-sky-800 px-2.5 py-1 rounded-lg">
                            Koppelt Golfbude
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                          {HOURS.map((h) => {
                            const todayIso =
                              visibleDates[2]?.isoDate ||
                              visibleDates[0]?.isoDate ||
                              weekDates[2]?.isoDate;
                            const dayBookings = bookings.filter(
                              (b) =>
                                b.date === todayIso &&
                                b.hour === h &&
                                (b.resourcesBlocked || []).includes('christoph')
                            );
                            const grp = groupEvents.find(
                              (g) => g.date === todayIso && h >= g.hour && h < g.hour + g.duration
                            );
                            return (
                              <div
                                key={h}
                                className="px-5 py-2.5 flex items-center justify-between text-xs"
                              >
                                <span className="font-mono font-bold text-slate-500 w-16">
                                  {String(h).padStart(2, '0')}:00
                                </span>
                                {grp ? (
                                  <span className="flex-1 bg-amber-100 text-amber-900 font-semibold px-3 py-1 rounded-lg">
                                    Gruppentraining: {grp.title}
                                  </span>
                                ) : dayBookings.length > 0 ? (
                                  <span className="flex-1 bg-sky-100 text-sky-900 font-semibold px-3 py-1 rounded-lg">
                                    Einzelstunde: {dayBookings[0].userName} (inkl. Golfbude)
                                  </span>
                                ) : (
                                  <span className="flex-1 text-slate-400 px-3 py-1">
                                    Verfügbar
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {adminSection === 'wallets' && (
                  <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Kundenguthaben verwalten
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Kunde: <strong>{user.name}</strong> ({user.membership}) • Aktuelles
                        Guthaben:{' '}
                        <strong className="text-emerald-700">{user.balance.toFixed(2)} €</strong>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={adminWalletScope}
                        onChange={(e) => setAdminWalletScope(e.target.value)}
                        className="px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-xs font-bold"
                      >
                        <option value="sim">Simulator (credits_sim)</option>
                        <option value="lessons">Training (credits_lessons)</option>
                        <option value="group">Kurse (credits_group)</option>
                      </select>
                      <input
                        type="number"
                        value={adminUserAdjustAmount}
                        onChange={(e) => setAdminUserAdjustAmount(Number(e.target.value))}
                        className="w-24 px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleTopUpBalance(
                            0,
                            Math.abs(adminUserAdjustAmount),
                            `Admin-Aufbuchung (${adminWalletScope})`,
                            { scope: adminWalletScope }
                          )
                        }
                        className="bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer"
                      >
                        + Aufbuchen
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleTopUpBalance(
                            0,
                            -Math.abs(adminUserAdjustAmount),
                            `Admin-Abzug (${adminWalletScope})`,
                            { scope: adminWalletScope }
                          )
                        }
                        className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer"
                      >
                        - Abziehen
                      </button>
                    </div>
                  </div>
                )}

                {adminSection === 'services' && (
                  <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
                    <h3 className="text-base font-bold text-slate-900">Dienste & Preise</h3>
                    <div className="divide-y divide-slate-100 text-sm">
                      <div className="py-2.5 flex justify-between">
                        <span>Golfbude Simulator (60 Min.)</span>
                        <span className="font-bold">{PRICES.golfbude.toFixed(2)} € • credits_sim</span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span>Einzeltraining mit Christoph (60 Min.)</span>
                        <span className="font-bold">
                          {PRICES.christoph.toFixed(2)} € • credits_lessons
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {adminSection === 'vouchers' && (
                  <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
                    <h3 className="text-base font-bold text-slate-900">
                      Gutscheine ({vouchers.length})
                    </h3>
                    <div className="space-y-2">
                      {vouchers.map((v) => (
                        <div
                          key={v.code}
                          className="flex items-center justify-between text-xs border border-slate-200 rounded-xl px-3.5 py-2.5"
                        >
                          <div>
                            <span className="font-mono font-bold text-slate-900">{v.code}</span>{' '}
                            <span className="text-slate-500">— {v.label}</span>
                          </div>
                          <span className={v.used ? 'text-slate-400' : 'text-emerald-700 font-bold'}>
                            {v.used ? 'Eingelöst' : 'Aktiv'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}



             
      </main>


            {/* MODAL: BUCHUNG */}
      {bookingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-emerald-950 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg">
                  {bookingModal.mode === 'group' ? 'Gruppentermin buchen' : 'Zeitslot verbindlich buchen'}
                </h3>
                <p className="text-xs text-emerald-300">
                  {bookingModal.mode === 'group'
                    ? `${bookingModal.groupEvent.dateFormatted} • ${bookingModal.groupEvent.hour}:00 Uhr`
                    : `${bookingModal.dateObj.dayName}, ${bookingModal.dateObj.formatted} • ${String(
                        bookingModal.hour
                      ).padStart(2, '0')}:00 – ${String(bookingModal.hour + 1).padStart(2, '0')}:00 Uhr`}
                </p>
              </div>
              <button
                onClick={() => setBookingModal(null)}
                className="text-emerald-300 hover:text-white p-1 cursor-pointer"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {bookingModal.mode === 'slot' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    disabled={!bookingModal.slotInfo.golfbudeFree}
                    onClick={() => {
                      setSelectedBookingType('golfbude');
                      setAppliedVoucher(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      selectedBookingType === 'golfbude'
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-sm text-slate-900">
                      <span>Golfbude Simulator</span>
                      <span className="text-emerald-700">35,00 €</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">60 Min. TrackMan Simulator</p>
                  </button>

                  <button
                    disabled={!bookingModal.slotInfo.christophFree}
                    onClick={() => {
                      setSelectedBookingType('christoph');
                      setAppliedVoucher(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      !bookingModal.slotInfo.christophFree
                        ? 'opacity-50 cursor-not-allowed bg-slate-100 border-slate-200'
                        : selectedBookingType === 'christoph'
                        ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-600/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-sm text-slate-900">
                      <span>Training Christoph</span>
                      <span className="text-sky-700">85,00 €</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">60 Min. inkl. Golfbude</p>
                  </button>
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="font-bold text-slate-900">{bookingModal.groupEvent.title}</div>
                  <p className="text-xs text-slate-600 mt-1">{bookingModal.groupEvent.description}</p>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Gutschein-Code (z.B. GOLF20)"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value)}
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase font-mono focus:ring-2 focus:ring-emerald-600 outline-none"
                />
                <button
                  onClick={handleApplyVoucher}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  Anwenden
                </button>
              </div>
              {voucherError && <p className="text-xs text-red-600">{voucherError}</p>}
              {appliedVoucher && (
                <p className="text-xs text-emerald-700 font-semibold">
                  Gutschein "{appliedVoucher.code}" aktiv (-{appliedVoucher.value.toFixed(2)} €)
                </p>
              )}

              {(() => {
                const wallet = getWalletForBooking(bookingModal.mode, selectedBookingType);
                const price = calculateFinalPrice();
                return (
                  <>
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-sm">
                      <div className="flex justify-between text-slate-600">
                        <span>Aktuelles {wallet.label}:</span>
                        <span className="font-semibold">{wallet.amount.toFixed(2)} €</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Preis:</span>
                        <span className="font-bold text-slate-900">-{price.toFixed(2)} €</span>
                      </div>
                      <div className="border-t border-slate-200 pt-2 flex justify-between font-bold">
                        <span>Danach verfügbar:</span>
                        <span className={wallet.amount >= price ? 'text-emerald-700' : 'text-red-600'}>
                          {(wallet.amount - price).toFixed(2)} €
                        </span>
                      </div>
                    </div>

                    {wallet.amount < price ? (
                      <button
                        onClick={() => {
                          setBookingModal(null);
                          setActiveTab('shop');
                        }}
                        className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {wallet.label} aufladen <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={handleConfirmBooking}
                        disabled={isSubmittingBooking}
                        className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        {isSubmittingBooking
                          ? 'Buchung wird gespeichert...'
                          : `Verbindlich buchen (${price.toFixed(2)} €)`}
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}


      {/* MODAL: UMBUCHEN */}
      {rescheduleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">Termin umbuchen</h3>
                <p className="text-xs text-slate-300">{rescheduleModal.title}</p>
              </div>
              <button
                onClick={() => setRescheduleModal(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <select
                value={rescheduleDayIdx}
                onChange={(e) => setRescheduleDayIdx(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
              >
                {weekDates.map((d, idx) => (
                  <option key={d.isoDate} value={idx}>
                    {d.dayName}, {d.formatted}2026
                  </option>
                ))}
              </select>
              <select
                value={rescheduleHour}
                onChange={(e) => setRescheduleHour(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00 – {String(h + 1).padStart(2, '0')}:00 Uhr
                  </option>
                ))}
              </select>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setRescheduleModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
  onClick={handleConfirmReschedule}
  disabled={isReschedulingBooking}
  className="flex-1 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
>
  <RefreshCw className={`w-4 h-4 ${isReschedulingBooking ? 'animate-spin' : ''}`} />
  {isReschedulingBooking ? 'Speichert...' : 'Speichern'}
</button>

              </div>
            </div>
          </div>
        </div>
      )}

{/* MODAL: STORNO BESTÄTIGEN */}
{cancelModal && (
  <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
      <div className="bg-red-700 text-white px-6 py-4 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-base">Buchung wirklich stornieren?</h3>
          <p className="text-xs text-red-100">{cancelModal.title}</p>
        </div>
        <button
          onClick={() => setCancelModal(null)}
          className="text-red-100 hover:text-white cursor-pointer"
        >
          <XCircle className="w-5 h-5" />
        </button>
      </div>
      <div className="p-6 space-y-4">
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-sm space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-500">Termin:</span>
            <span className="font-semibold text-slate-900">
              {cancelModal.dateFormatted} • {String(cancelModal.hour).padStart(2, '0')}:00 Uhr
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Erstattung auf Guthaben:</span>
            <span className="font-bold text-emerald-700">
              +{cancelModal.price.toFixed(2)} €
            </span>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Nach der Stornierung wird der Zeitslot sofort wieder freigegeben und dein Nuki-Türcode deaktiviert.
        </p>
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => setCancelModal(null)}
            disabled={isCancellingBooking}
            className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Abbrechen
          </button>
          <button
            onClick={() => handleCancelBooking(cancelModal)}
            disabled={isCancellingBooking}
            className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            {isCancellingBooking ? 'Storniert...' : 'Ja, stornieren'}
          </button>
        </div>
      </div>
    </div>
  </div>
)}
        </div>
  );
}
