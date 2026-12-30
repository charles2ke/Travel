/* Trip page actions: private booking references, printing and sharing. */
function bindBookingReferences(doc = document, storage) {
  const inputs = Array.from(doc.querySelectorAll('.booking-ref'));
  if (!inputs.length) return;
  const tripKey = `trip-refs:${window.location.pathname.split('/').pop().replace(/\.html$/, '')}`;
  let saved = {};
  let warning;
  const warn = () => {
    if (!warning) {
      warning = doc.createElement('p');
      warning.className = 'muted screen-only';
      warning.setAttribute('role', 'status');
      warning.textContent = 'Browser storage is unavailable or full. References you enter may not be saved for your next visit; keep a separate copy.';
      const table = doc.querySelector('#bookings table');
      if (table?.parentNode) table.parentNode.insertBefore(warning, table);
      else inputs[0].parentNode.insertBefore(warning, inputs[0].nextSibling);
    }
  };
  try {
    // Merely reading window.localStorage throws when the browser blocks storage.
    storage ||= window.localStorage;
    const stored = storage.getItem(tripKey);
    if (stored) {
      try {
        saved = JSON.parse(stored) || {};
      } catch {
        saved = {};
      }
    }
  } catch {
    saved = {};
    warn();
  }
  inputs.forEach((input) => {
    const booking = input.dataset.booking;
    const bookingKey = `${tripKey}:${booking}`;
    let savedIndependently;
    try {
      savedIndependently = storage?.getItem(bookingKey);
    } catch {
      warn();
    }
    if (typeof savedIndependently === 'string') input.value = savedIndependently;
    else if (typeof saved[booking] === 'string') input.value = saved[booking];

    input.addEventListener('input', () => {
      if (!booking) return;
      if (input.value === '') {
        try {
          storage.setItem(bookingKey, '');
        } catch {
          warn();
        }
        return;
      }
      try {
        storage.setItem(bookingKey, input.value);
      } catch {
        warn();
      }
    });
  });
}

async function shareTrip(status, nav = navigator) {
  const url = window.location.href.split('#')[0];
  try {
    if (nav.share) {
      await nav.share({ title: document.title, url });
      return;
    }
    await nav.clipboard.writeText(url);
    status.textContent = 'Link copied.';
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = `Copy this link: ${url}`;
  }
}

bindBookingReferences();
const printButton = document.getElementById('printTrip');
if (printButton) printButton.addEventListener('click', () => window.print());
const shareButton = document.getElementById('shareTrip');
if (shareButton) shareButton.addEventListener('click', () => shareTrip(document.getElementById('shareStatus')));

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { bindBookingReferences, shareTrip };
}
