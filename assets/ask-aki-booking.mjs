export function setupBooking(config) {
  const el = id => document.getElementById(`aki-booking${id ? `-${id}` : ''}`);
  const panel = el('');
  const form = el('form');
  const slot = el('slot');
  const email = el('email');
  const consent = el('consent');
  const submit = el('submit');
  const status = el('status');
  const notice = el('result');
  const storageKey = `ask-aki:booking:${config.serverUrl}:${config.embedId}`;
  let confirmation;
  let confirmAttempted = false;
  let terminal = false;
  let busy = false;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (/^[0-9a-f-]{36}$/i.test(saved?.operationId) && /^[A-Za-z0-9_-]{43}$/.test(saved?.token)) {
      confirmation = saved;
      confirmAttempted = true;
      slot.disabled = email.disabled = consent.disabled = true;
      status.hidden = false;
      submit.textContent = 'Check approval and complete booking';
      notice.textContent = 'You have a meeting request in this tab.';
    }
  } catch {
    // The current tab can still use booking when browser storage is blocked.
  }
  const displayDate = new Intl.DateTimeFormat(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  });
  const messages = {
    approval_required: 'Your request is awaiting Aki’s approval. Check again before the confirmation expires.',
    booked: 'Your meeting is booked. Look for a calendar invitation.',
    conflict: 'That time is no longer available.',
    processing: 'Your confirmation is being processed.',
    unknown: 'We couldn’t verify the calendar result. Check status before making another request.',
    expired: 'This request expired. Reload the page to choose a new time.',
    offered: 'This request is ready for confirmation.',
    denied: 'This request could not be approved.',
    unavailable: 'This meeting request is unavailable.',
  };
  async function request(body) {
    const response = await fetch(`${config.serverUrl}/api/embed/${config.embedId}/ask-aki-booking`, {
      method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
      referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(60_000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (response.status === 409) return { state: 'conflict' };
    if (!response.ok) throw new Error('Booking unavailable');
    return response.json();
  }
  async function run(callback) {
    if (busy) return;
    busy = true;
    submit.disabled = status.disabled = true;
    try { await callback(); }
    catch {
      notice.textContent = confirmAttempted ? messages.unknown : messages.unavailable;
    } finally {
      busy = false;
      submit.disabled = terminal || (!confirmation && !slot.options.length);
      status.disabled = false;
      status.hidden = terminal || !confirmAttempted;
    }
  }
  async function checkOrConfirm(action) {
    const result = await request({ action, operationId: confirmation.operationId, token: confirmation.token });
    notice.textContent = messages[result.state] || messages.unavailable;
    if (result.state === 'approval_required') submit.textContent = 'Check approval and complete booking';
    if (['booked', 'conflict', 'expired', 'denied'].includes(result.state)) {
      terminal = true;
      try { sessionStorage.removeItem(storageKey); } catch {}
      if (result.state === 'booked') window.dispatchEvent(new Event('ask-aki-booking-confirmed'));
    }
  }
  panel.hidden = false;
  panel.addEventListener('toggle', () => {
    if (!panel.open || slot.options.length || confirmation) return;
    run(async () => {
      const { starts } = await request({ action: 'slots' });
      slot.replaceChildren(...starts.map(start => new Option(displayDate.format(new Date(start)), start)));
      notice.textContent = starts.length ? '' : 'There are currently no meeting times to request.';
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (terminal) return;
    return run(async () => {
      if (confirmation) {
        confirmAttempted = true;
        try {
          const { operationId, token } = confirmation;
          sessionStorage.setItem(storageKey, JSON.stringify({ operationId, token }));
        } catch {}
        await checkOrConfirm('confirm');
        return;
      }
      const offer = await request({ action: 'offer', start: slot.value, attendee: email.value, consent: consent.checked });
      if (!offer.token || !offer.operationId) {
        notice.textContent = messages[offer.state] || messages.unavailable;
        return;
      }
      confirmation = offer;
      slot.disabled = email.disabled = consent.disabled = true;
      notice.textContent = `Review: ${displayDate.format(new Date(offer.start))} with an invitation to ${email.value} if approved.`;
      submit.textContent = 'Confirm meeting request';
    });
  });
  status.addEventListener('click', () => {
    if (confirmAttempted && !terminal) return run(() => checkOrConfirm('status'));
  });
}
