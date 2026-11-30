// "Save image": the way to the page's card, as a picture to save and post. In the page's HTML it's a plain link to the
// image with `download`, so it works with no script and a reader of the text alone gets the address. With script, a tap
// shows the image over the page first (ImagePreview.jsx), where it's saved or its page's link is copied. The preview's
// code loads in idle time after the page paints, or on the first tap.
//
// The page has one, in the icon bar. It hands over the card of what's on the screen: the grid's with nobody picked, the
// picks' once a school is, and its words say which to a screen reader.
// The pattern is Putting Up Numbers' (its specs/rules/every-page.md, "The shareable image"), with the og card for the image.
import { useEffect, useState } from 'react';
import { imageOf, imageFile, imageSubject } from '../lib/share.js';

let previewModule = null;
let previewLoading = null;
const loadPreview = () =>
  (previewLoading ??= import('./ImagePreview.jsx').then((m) => {
    previewModule = m.ImagePreview;
    return m.ImagePreview;
  }));

// the width useIsMobile and the finder's sheet go by
const isPhone = () => window.matchMedia('(max-width: 640px)').matches;

/** `save image`: the preview opened, the image saved, the page's link copied, with the image's schools. `from` is the
 * icon bar's, as the share event's is */
export const trackImage = (step, q) => window.dhAnalytics?.track('save image', { step, from: 'icons', s: q.s.join(',') || null });

/** a small picture, in the stroke of the icon bar's share icon */
const Picture = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1.75" y="2.5" width="12.5" height="11" rx="1.75" />
    <circle cx="5.6" cy="6.4" r="1.1" fill="currentColor" stroke="none" />
    <path d="M2.2 12.1 6.5 8.6 9.2 10.8 11.1 9.4 13.8 11.7" />
  </svg>
);

/** the button. `q` is the selection on the screen, which the image is of (`{ s: [] }` for the grid) */
export function SaveImage({ q }) {
  const [open, setOpen] = useState(false);
  const [Preview, setPreview] = useState(() => previewModule);
  const [opener, setOpener] = useState(null);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 1500));
    idle(() => loadPreview().catch(() => {}));
  }, []);
  const href = imageOf(q);
  const show = (e) => {
    // a click that asks for a new tab or a download is the plain link's
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpener(e.currentTarget);
    setPhone(isPhone());
    setOpen(true);
    trackImage('preview', q);
    if (!Preview) loadPreview().then((loaded) => setPreview(() => loaded));
  };
  return (
    // a click anywhere on the page clears the picks, and a click in the preview reaches this box through React's portal,
    // so nothing in here lets one go further
    <span className="save-image-box" onClick={(e) => e.stopPropagation()}>
      <a className={`save-image${open && !Preview ? ' loading' : ''}`} href={href} download={imageFile(q)} onClick={show} aria-haspopup="dialog">
        <Picture />
        Save image
        <span className="sr-only">{` of ${imageSubject(q)}`}</span>
      </a>
      {Preview && <Preview open={open} onOpenChange={setOpen} q={q} opener={opener} phone={phone} />}
    </span>
  );
}
