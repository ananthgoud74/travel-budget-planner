import './globals.css';
import { Bricolage_Grotesque } from 'next/font/google';
const f = Bricolage_Grotesque({ subsets: ['latin'], variable: '--f' });
export const metadata = { title: 'Wayfare: travel budget planner', description: 'Plan a trip step by step and get a cost estimate with live Google Maps route times.' };
export default function RootLayout({ children }) {
  return <html lang="en" className={f.variable}><body>{children}</body></html>;
}
