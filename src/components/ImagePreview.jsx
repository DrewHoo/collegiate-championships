// The preview of a card before it's saved, over the page: a sheet from the bottom on a phone (vaul, the finder's sheet,
// which closes on a swipe down), a box in the middle on a desktop (Radix's dialog). Both are Radix's dialog underneath,
// so each keeps the keyboard inside it, closes on Escape and on a tap behind it, and stops the page behind from scrolling.
// Under the image: "Save image", "Copy link" and the credit.
import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Drawer } from 'vaul';
import { SITE, ADDRESS, imageOf, imageAlt, imageFile, pageOf } from '../lib/share.js';
import { trackImage } from './SaveImage.jsx';

/** copies text where the browser will: the clipboard, else the old way through a selected box. False where neither works */
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {}
  const box = document.createElement('textarea');
  box.value = text;
  box.style.position = 'fixed';
  box.style.opacity = '0';
  document.body.append(box);
  box.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {}
  box.remove();
  return copied;
}

/** saves a file the browser already holds, as a link that downloads does */
function download(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  // after the browser has taken the address, which a click doesn't wait for
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/**
 * `q` is the selection the image is of, `from` which button opened it, `opener` that button, for the keyboard's place.
 * `phone` says which of the two it is, read by the button as it opens, so the one that's up stays up through a turn of the phone
 */
export function ImagePreview({ open, onOpenChange, q, from, opener, phone }) {
  const href = imageOf(q);
  const saveButton = useRef(null);
  const [copied, setCopied] = useState('no');

  // the image as a file, for a phone's share sheet: read as the preview opens, since a share has to follow its tap at once.
  // The browser has the image from the preview's own picture, so this asks the network for nothing more
  const file = useRef(null);
  useEffect(() => {
    if (!open) return;
    setCopied('no');
    let stale = false;
    fetch(href)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (blob && !stale) file.current = new File([blob], imageFile(q), { type: 'image/png' });
      })
      .catch(() => {});
    return () => {
      stale = true;
      file.current = null;
    };
  }, [open, href]);

  // a phone's share sheet with the file where the browser has one; anywhere else the link's own download, and where a
  // browser ignores `download`, the image opens as the plain link would
  const save = (e) => {
    trackImage('save', from, q);
    const shared = file.current;
    if (!shared || !window.matchMedia('(pointer: coarse)').matches || !navigator.canShare?.({ files: [shared] })) return;
    e.preventDefault();
    // a reader who shuts the share sheet has changed their mind. Any other refusal downloads the file instead
    navigator.share({ files: [shared] }).catch((refused) => {
      if (refused?.name !== 'AbortError') download(shared);
    });
  };
  // the address of the page the image is of, never the image's
  const copyLink = async () => {
    trackImage('copy link', from, q);
    setCopied((await copy(pageOf(q, location.origin))) ? 'yes' : 'failed');
  };

  // the keyboard's place goes to what the reader came to do, and back to the button that opened the preview
  const focus = {
    onOpenAutoFocus: (e) => {
      e.preventDefault();
      saveButton.current?.focus({ preventScroll: true });
    },
    onCloseAutoFocus: (e) => {
      e.preventDefault();
      opener?.focus({ preventScroll: true });
    },
  };
  const body = (Title, Close) => (
    <>
      <Title className="sr-only">Save image</Title>
      <Close className="preview-x" aria-label="Close">×</Close>
      <img className="preview-image" src={href} alt={imageAlt(q)} width={1200} height={630} draggable={false} />
      <div className="preview-actions">
        <a ref={saveButton} className="preview-button first" href={href} download={imageFile(q)} onClick={save}>
          Save image
        </a>
        <button type="button" className="preview-button second" onClick={copyLink}>
          {copied === 'yes' ? 'Copied' : copied === 'failed' ? 'Couldn’t copy' : 'Copy link'}
        </button>
      </div>
      {/* the thin rule is drawn, never a character, so the space before it is what keeps the two phrases apart for a
          screen reader and in a copy of the text */}
      <p className="preview-credit">
        {`Source: ${SITE} `}
        <span className="preview-rule" aria-hidden="true" />
        <span className="preview-address">{ADDRESS}</span>
      </p>
    </>
  );

  if (phone) {
    return (
      <Drawer.Root open={open} onOpenChange={onOpenChange}>
        <Drawer.Portal>
          <Drawer.Overlay className="preview-dim" />
          <Drawer.Content className="sheet preview-sheet" aria-describedby={undefined} {...focus}>
            {body(Drawer.Title, Drawer.Close)}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="preview-dim preview-fade" />
        <Dialog.Content className="preview-box" aria-describedby={undefined} {...focus}>
          {body(Dialog.Title, Dialog.Close)}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
