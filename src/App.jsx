import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CreditCard,
  Gift,
  KeyRound,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  SlidersHorizontal,
  X,
  ArrowRight,
  Lock,
} from 'lucide-react';

const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || '';

const DAYS = [
  { key: 'mon', label: 'Mo', date: '14.12.' },
  { key: 'tue', label: 'Di', date: '15.12.' },
  { key: 'wed', label: 'Mi', date: '16.12.' },
  { key: 'thu', label: 'Do', date: '17.12.' },
  { key: 'fri', label: 'Fr', date: '18.12.' },
  { key: 'sat', label: 'Sa', date: '19.12.' },
];

const HOURS = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

const INITIAL_GROUP_EVENTS = [
  {
    id: 'grp-1',
    title: 'Kurzes Spiel & Putt-Workshop',
    coach: 'Christoph',
    day: 'tue',
    time: '17:00',
    durationHours: 1,
    spotsTotal: 6,
    spotsTaken: 4,
    price: 45,
    joined: false,
  },
  {
    id: 'grp-2',
    title: 'TrackMan Schwunganalyse Gruppe',
    coach: 'Christoph',
    day: 'thu',
    time: '16:00',
    durationHours: 1,
    spotsTotal: 4,
    spotsTaken: 3,
    price: 55,
    joined: false,
  },
  {
    id: 'grp-3',
    title: 'Friday Night Simulator Scramble',
    coach: 'Freies Spiel / Host',
    day: 'fri',
    time: '18:00',
    durationHours: 1,
    spotsTotal: 8,
    spotsTaken: 5,
    price: 30,
    joined: true,
  },
];

const INITIAL_BOOKINGS = [
  {
    id: 'BK-1042',
    type: 'trainer_session',
    label: 'Training mit Christoph',
    day: 'wed',
    time: '14:00',
    durationHours: 1,
    pricePaid: 85,
    nukiPin: '492817',
    resources: ['Golfbude', 'Christoph'],
    status: 'confirmed',
  },
  {
    id: 'BK-1045',
    type: 'golfbude_only',
    label: 'Golfbude (Einzelnutzung)',
    day: 'fri',
    time: '10:00',
    durationHours: 1,
    pricePaid: 35,
    nukiPin: '738104',
    resources: ['Golfbude'],
    status: 'confirmed',
  },
];

const INITIAL_VOUCHERS = [
  { code: 'GOLF20', amount: 20, scope: 'all', label: '20 € auf alles' },
  { code: 'BUDE15', amount: 15, scope: 'golfbude_only', label: '15 € nur Golfbude' },
  { code: 'PRO25', amount: 25, scope: 'trainer_session', label: '25 € nur Trainer Christoph' },
];

const PACKAGES = [
  {
    id: 'pkg-100',
    title: '100 € Guthaben + 10 € Bonus',
    payPrice: 100,
    creditValue: 110,
    badge: 'Beliebt',
    desc: 'Sofortiges Spiel- & Trainingsguthaben für alle Slots und Kurse.',
  },
  {
    id: 'pkg-200',
    title: '200 € Guthaben + 30 € Bonus',
    payPrice: 200,
    creditValue: 230,
    badge: 'VIP Vorteil',
    desc: 'Ideal für regelmäßiges Training mit Christoph und Golfbude-Sessions.',
  },
  {
    id: 'pkg-5er',
    title: '5er-Paket Golfbude (à 60 Min.)',
    payPrice: 155,
    creditValue: 155,
    badge: 'Sparpaket',
    desc: '5 Stunden Simulator-Zeit (statt 175 € Einzelpreis) als Guthaben gutgeschrieben.',
  },
];

function generatePin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [user, setUser] = useState({
    id: 1,
    name: 'Max Mustermann',
    email: 'max@golfclub-beispiel.de',
    membership: 'VIP Mitglied',
    credits: 165,
  });

  const [loginEmail, setLoginEmail] = useState('max@golfclub-beispiel.de');
  const [loginPassword, setLoginPassword] = useState('••••••••••••');

  const [activeTab, setActiveTab] = useState('calendar');
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [groupEvents, setGroupEvents] = useState(INITIAL_GROUP_EVENTS);
  const [vouchers, setVouchers] = useState(INITIAL_VOUCHERS);
  const [transactions, setTransactions] = useState([
    { id: 'TX-901', date: '10.12.2026', title: 'Guthaben-Aufladung (Paket)', amount: +200, invoice: 'RE-2026-091' },
    { id: 'TX-902', date: '12.12.2026', title: 'Training Christoph (BK-1042)', amount: -85, invoice: null },
    { id: 'TX-903', date: '13.12.2026', title: 'Golfbude Slot (BK-1045)', amount: -35, invoice: null },
  ]);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingType, setBookingType] = useState('golfbude_only');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherError, setVoucherError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [rescheduleBooking, setRescheduleBooking] = useState(null);
  const [newDay, setNewDay] = useState('mon');
  const [newTime, setNewTime] = useState('11:00');

  const [newVoucherAmount, setNewVoucherAmount] = useState(50);
  const [newVoucherScope, setNewVoucherScope] = useState('all');
  const [customTopup, setCustomTopup] = useState(50);
  const [adminCreditAdjust, setAdminCreditAdjust] = useState(25);

  const [copiedPin, setCopiedPin] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3800);
  };

  const blockedMap = useMemo(() => {
    const map = {};
    bookings
      .filter((b) => b.status === 'confirmed')
      .forEach((b) => {
        const key = `${b.day}-${b.time}`;
        map[key] = {
          kind: 'booking',
          label: b.label,
          resources: b.resources,
          bookingId: b.id,
        };
      });

    groupEvents.forEach((g) => {
      const key = `${g.day}-${g.time}`;
      map[key] = {
        kind: 'group',
        label: g.title,
        resources: ['Golfbude', 'Christoph'],
        groupId: g.id,
        spotsTaken: g.spotsTaken,
        spotsTotal: g.spotsTotal,
        price: g.price,
        joined: g.joined,
      };
    });

    return map;
  }, [bookings, groupEvents]);

  const openBookingModal = (day, time) => {
    const existing = blockedMap[`${day}-${time}`];
    if (existing?.kind === 'group') {
      handleToggleGroupEvent(existing.groupId);
      return;
    }
    if (existing?.kind === 'booking') {
      showToast(`Slot ist bereits belegt (${existing.label}).`, 'error');
      return;
    }
    setSelectedSlot({ day, time });
    setBookingType('golfbude_only');
    setVoucherInput('');
    setAppliedVoucher(null);
    setVoucherError('');
  };

  const baseSlotPrice = bookingType === 'trainer_session' ? 85 : 35;

  const handleApplyVoucher = () => {
    setVoucherError('');
    const code = voucherInput.trim().toUpperCase();
    const found = vouchers.find((v) => v.code === code);
    if (!found) {
      setAppliedVoucher(null);
      setVoucherError('Gutschein-Code nicht gefunden.');
      return;
    }
    if (found.scope !== 'all' && found.scope !== bookingType) {
      setAppliedVoucher(null);
      setVoucherError(
        found.scope === 'golfbude_only'
          ? 'Dieser Gutschein gilt nur für die Golfbude.'
          : 'Dieser Gutschein gilt nur für Trainerstunden mit Christoph.'
      );
      return;
    }
    setAppliedVoucher(found);
    showToast(`Gutschein ${found.code} (-${found.amount} €) angewendet.`);
  };

  const finalSlotPrice = Math.max(0, baseSlotPrice - (appliedVoucher ? appliedVoucher.amount : 0));

  const handleConfirmBooking = async () => {
    if (!selectedSlot) return;
    if (user.credits < finalSlotPrice) {
      showToast('Nicht genug Guthaben vorhanden. Bitte im Shop aufladen.', 'error');
      return;
    }

    setIsSubmitting(true);
    const dayObj = DAYS.find((d) => d.key === selectedSlot.day);
    let nukiPin = generatePin();
    let newId = `BK-${Math.floor(1050 + Math.random() * 8900)}`;

    if (N8N_WEBHOOK_URL) {
      try {
        const res = await fetch(`${N8N_WEBHOOK_URL.replace(/\/$/, '')}/create-booking`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: user.id,
            booking_type: bookingType,
            day: selectedSlot.day,
            time: selectedSlot.time,
            voucher_code: appliedVoucher?.code || null,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.booking?.nuki_pin) nukiPin = String(data.booking.nuki_pin);
          if (data?.booking?.id) newId = String(data.booking.id);
        }
      } catch {
        // Fallback auf lokale Simulation bei noch nicht verbundenem Webhook
      }
    }

    const resources =
      bookingType === 'trainer_session' ? ['Golfbude', 'Christoph'] : ['Golfbude'];
    const label =
      bookingType === 'trainer_session'
        ? 'Training mit Christoph'
        : 'Golfbude (Einzelnutzung)';

    const newBooking = {
      id: newId,
      type: bookingType,
      label,
      day: selectedSlot.day,
      time: selectedSlot.time,
      durationHours: 1,
      pricePaid: finalSlotPrice,
      nukiPin,
      resources,
      status: 'confirmed',
    };

    setBookings((prev) => [newBooking, ...prev]);
    setUser((prev) => ({ ...prev, credits: prev.credits - finalSlotPrice }));
    setTransactions((prev) => [
      {
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        date: '14.12.2026',
        title: `${label} (${dayObj?.label} ${selectedSlot.time})`,
        amount: -finalSlotPrice,
        invoice: null,
      },
      ...prev,
    ]);

    if (appliedVoucher) {
      setVouchers((prev) => prev.filter((v) => v.code !== appliedVoucher.code));
    }

    setIsSubmitting(false);
    setSelectedSlot(null);
    showToast(`Gebucht! Nuki-PIN: ${nukiPin}`);
  };

  const handleToggleGroupEvent = (groupId) => {
    const ev = groupEvents.find((g) => g.id === groupId);
    if (!ev) return;

    if (ev.joined) {
      setGroupEvents((prev) =>
        prev.map((g) =>
          g.id === groupId ? { ...g, joined: false, spotsTaken: Math.max(0, g.spotsTaken - 1) } : g
        )
      );
      setUser((prev) => ({ ...prev, credits: prev.credits + ev.price }));
      setTransactions((prev) => [
        {
          id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
          date: '14.12.2026',
          title: `Storno Gruppe: ${ev.title}`,
          amount: +ev.price,
          invoice: null,
        },
        ...prev,
      ]);
      showToast(`Gruppentermin storniert. ${ev.price} € Guthaben erstattet.`);
      return;
    }

    if (ev.spotsTaken >= ev.spotsTotal) {
      showToast('Dieser Gruppentermin ist bereits ausgebucht.', 'error');
      return;
    }

    if (user.credits < ev.price) {
      showToast(`Zu wenig Guthaben (${ev.price} € benötigt).`, 'error');
      return;
    }

    setGroupEvents((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, joined: true, spotsTaken: g.spotsTaken + 1 } : g
      )
    );
    setUser((prev) => ({ ...prev, credits: prev.credits - ev.price }));
    setTransactions((prev) => [
      {
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        date: '14.12.2026',
        title: `Gruppe: ${ev.title}`,
        amount: -ev.price,
        invoice: null,
      },
      ...prev,
    ]);
    showToast(`Für „${ev.title}“ angemeldet (-${ev.price} €).`);
  };

  const handleCancelBooking = (bookingId) => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.status === 'cancelled') return;

    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled', nukiPin: null } : b))
    );
    setUser((prev) => ({ ...prev, credits: prev.credits + target.pricePaid }));
    setTransactions((prev) => [
      {
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        date: '14.12.2026',
        title: `Storno ${target.label} (${target.id})`,
        amount: +target.pricePaid,
        invoice: null,
      },
      ...prev,
    ]);
    showToast(`Buchung ${target.id} storniert, Nuki-PIN gesperrt & ${target.pricePaid} € gutgeschrieben.`);
  };

  const handleSaveReschedule = () => {
    if (!rescheduleBooking) return;
    const conflict = blockedMap[`${newDay}-${newTime}`];
    if (conflict && conflict.bookingId !== rescheduleBooking.id) {
      showToast('Der gewählte neue Slot ist bereits belegt.', 'error');
      return;
    }

    const updatedPin = generatePin();
    setBookings((prev) =>
      prev.map((b) =>
        b.id === rescheduleBooking.id
          ? { ...b, day: newDay, time: newTime, nukiPin: updatedPin }
          : b
      )
    );
    setRescheduleBooking(null);
    showToast(`Termin verschoben! Neuer Nuki-PIN: ${updatedPin}`);
  };

  const handleBuyPackage = (pkg) => {
    setUser((prev) => ({ ...prev, credits: prev.credits + pkg.creditValue }));
    setTransactions((prev) => [
      {
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        date: '14.12.2026',
        title: `Kauf: ${pkg.title}`,
        amount: +pkg.creditValue,
        invoice: `RE-2026-${Math.floor(100 + Math.random() * 899)}`,
      },
      ...prev,
    ]);
    showToast(`${pkg.creditValue} € Guthaben gutgeschrieben & Rechnung erstellt.`);
  };

  const handleCustomTopup = (e) => {
    e.preventDefault();
    const amt = Number(customTopup);
    if (!amt || amt < 10) {
      showToast('Bitte mindestens 10 € aufladen.', 'error');
      return;
    }
    setUser((prev) => ({ ...prev, credits: prev.credits + amt }));
    setTransactions((prev) => [
      {
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        date: '14.12.2026',
        title: `Guthaben-Aufladung (+${amt} €)`,
        amount: +amt,
        invoice: `RE-2026-${Math.floor(100 + Math.random() * 899)}`,
      },
      ...prev,
    ]);
    showToast(`${amt} € erfolgreich aufgeladen.`);
  };

  const handleBuyVoucher = (e) => {
    e.preventDefault();
    const amt = Number(newVoucherAmount);
    if (!amt || amt < 5) return;
    const code = `GOLF${amt}-${Math.floor(10 + Math.random() * 89)}`;
    const scopeLabel =
      newVoucherScope === 'all'
        ? `${amt} € auf alles`
        : newVoucherScope === 'golfbude_only'
        ? `${amt} € nur Golfbude`
        : `${amt} € nur Trainer Christoph`;

    setVouchers((prev) => [{ code, amount: amt, scope: newVoucherScope, label: scopeLabel }, ...prev]);
    setTransactions((prev) => [
      {
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        date: '14.12.2026',
        title: `Gutschein gekauft (${code})`,
        amount: -amt,
        invoice: `RE-2026-${Math.floor(100 + Math.random() * 899)}`,
      },
      ...prev,
    ]);
    showToast(`Gutschein ${code} (${scopeLabel}) erstellt!`);
  };

  const copyPin = (pin) => {
    navigator.clipboard?.writeText(pin);
    setCopiedPin(pin);
    setTimeout(() => setCopiedPin(null), 2000);
    showToast(`Nuki-PIN ${pin} kopiert.`);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-7 border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Golfbude & Academy</h1>
              <p className="text-xs text-slate-500">Mitglieder- & Buchungsportal</p>
            </div>
          </div>

          <div className="mb-5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-900">
            <span className="font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Aktive Membership
            </span>
            <span className="font-semibold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
              VIP Mitglied
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setIsLoggedIn(true);
              showToast(`Willkommen zurück, ${user.name}!`);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">E-Mail</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Passwort</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-md"
            >
              <Lock className="w-4 h-4" />
              Mit Membership einloggen
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-14">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 text-white ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-sm">
              G
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-sm sm:text-base">Golfbude & Academy</span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  <ShieldCheck className="w-3 h-3" /> {user.membership}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">{user.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setActiveTab('shop')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 transition"
              title="Guthaben aufladen"
            >
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span className="text-xs sm:text-sm font-bold">{user.credits.toFixed(0)} €</span>
              <span className="hidden md:inline text-[11px] bg-emerald-600 text-white px-1.5 py-0.5 rounded-md font-medium">
                + Aufladen
              </span>
            </button>

            <button
              onClick={() => setIsLoggedIn(false)}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
              title="Ausloggen"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-slate-100">
          {[
            { id: 'calendar', label: 'Wochenansicht', icon: Calendar },
            { id: 'bookings', label: 'Gebuchte Stunden & Nuki', icon: KeyRound },
            { id: 'shop', label: 'Guthaben, Pakete & Gutscheine', icon: Gift },
            { id: 'admin', label: 'Backend / Kalender & Guthaben', icon: SlidersHorizontal },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition ${
                  active
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {activeTab === 'calendar' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Wochenansicht — Slots & Gruppentermine</h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Klicke auf einen freien Slot für <strong>Golfbude (35 €)</strong> oder{' '}
                  <strong>Training mit Christoph (85 €)</strong> — oder direkt auf einen Gruppentermin.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Frei
                </span>
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Gruppentermin
                </span>
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Belegt
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <div className="min-w-[760px]">
                  <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <div className="p-3 border-r border-slate-200 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> Zeit
                    </div>
                    {DAYS.map((d) => (
                      <div key={d.key} className="p-3 text-center border-r last:border-r-0 border-slate-200">
                        <div className="text-slate-900 font-bold">{d.label}</div>
                        <div className="text-[11px] text-slate-400">{d.date}</div>
                      </div>
                    ))}
                  </div>

                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="grid grid-cols-7 border-b last:border-b-0 border-slate-100 text-xs"
                    >
                      <div className="p-3 border-r border-slate-200 font-medium text-slate-500 bg-slate-50/50">
                        {hour}
                      </div>
                      {DAYS.map((day) => {
                        const slot = blockedMap[`${day.key}-${hour}`];

                        if (slot?.kind === 'group') {
                          return (
                            <div key={day.key} className="p-1.5 border-r last:border-r-0 border-slate-100">
                              <button
                                onClick={() => handleToggleGroupEvent(slot.groupId)}
                                className={`w-full h-full min-h-[54px] rounded-xl p-2 text-left transition border flex flex-col justify-between ${
                                  slot.joined
                                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300'
                                }`}
                              >
                                <div className="font-semibold leading-tight line-clamp-1">{slot.label}</div>
                                <div className="flex items-center justify-between text-[11px] mt-1">
                                  <span>
                                    {slot.joined
                                      ? 'Angemeldet (Klick = Storno)'
                                      : `${slot.spotsTaken}/${slot.spotsTotal} Plätze`}
                                  </span>
                                  <span className="font-bold">{slot.price} €</span>
                                </div>
                              </button>
                            </div>
                          );
                        }

                        if (slot?.kind === 'booking') {
                          return (
                            <div key={day.key} className="p-1.5 border-r last:border-r-0 border-slate-100">
                              <div className="w-full h-full min-h-[54px] rounded-xl p-2 bg-slate-100 border border-slate-200 text-slate-500 flex flex-col justify-between">
                                <span className="font-medium truncate">{slot.label}</span>
                                <span className="text-[10px] text-slate-400">
                                  {slot.resources.join(' + ')}
                                </span>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={day.key} className="p-1.5 border-r last:border-r-0 border-slate-100">
                            <button
                              onClick={() => openBookingModal(day.key, hour)}
                              className="w-full h-full min-h-[54px] rounded-xl p-2 bg-emerald-50/50 hover:bg-emerald-50 border border-dashed border-emerald-200 hover:border-emerald-400 text-emerald-800 transition flex flex-col items-center justify-center gap-0.5 group"
                            >
                              <span className="font-semibold group-hover:scale-105 transition">Frei</span>
                              <span className="text-[10px] text-emerald-600 opacity-80">ab 35 €</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-600" /> Aktuelle Gruppentermine & Workshops
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {groupEvents.map((ev) => {
                  const dayLabel = DAYS.find((d) => d.key === ev.day)?.label;
                  const isFull = ev.spotsTaken >= ev.spotsTotal && !ev.joined;
                  return (
                    <div
                      key={ev.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                          <span className="font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            {dayLabel}, {ev.time} Uhr
                          </span>
                          <span className="font-bold text-slate-900">{ev.price} € Guthaben</span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm">{ev.title}</h4>
                        <p className="text-xs text-slate-500 mt-1">Leitung: {ev.coach}</p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                        <span className="text-xs text-slate-600 font-medium">
                          {ev.spotsTaken} / {ev.spotsTotal} Teilnehmer
                        </span>
                        <button
                          disabled={isFull}
                          onClick={() => handleToggleGroupEvent(ev.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                            ev.joined
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                              : isFull
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {ev.joined ? 'Teilnahme stornieren' : isFull ? 'Ausgebucht' : 'Platz buchen'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Gebuchte Stunden & Nuki Smart Lock PINs</h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Jede aktive Buchung erhält einen zeitlich begrenzten 6-stelligen Nuki-Code für den Zutritt zur Golfbude.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bookings.map((b) => {
                const dayInfo = DAYS.find((d) => d.key === b.day);
                const isCancelled = b.status === 'cancelled';
                return (
                  <div
                    key={b.id}
                    className={`bg-white rounded-2xl border p-5 shadow-sm transition ${
                      isCancelled ? 'border-slate-200 opacity-65' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono text-slate-400">{b.id}</span>
                        <h3 className="font-bold text-slate-900 text-base">{b.label}</h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {dayInfo?.label} ({dayInfo?.date}) um <strong>{b.time} Uhr</strong> · {b.pricePaid} €
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          isCancelled
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isCancelled ? 'Storniert' : 'Bestätigt'}
                      </span>
                    </div>

                    <div className="mt-4 p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <KeyRound className="w-3 h-3 text-emerald-400" /> Nuki Tür-Code
                        </div>
                        <div className="text-xl font-mono font-bold tracking-widest mt-0.5">
                          {b.nukiPin ? b.nukiPin : 'GESPERRT'}
                        </div>
                      </div>
                      {b.nukiPin && (
                        <button
                          onClick={() => copyPin(b.nukiPin)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5"
                        >
                          {copiedPin === b.nukiPin ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" /> Kopiert
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Kopieren
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {!isCancelled && (
                      <div className="mt-4 flex items-center gap-2">
                        <button
                          onClick={() => {
                            setRescheduleBooking(b);
                            setNewDay(b.day);
                            setNewTime(b.time);
                          }}
                          className="flex-1 py-2 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                        >
                          Zeit / Tag ändern
                        </button>
                        <button
                          onClick={() => handleCancelBooking(b.id)}
                          className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Stornieren
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'shop' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-emerald-900 to-slate-900 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">Dein Guthabenstand</p>
                <p className="text-3xl font-extrabold mt-1">{user.credits.toFixed(2)} €</p>
                <p className="text-xs text-slate-300 mt-1">
                  Einlösbar für Golfbude, Christoph-Training, Kurse & Workshops.
                </p>
              </div>
              <form onSubmit={handleCustomTopup} className="flex items-center gap-2">
                <input
                  type="number"
                  min="10"
                  step="5"
                  value={customTopup}
                  onChange={(e) => setCustomTopup(e.target.value)}
                  className="w-24 px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" /> Aufladen
                </button>
              </form>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 mb-3">Pakete, Kurse & Bonus-Guthaben</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PACKAGES.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {pkg.badge}
                      </span>
                      <h4 className="font-bold text-slate-900 text-base mt-2">{pkg.title}</h4>
                      <p className="text-xs text-slate-500 mt-1">{pkg.desc}</p>
                    </div>
                    <button
                      onClick={() => handleBuyPackage(pkg)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      Für {pkg.payPrice} € kaufen <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
                  <Gift className="w-4 h-4 text-emerald-600" /> Gutschein kaufen & verwalten
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Gutscheine für Golfbude, Trainerstunden oder Gesamtsortiment ausstellen.
                </p>

                <form onSubmit={handleBuyVoucher} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
                  <input
                    type="number"
                    min="5"
                    step="5"
                    value={newVoucherAmount}
                    onChange={(e) => setNewVoucherAmount(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    placeholder="Wert (€)"
                  />
                  <select
                    value={newVoucherScope}
                    onChange={(e) => setNewVoucherScope(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="all">Alles (Golfbude + Trainer)</option>
                    <option value="golfbude_only">Nur Golfbude</option>
                    <option value="trainer_session">Nur Trainer Christoph</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    Gutschein erstellen
                  </button>
                </form>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500">Verfügbare Gutschein-Codes:</div>
                  {vouchers.map((v) => (
                    <div
                      key={v.code}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      <span className="font-mono font-bold text-emerald-700">{v.code}</span>
                      <span className="text-slate-600">{v.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="text-base font-bold text-slate-900 mb-3">Umsätze & Rechnungen</h3>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">{tx.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {tx.date} · {tx.id}
                          {tx.invoice ? ` · Beleg ${tx.invoice}` : ''}
                        </div>
                      </div>
                      <span
                        className={`font-bold ${
                          tx.amount >= 0 ? 'text-emerald-600' : 'text-slate-700'
                        }`}
                      >
                        {tx.amount >= 0 ? `+${tx.amount} €` : `${tx.amount} €`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600" /> Kundenguthaben bearbeiten (Backend)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Kunde: <strong>{user.name}</strong> · Aktuell: <strong>{user.credits.toFixed(2)} €</strong>
                </p>
                <div className="flex items-center gap-2 mt-4">
                  <input
                    type="number"
                    step="5"
                    value={adminCreditAdjust}
                    onChange={(e) => setAdminCreditAdjust(e.target.value)}
                    className="w-28 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    onClick={() => {
                      const val = Number(adminCreditAdjust) || 0;
                      setUser((prev) => ({ ...prev, credits: Math.max(0, prev.credits + val) }));
                      showToast(`Guthaben um ${val >= 0 ? `+${val}` : val} € angepasst.`);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Guthaben buchen
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="font-bold text-slate-900 text-base">2 Hauptkalender & Ressourcen-Logik</h3>
                <ul className="text-xs text-slate-600 space-y-2 mt-2">
                  <li>
                    • <strong>Kalender 1 — Golfbude:</strong> Blockiert bei Einzel-Golfbude, Christoph-Training & Gruppen.
                  </li>
                  <li>
                    • <strong>Kalender 2 — Christoph (Trainer):</strong> Blockiert bei Einzeltraining & Gruppenkursen.
                  </li>
                  <li>
                    • <strong>n8n Webhook Status:</strong>{' '}
                    <span className="font-mono text-emerald-700">
                      {N8N_WEBHOOK_URL ? N8N_WEBHOOK_URL : 'Lokaler Simulationsmodus (kein VITE_N8N_WEBHOOK_URL gesetzt)'}
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="font-bold text-slate-900 text-base mb-3">Aktive Ressourcen-Belegungen</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Termin</th>
                      <th className="py-2 pr-4">Tag / Zeit</th>
                      <th className="py-2 pr-4">Blockierte Kalender</th>
                      <th className="py-2">Nuki-PIN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings
                      .filter((b) => b.status === 'confirmed')
                      .map((b) => (
                        <tr key={b.id}>
                          <td className="py-2.5 pr-4 font-semibold text-slate-800">{b.label}</td>
                          <td className="py-2.5 pr-4 text-slate-600">
                            {DAYS.find((d) => d.key === b.day)?.label}, {b.time}
                          </td>
                          <td className="py-2.5 pr-4">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                              {b.resources.join(' + ')}
                            </span>
                          </td>
                          <td className="py-2.5 font-mono">{b.nukiPin}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {selectedSlot && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg text-slate-900">Slot buchen</h3>
                <p className="text-xs text-slate-500">
                  {DAYS.find((d) => d.key === selectedSlot.day)?.label} (
                  {DAYS.find((d) => d.key === selectedSlot.day)?.date}) · {selectedSlot.time} Uhr
                </p>
              </div>
              <button
                onClick={() => setSelectedSlot(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 mb-4">
              <button
                type="button"
                onClick={() => {
                  setBookingType('golfbude_only');
                  setAppliedVoucher(null);
                }}
                className={`w-full p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
                  bookingType === 'golfbude_only'
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="font-bold text-sm text-slate-900">Golfbude (Simulator)</div>
                  <div className="text-xs text-slate-500">Blockiert Kalender: Golfbude + Nuki-PIN</div>
                </div>
                <span className="font-bold text-emerald-700 text-sm">35 €</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBookingType('trainer_session');
                  setAppliedVoucher(null);
                }}
                className={`w-full p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
                  bookingType === 'trainer_session'
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="font-bold text-sm text-slate-900">Training mit Christoph</div>
                  <div className="text-xs text-slate-500">Blockiert Kalender: Christoph + Golfbude</div>
                </div>
                <span className="font-bold text-emerald-700 text-sm">85 €</span>
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Gutschein-Code (optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value)}
                  placeholder="z. B. GOLF20, BUDE15, PRO25"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyVoucher}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                >
                  Prüfen
                </button>
              </div>
              {voucherError && <p className="text-[11px] text-rose-600 mt-1">{voucherError}</p>}
              {appliedVoucher && (
                <p className="text-[11px] text-emerald-700 font-medium mt-1">
                  Rabatt aktiv: -{appliedVoucher.amount} € ({appliedVoucher.code})
                </p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 mb-5 flex items-center justify-between text-sm">
              <div>
                <div className="text-xs text-slate-500">Guthaben nach Buchung</div>
                <div className="text-xs font-semibold text-slate-700">
                  {(user.credits - finalSlotPrice).toFixed(0)} € (aktuell {user.credits.toFixed(0)} €)
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Endpreis</div>
                <div className="text-lg font-extrabold text-slate-900">{finalSlotPrice} €</div>
              </div>
            </div>

            <button
              disabled={isSubmitting}
              onClick={handleConfirmBooking}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition"
            >
              {isSubmitting ? 'Wird gebucht...' : `Jetzt verbindlich buchen (${finalSlotPrice} €)`}
            </button>
          </div>
        </div>
      )}

      {rescheduleBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-base text-slate-900 mb-1">Buchung {rescheduleBooking.id} ändern</h3>
            <p className="text-xs text-slate-500 mb-4">
              Beim Verschieben wird automatisch ein neuer Nuki-PIN erzeugt.
            </p>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Neuer Tag</label>
                <select
                  value={newDay}
                  onChange={(e) => setNewDay(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {DAYS.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label} ({d.date})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Neue Uhrzeit</label>
                <select
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {h} Uhr
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setRescheduleBooking(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Abbrechen
              </button>
              <button
                onClick={handleSaveReschedule}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Speichern
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
