import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { estimate, MODES } from '@/lib/pricing';

const fail = (error, status) => NextResponse.json({ error }, { status });

export async function POST(req) {
  const token = (req.headers.get('authorization') || '').replace('Bearer ', '');
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return fail('Sign in to get an estimate.', 401);

  const b = await req.json().catch(() => ({}));
  if (!b.origin?.trim() || !b.destination?.trim() || !MODES[b.mode]) return fail('Enter a starting point, a destination and a transport mode.', 400);

  const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY,
      'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.localizedValues' },
    body: JSON.stringify({ origin: { address: b.origin }, destination: { address: b.destination }, travelMode: b.mode,
      ...(['DRIVE', 'TWO_WHEELER'].includes(b.mode) ? { routingPreference: 'TRAFFIC_AWARE' } : {}) }),
  });
  const data = await res.json();
  const route = data.routes?.[0];
  if (!res.ok || !route) return fail(`No ${MODES[b.mode][0].toLowerCase()} route found between those places. Try another mode or a more specific address.`, 422);

  const distanceKm = route.distanceMeters / 1000, seconds = parseInt(route.duration, 10);
  const result = { ...estimate({ ...b, distanceKm }), route: {
    distanceKm: Math.round(distanceKm * 10) / 10, seconds,
    distanceText: route.localizedValues?.distance?.text, durationText: route.localizedValues?.duration?.text } };

  await sb.from('trips').insert({ origin: b.origin, destination: b.destination, inputs: b, result });
  return NextResponse.json(result);
}
