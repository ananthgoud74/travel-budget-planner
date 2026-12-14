'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MODES, FOOD, DIETS, STAY, ACTIVITIES, estimate, inr } from '@/lib/pricing';

const STEPS = ['Destination', 'Days', 'Activities', 'Transport', 'Food and stay'];
const init = { origin: '', destination: '', days: 3, travelers: 1, activities: ['sightseeing'], mode: 'DRIVE', food: 'local', diet: 'No preference', stay: 'mid' };

function Auth() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [signup, setSignup] = useState(false), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg('');
    const { data, error } = signup ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg(error.message); else if (signup && !data.session) setMsg('Check your email to confirm your account, then sign in.');
  }
  return (
    <form className="card" onSubmit={submit} style={{ maxWidth: 420 }}>
      <h2>{signup ? 'Create your account' : 'Sign in'}</h2>
      <p className="sub">Your trips are saved to your account.</p>
      <label htmlFor="em">Email</label><input id="em" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
      <label htmlFor="pw">Password</label><input id="pw" type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} autoComplete={signup ? 'new-password' : 'current-password'} />
      {msg && <p className="err" role="alert">{msg}</p>}
      <div className="row"><button type="button" className="link" onClick={() => setSignup(!signup)}>{signup ? 'I have an account' : 'Create an account'}</button>
        <button className="go" disabled={busy}>{signup ? 'Sign up' : 'Sign in'}</button></div>
    </form>
  );
}

function Planner({ session }) {
  const [step, setStep] = useState(0), [f, setF] = useState(init), [res, setRes] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [hist, setHist] = useState([]);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const loadHist = async () => { const { data } = await supabase.from('trips').select('id,origin,destination,inputs,result,created_at').order('created_at', { ascending: false }).limit(8); setHist(data || []); };
  useEffect(() => { loadHist(); }, []);

  const live = estimate({ ...f, distanceKm: res?.route.distanceKm ?? 0 });
  const canNext = [f.origin.trim() && f.destination.trim(), f.days >= 1 && f.travelers >= 1, true, true, true][step];

  async function submit() {
    setBusy(true); setErr('');
    const r = await fetch('/api/estimate', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(f) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setErr(j.error || 'Something went wrong. Try again.');
    setRes(j); setStep(5); loadHist();
  }
  const reuse = t => { setF(t.inputs); setRes(t.result); setStep(5); };
  const toggle = a => set('activities', f.activities.includes(a) ? f.activities.filter(x => x !== a) : [...f.activities, a]);
  const Pick = ({ name, items, type = 'radio', checked, onPick }) => (
    <div className="opts" role={type === 'radio' ? 'radiogroup' : 'group'}>
      {Object.entries(items).map(([k, [label, price]]) => (
        <label className="opt" key={k}><input type={type} name={name} checked={checked(k)} onChange={() => onPick(k)} />{label}{price ? <small>{inr(price)}</small> : null}</label>
      ))}
    </div>
  );

  const view = res && step === 5;
  return (
    <div className="layout">
      <section className="card">
        {!view && <ol className="route" aria-label="Progress">{STEPS.map((s, i) => <li key={s} className={i < step ? 'on' : i === step ? 'now' : ''} aria-current={i === step ? 'step' : undefined}>{s}</li>)}</ol>}
        {step === 0 && <><h2>Where are you going?</h2><p className="sub">We use these to find the route on Google Maps.</p>
          <label htmlFor="o">Starting from</label><input id="o" value={f.origin} onChange={e => set('origin', e.target.value)} placeholder="Vijayawada, Andhra Pradesh" />
          <label htmlFor="d">Destination</label><input id="d" value={f.destination} onChange={e => set('destination', e.target.value)} placeholder="Visakhapatnam" /></>}
        {step === 1 && <><h2>How long is the trip?</h2><p className="sub">Stay costs count nights, so a 3-day trip is 2 nights.</p>
          <label htmlFor="n">Days</label><input id="n" type="number" min="1" max="60" value={f.days} onChange={e => set('days', +e.target.value)} />
          <label htmlFor="t">Travelers</label><input id="t" type="number" min="1" max="20" value={f.travelers} onChange={e => set('travelers', +e.target.value)} /></>}
        {step === 2 && <><h2>What do you want to do?</h2><p className="sub">Prices are per person.</p>
          <Pick name="act" type="checkbox" items={ACTIVITIES} checked={k => f.activities.includes(k)} onPick={toggle} /></>}
        {step === 3 && <><h2>How will you get there?</h2><p className="sub">Price shown is per km. Car and motorbike costs are split across the group.</p>
          <Pick name="mode" items={MODES} checked={k => f.mode === k} onPick={k => set('mode', k)} /></>}
        {step === 4 && <><h2>Food and stay</h2><p className="sub">Food is per person per day. Stay is per room per night.</p>
          <Pick name="food" items={FOOD} checked={k => f.food === k} onPick={k => set('food', k)} />
          <label htmlFor="diet">Dietary preference</label><select id="diet" value={f.diet} onChange={e => set('diet', e.target.value)}>{DIETS.map(d => <option key={d}>{d}</option>)}</select>
          <label>Where will you stay?</label><Pick name="stay" items={STAY} checked={k => f.stay === k} onPick={k => set('stay', k)} /></>}
        {view && <><h2>{f.origin} to {f.destination}</h2>
          <div className="facts"><div><b>{res.route.distanceText || `${res.route.distanceKm} km`}</b>distance</div><div><b>{res.route.durationText || `${Math.round(res.route.seconds / 60)} min`}</b>by {MODES[f.mode][0].toLowerCase()}</div><div><b>{f.days} days</b>{f.travelers} traveler{f.travelers > 1 ? 's' : ''}</div></div>
          <p className="sub">Estimated total for your trip</p><div className="total">{inr(res.total)}</div>
          <dl>{Object.entries(res.lines).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{inr(v)}</dd></div>)}</dl>
          <p className="sub" style={{ marginTop: 16 }}>Estimates use average prices and live route data. Fares and prices vary by season.</p>
          <div className="row"><button onClick={() => { setStep(0); setRes(null); setF(init); }}>Plan another trip</button><button className="go" onClick={() => setStep(0)}>Edit this trip</button></div></>}
        {err && <p className="err" role="alert">{err}</p>}
        {!view && <div className="row"><button disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
          {step < 4 ? <button className="go" disabled={!canNext} onClick={() => setStep(step + 1)}>Next</button> : <button className="go" disabled={busy} onClick={submit}>{busy ? 'Finding your route…' : 'Get my estimate'}</button>}</div>}
      </section>
      {!view && <aside className="card" aria-live="polite"><h2>Running total</h2><p className="sub">Updates as you choose{res ? '' : '. Travel to the destination is added once we find your route.'}</p>
        <div className="total">{inr(live.total)}</div><dl>{Object.entries(live.lines).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{inr(v)}</dd></div>)}</dl></aside>}
      {hist.length > 0 && <div className="hist" style={{ gridColumn: '1/-1' }}><h2>Your saved trips</h2>{hist.map(t => <button key={t.id} onClick={() => reuse(t)}>{t.destination}, {inr(t.result.total)}</button>)}</div>}
    </div>
  );
}

export default function Home() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);
  return (
    <main>
      <header><h1>Wayfare</h1>{session && <button onClick={() => supabase.auth.signOut()}>Sign out</button>}</header>
      {session === undefined ? null : session ? <Planner session={session} /> : <><p className="sub">Plan a trip step by step and see what it will cost, with live route times from Google Maps.</p><Auth /></>}
    </main>
  );
}
