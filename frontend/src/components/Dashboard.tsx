import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import api, { getErrorMessage } from "../services/api";

interface Props { onLogout: () => void; }
interface Appointment { _id: string; date: string; time: string; reason: string; status: string; active: boolean; }
interface Profile { name: string; email: string; }
type Page = "overview" | "book" | "appointments" | "profile";
type Filter = "All" | "Upcoming" | "Past" | "Cancelled";

const todayISO = () => {
  const d = new Date(); const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const prettyDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const prettyTime = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};
const isCancelled = (a: Appointment) => !a.active || a.status.toLowerCase() === "cancelled";
const isUpcoming = (a: Appointment) => !isCancelled(a) && a.date >= todayISO();

export default function Dashboard({ onLogout }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [slots, setSlots] = useState<string[]>([]);
  const [date, setDate] = useState(""); const [time, setTime] = useState("");
  const [reason, setReason] = useState("General consultation");
  const [page, setPage] = useState<Page>("overview"); const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState(""); const [message, setMessage] = useState("");
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true); const [editId, setEditId] = useState<string | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);

  async function getProfile() {
    try { const r = await api.get("/auth/profile"); setProfile(r.data.data); }
    catch (e) { setError(getErrorMessage(e)); }
  }
  async function getAppointments() {
    try { const r = await api.get("/appointments"); setAppointments(Array.isArray(r.data.data) ? r.data.data : []); }
    catch (e) { setError(getErrorMessage(e)); }
  }
  async function refresh() {
    setLoadingData(true);
    await Promise.all([getProfile(), getAppointments()]);
    setLoadingData(false);
  }
  async function getSlots(selectedDate: string, keepTime = "") {
    if (!selectedDate) { setSlots([]); return; }
    setSlotsLoading(true);
    try {
      const r = await api.get(`/appointments/available-slots?date=${selectedDate}`);
      const available: string[] = r.data.availableSlots || [];
      setSlots(keepTime && !available.includes(keepTime) ? [...available, keepTime].sort() : available);
    } catch (e) { setError(getErrorMessage(e)); setSlots([]); }
    finally { setSlotsLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);

  const sorted = useMemo(() => [...appointments].sort((a,b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)), [appointments]);
  const upcoming = sorted.filter(isUpcoming);
  const past = sorted.filter(a => !isCancelled(a) && a.date < todayISO());
  const filtered = sorted.filter(a => {
    const matches = filter === "All" || (filter === "Upcoming" && isUpcoming(a)) || (filter === "Past" && !isCancelled(a) && a.date < todayISO()) || (filter === "Cancelled" && isCancelled(a));
    return matches && `${a.reason} ${a.date} ${a.status}`.toLowerCase().includes(search.toLowerCase());
  });
  const firstName = profile?.name?.trim().split(/\s+/)[0] || "there";

  function openBooking() { setEditId(null); setDate(""); setTime(""); setSlots([]); setReason("General consultation"); setMessage(""); setError(""); setPage("book"); }
  async function handleBooking(e: FormEvent) {
    e.preventDefault(); setMessage(""); setError(""); setLoading(true);
    try {
      if (editId) {
        await api.put(`/appointments/${editId}`, { date, time, reason });
        setMessage("Your appointment has been rescheduled.");
      } else {
        await api.post("/appointments", { date, time, reason });
        setMessage("Your appointment has been booked.");
      }
      setDate(""); setTime(""); setSlots([]); setEditId(null);
      await getAppointments(); setPage("appointments");
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  }
  async function handleCancel(id: string) {
    if (!window.confirm("Cancel this appointment?")) return;
    setError(""); setMessage("");
    try { await api.patch(`/appointments/${id}/cancel`); setMessage("Appointment cancelled."); await getAppointments(); }
    catch (e) { setError(getErrorMessage(e)); }
  }
  function handleEdit(a: Appointment) {
    setEditId(a._id); setDate(a.date); setTime(a.time); setReason(a.reason);
    setMessage(""); setError(""); setPage("book"); void getSlots(a.date, a.time);
  }
  const nav = [
    { id: "overview" as Page, icon: "⌂", label: "Overview" },
    { id: "book" as Page, icon: "＋", label: "Book appointment" },
    { id: "appointments" as Page, icon: "▤", label: "My appointments" },
    { id: "profile" as Page, icon: "○", label: "My profile" }
  ];
  const title: Record<Page,string> = { overview: "Your space", book: editId ? "Reschedule appointment" : "Book an appointment", appointments: "My appointments", profile: "Your profile" };

  function appointmentCard(a: Appointment) {
    const cancelledState = isCancelled(a);
    return <article className="appointment-card" key={a._id}>
      <div className="appointment-date-block"><span>{new Date(`${a.date}T00:00:00`).toLocaleDateString(undefined,{month:"short"})}</span><strong>{new Date(`${a.date}T00:00:00`).getDate()}</strong><small>{new Date(`${a.date}T00:00:00`).toLocaleDateString(undefined,{weekday:"short"})}</small></div>
      <div className="appointment-main"><div className="appointment-title-row"><h3>{a.reason || "Appointment"}</h3><span className={`status-pill ${cancelledState ? "status-cancelled" : a.status.toLowerCase() === "completed" ? "status-completed" : a.status.toLowerCase() === "confirmed" ? "status-confirmed" : "status-pending"}`}>{cancelledState ? "Cancelled" : a.status}</span></div><p>{prettyDate(a.date)} <span>·</span> {prettyTime(a.time)}</p>
      {!cancelledState && a.date >= todayISO() && <div className="card-actions"><button className="quiet-button" onClick={() => handleEdit(a)}>Reschedule</button><button className="quiet-button danger-text" onClick={() => void handleCancel(a._id)}>Cancel</button></div>}</div>
    </article>;
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <button className="sidebar-brand" onClick={() => setPage("overview")}><span className="brand-mark">B</span><span>BookEase<small>APPOINTMENT CARE</small></span></button>
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {nav.map(item => <button key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => { setPage(item.id); setMessage(""); setError(""); }}><span className="nav-icon">{item.icon}</span>{item.label}{item.id === "appointments" && upcoming.length > 0 && <span className="nav-count">{upcoming.length}</span>}</button>)}
      </nav>
      <div className="sidebar-bottom"><div className="help-card"><span>✦</span><strong>A little more organized.</strong><p>Your schedule, all in one place.</p></div><button className="logout-button" onClick={onLogout}><span>↪</span> Sign out</button></div>
    </aside>
    <div className="main-column">
      <header className="topbar"><div className="breadcrumb">BookEase <span>/</span> <strong>{title[page]}</strong></div><div className="topbar-user"><div className="avatar">{(profile?.name || "U").charAt(0).toUpperCase()}</div><div><strong>{profile?.name || "Your account"}</strong><small>Personal account</small></div></div></header>
      <main className="page-content">
        <div className="page-heading"><div><span className="eyebrow">BOOKEASE / {page.toUpperCase()}</span><h1>{page === "overview" ? `Hello, ${firstName}.` : title[page]}</h1><p>{page === "overview" ? "Here’s what’s happening with your schedule." : page === "book" ? "Choose a date and time that works for you." : page === "appointments" ? "Keep track of the appointments you’ve made." : "Your account details at a glance."}</p></div>{page !== "book" && <button className="primary-button heading-button" onClick={openBooking}>＋ <span>New appointment</span></button>}</div>

        {(message || error) && <div className={`notice ${error ? "notice-error" : "notice-success"}`} role="status"><span>{error ? "!" : "✓"}</span>{error || message}<button onClick={() => {setMessage("");setError("");}} aria-label="Dismiss message">×</button></div>}

        {page === "overview" && <>
          <section className="welcome-banner"><div><span className="eyebrow light">YOUR PERSONAL SCHEDULE</span><h2>Make room for<br/><em>what matters.</em></h2><p>All your appointments, thoughtfully organized.</p><button className="banner-button" onClick={openBooking}>Book an appointment <span>→</span></button></div><div className="banner-art"><div className="art-circle"><span>✦</span><div className="art-calendar"><b>YOUR DAY</b><strong>✧</strong><small>One thing at a time.</small></div></div><span className="art-dot dot-a"></span><span className="art-dot dot-b"></span></div></section>
          <section className="stats-grid">
            <div className="stat-card"><div className="stat-icon peach-icon">◷</div><div><span>Upcoming</span><strong>{upcoming.length}</strong><small>Appointments ahead</small></div></div>
            <div className="stat-card"><div className="stat-icon rose-icon">✓</div><div><span>Completed</span><strong>{past.length}</strong><small>Past appointments</small></div></div>
            <div className="stat-card"><div className="stat-icon cream-icon">▤</div><div><span>Total booked</span><strong>{appointments.length}</strong><small>All-time records</small></div></div>
          </section>
          <section className="content-panel upcoming-panel"><div className="section-heading"><div><span className="eyebrow">COMING UP</span><h2>Your next appointments</h2></div><button className="link-button" onClick={() => setPage("appointments")}>View all <span>→</span></button></div>
            {loadingData ? <div className="empty-state"><div className="loader"></div><p>Loading your schedule…</p></div> : upcoming.length ? <div className="appointment-list">{upcoming.slice(0,3).map(appointmentCard)}</div> : <div className="empty-state"><div className="empty-icon">✦</div><h3>Your calendar has room.</h3><p>When you book an appointment, it’ll appear here.</p><button className="secondary-button" onClick={openBooking}>Book your first appointment</button></div>}
          </section>
        </>}

        {page === "book" && <section className="content-panel booking-panel"><div className="section-heading"><div><span className="eyebrow">MAKE IT OFFICIAL</span><h2>{editId ? "Find a new time" : "Plan your visit"}</h2><p className="section-subtitle">Select your preferred date, then choose an available time.</p></div><span className="step-badge">STEP 01 / 01</span></div>
          <form onSubmit={handleBooking} className="booking-form">
            <div className="form-field"><label htmlFor="appointment-date">Appointment date</label><input id="appointment-date" type="date" min={todayISO()} value={date} onChange={e => {setDate(e.target.value);setTime("");void getSlots(e.target.value);}} required/><small>Choose today or a future date.</small></div>
            <div className="form-field"><div className="field-label-row"><label>Available time</label>{date && <span>{slots.length} {slots.length === 1 ? "slot" : "slots"}</span>}</div>
              {!date ? <div className="slot-placeholder">Choose a date first to see available times.</div> : slotsLoading ? <div className="slot-placeholder"><span className="loader small-loader"></span> Checking availability…</div> : slots.length ? <div className="time-grid">{slots.map(slot => <button type="button" key={slot} className={`time-slot ${time === slot ? "selected" : ""}`} onClick={() => setTime(slot)}>{prettyTime(slot)}</button>)}</div> : <div className="slot-placeholder">No available times for this date. Please choose another day.</div>}
              {date && <small>Times are shown in your local time zone.</small>}
            </div>
            <div className="form-field"><label htmlFor="appointment-reason">Reason for appointment</label><textarea id="appointment-reason" rows={3} maxLength={180} value={reason} onChange={e => setReason(e.target.value)} placeholder="A short note about your appointment" required/><small>{reason.length}/180 characters</small></div>
            <div className="booking-footer"><p><span>✦</span> You can reschedule or cancel later.</p><div>{editId && <button type="button" className="secondary-button" onClick={() => {setEditId(null);setDate("");setTime("");setSlots([]);setPage("appointments");}}>Discard</button>}<button className="primary-button" disabled={loading || !time || slotsLoading}>{loading ? "Saving…" : editId ? "Save new time" : "Confirm appointment"} <span>→</span></button></div></div>
          </form>
        </section>}

        {page === "appointments" && <section className="content-panel"><div className="section-heading"><div><span className="eyebrow">YOUR HISTORY</span><h2>Every appointment, in one place.</h2></div><span className="total-label">{appointments.length} TOTAL</span></div>
          <div className="list-toolbar"><div className="filter-tabs">{(["All","Upcoming","Past","Cancelled"] as Filter[]).map(f => <button key={f} className={filter === f ? "filter-active" : ""} onClick={() => setFilter(f)}>{f}{f === "Upcoming" ? ` (${upcoming.length})` : ""}</button>)}</div><input className="search-input" aria-label="Search appointments" placeholder="Search appointments…" value={search} onChange={e => setSearch(e.target.value)}/></div>
          {loadingData ? <div className="empty-state"><div className="loader"></div><p>Loading appointments…</p></div> : filtered.length ? <div className="appointment-list">{filtered.map(appointmentCard)}</div> : <div className="empty-state"><div className="empty-icon">⌕</div><h3>No appointments found.</h3><p>{search ? "Try a different search term or filter." : "There’s nothing in this section just yet."}</p>{!search && <button className="secondary-button" onClick={openBooking}>Book an appointment</button>}</div>}
        </section>}

        {page === "profile" && <section className="content-panel profile-panel"><div className="profile-hero"><div className="profile-avatar">{(profile?.name || "U").charAt(0).toUpperCase()}</div><div><span className="eyebrow">BOOKEASE MEMBER</span><h2>{profile?.name || "Your account"}</h2><p>{profile?.email || " "}</p></div></div><div className="profile-details"><div><span>FULL NAME</span><strong>{profile?.name || "—"}</strong></div><div><span>EMAIL ADDRESS</span><strong>{profile?.email || "—"}</strong></div><div><span>ACCOUNT TYPE</span><strong>Personal account</strong></div></div><div className="profile-note"><span>✦</span><p>Your profile information is securely associated with your BookEase account.</p></div><button className="secondary-button signout-profile" onClick={onLogout}>Sign out of BookEase</button></section>}
        <footer className="page-footer"><span>© {new Date().getFullYear()} BookEase</span><span>Thoughtful scheduling, made simple. <b>✦</b></span></footer>
      </main>
    </div>
  </div>;
}
