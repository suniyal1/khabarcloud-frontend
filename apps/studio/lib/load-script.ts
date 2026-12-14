const loaded = new Map<string, Promise<void>>();

/** Adds a third-party script once (Google Identity Services, Razorpay Checkout); a failed load can be retried. */
export function loadScript(src: string): Promise<void> {
  let p = loaded.get(src);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { loaded.delete(src); s.remove(); reject(new Error(`Could not load ${src}`)); };
      document.head.appendChild(s);
    });
    loaded.set(src, p);
  }
  return p;
}
