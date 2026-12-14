/** Remounts on every navigation inside this route group, which replays the .kc-page-in entrance (globals.css). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="kc-page-in">{children}</div>;
}
