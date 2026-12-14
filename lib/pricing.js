// All rates are in INR. Edit here; the UI and the API both use this file.
export const CURRENCY = 'INR';
export const MODES = { DRIVE: ['Car', 9], TRANSIT: ['Public transit', 2.5], TWO_WHEELER: ['Motorbike', 3], BICYCLE: ['Bicycle', 0] }; // [label, cost per km]
export const FOOD = { street: ['Street food and cafes', 350], local: ['Local restaurants', 700], dining: ['Sit-down dining', 1500] };
export const DIETS = ['No preference', 'Vegetarian', 'Vegan', 'Halal'];
export const STAY = { hostel: ['Hostel or homestay', 800], mid: ['Mid-range hotel', 2500], premium: ['Premium hotel', 6500] };
export const ACTIVITIES = { sightseeing: ['Sightseeing', 400], culture: ['Museums and culture', 600], adventure: ['Adventure sports', 2500], wellness: ['Spa and wellness', 1800], nightlife: ['Nightlife', 1200], shopping: ['Shopping', 1500] };
const LOCAL_TRANSPORT_PER_DAY = 300;

export function estimate({ days, travelers, activities, mode, food, stay, distanceKm = 0 }) {
  const d = Math.max(1, +days || 1), t = Math.max(1, +travelers || 1);
  const rooms = Math.ceil(t / 2), perKm = MODES[mode]?.[1] ?? 0;
  const lines = {
    'Getting there and back': Math.round(distanceKm * 2 * perKm * (mode === 'DRIVE' || mode === 'TWO_WHEELER' ? 1 : t)),
    'Local transport': LOCAL_TRANSPORT_PER_DAY * d * t,
    'Stay': (STAY[stay]?.[1] ?? 0) * Math.max(0, d - 1) * rooms,
    'Food': (FOOD[food]?.[1] ?? 0) * d * t,
    'Activities': activities.reduce((s, a) => s + (ACTIVITIES[a]?.[1] ?? 0), 0) * t,
  };
  return { lines, total: Object.values(lines).reduce((a, b) => a + b, 0) };
}
export const inr = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(n);
