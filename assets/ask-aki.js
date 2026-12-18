// Bump the ?v= on this import AND on both ask-aki tags in index.html whenever these files change,
// otherwise returning visitors run cached JS against new markup.
import { sendQuestion, precachedAnswer, validateConfig, isAllowedPublicUrl, isAutomatedBotAgent, MAX_ATTACHMENT_CHARS } from './ask-aki-transport.mjs?v=15';

const panel = document.getElementById('ask-aki');
const $ = id => document.getElementById(id);
const question = $('aki-question');
const scroll = $('aki-scroll');
const launcher = document.querySelector('.aki-launcher');
let config = { enabled: false };
let precached = null;
let loaded = false;
let configPromise;
let controller;
let sessionId;
let opener;
let attachment;
let humanVerified = false;
let lastSentAt = 0;
const MIN_SEND_INTERVAL_MS = 2200;
const conversationLog = [];
const CPU_WAIT_INSIGHTS = [
  {
    title: 'TurboServe · Pure C++ CPU Inference',
    text: 'TurboServe serves packed 1.58-bit ternary and .triune models directly on standard server CPUs — powering this live chat with zero GPUs.',
  },
  {
    title: 'OneNew DB · Lean Sovereign Memory',
    text: 'OneNew DB is engineered to be an order of magnitude leaner than conventional vector DBs — running HMAC-peppered 384-dim retrieval in 9.5 MiB of RAM on this host.',
  },
  {
    title: 'Maple 20B-A1B · Sparse MoE Efficiency',
    text: 'Maple 20B-A1B activates ~1B parameters per token inside a 5.7 GiB .triune pack, fitting model + 8K context into 6.11 GiB RAM on a 6-vCPU AMD EPYC.',
  },
  {
    title: 'ActPass · Governance Outside the Model',
    text: 'Prompt rules alone cannot stop prompt injection. ActPass intercepts consequential tool calls outside the LLM and seals every allow, deny, or approval into a hash-chained ledger.',
  },
  {
    title: 'TernaryForge & TraceVault',
    text: 'TernaryForge trains 1.58-bit models and TQ-LoRA adapters, while TraceVault binds every adapter to an exact frozen base digest and Ed25519 signature.',
  },
];
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';

for (const type of ['pointerdown', 'keydown', 'touchstart', 'click']) {
  window.addEventListener(type, event => {
    if (event.isTrusted !== false) humanVerified = true;
  }, { passive: true, capture: true });
}

async function extractText(file) {
  if (file.size > MAX_FILE_BYTES) throw new Error('Please attach a file of 10 MB or smaller.');
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    // ponytail: pdf.js is fetched from the CDN only when a PDF is attached; text layer only, no OCR for scanned PDFs.
    const pdfjs = await import(`${PDFJS}pdf.min.mjs`);
    pdfjs.GlobalWorkerOptions.workerSrc = `${PDFJS}pdf.worker.min.mjs`;
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const parts = [];
    for (let page = 1; page <= Math.min(pdf.numPages, 60) && parts.join('\n').length <= MAX_ATTACHMENT_CHARS; page++) {
      const content = await (await pdf.getPage(page)).getTextContent();
      parts.push(content.items.map(item => item.str).join(' '));
    }
    return parts.join('\n');
  }
  if (!file.type.startsWith('text/') && !/\.(txt|md|markdown|csv|json)$/i.test(file.name)) throw new Error('Please attach a PDF, text, Markdown, CSV, or JSON file.');
  return file.text();
}

function clearAttachment() { attachment = undefined; $('aki-attachment').hidden = true; $('aki-attachment').textContent = ''; }

async function attach(file) {
  if (!file || controller) return;
  try {
    const text = await extractText(file);
    if (!text.trim()) throw new Error('No readable text was found in that file. Scanned PDFs are not supported.');
    attachment = { name: file.name, text };
    const size = text.length > MAX_ATTACHMENT_CHARS ? `first ${MAX_ATTACHMENT_CHARS.toLocaleString()} characters` : `${text.length.toLocaleString()} characters`;
    $('aki-attachment').textContent = `Attached: ${file.name} (${size}). Sent with your next question.`;
    $('aki-attachment').hidden = false; notice(''); question.focus();
  } catch (error) {
    clearAttachment(); notice(error.message ?? 'Couldn’t read that file.');
  }
  $('aki-file').value = '';
}

function announce(text) { $('aki-announcement').textContent = text; }
function notice(text, retryQuestion) {
  const box = $('aki-notice');
  box.replaceChildren();
  box.hidden = !text;
  if (!text) return;
  box.append(document.createTextNode(text));
  if (retryQuestion) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Edit and try again';
    button.addEventListener('click', () => { question.value = retryQuestion; notice(''); updateControls(); question.focus(); });
    box.append(document.createElement('br'), button);
  }
}

function renderMessageText(container, rawText) {
  const text = String(rawText ?? '');
  container.replaceChildren();
  const tokenPattern = /(?:aki@onenew\.ai|\bhttps?:\/\/[^\s<>()[\]"'`]+|(?<![@/])\b(?:www\.)?(?:linkedin\.com\/in\/akigogikar|onenew\.ai|actpass\.org|mendelinfolabs\.com|akigogikar\.com)\/?(?=[.,;:!?\s)]|$))/gi;
  let cursor = 0;
  for (const match of text.matchAll(tokenPattern)) {
    const index = match.index ?? 0;
    if (index > cursor) container.append(document.createTextNode(text.slice(cursor, index)));
    const full = match[0];
    const trailing = full.match(/[.,;:!?]+$/)?.[0] ?? '';
    const candidate = trailing ? full.slice(0, -trailing.length) : full;
    const normalizedUrl = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
    if (candidate.toLowerCase() === 'aki@onenew.ai') {
      const a = document.createElement('a');
      a.href = 'mailto:aki@onenew.ai?subject=Follow-up%20from%20Ask%20Aki';
      a.textContent = candidate;
      container.append(a);
    } else if (isAllowedPublicUrl(normalizedUrl)) {
      const a = document.createElement('a');
      a.href = normalizedUrl;
      a.textContent = candidate.replace(/^https?:\/\//i, '').replace(/\/$/, '');
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      container.append(a);
    } else {
      container.append(document.createTextNode(candidate));
    }
    if (trailing) container.append(document.createTextNode(trailing));
    cursor = index + full.length;
  }
  if (cursor < text.length) container.append(document.createTextNode(text.slice(cursor)));
}

function buildBriefSummary() {
  const questions = conversationLog.slice(-4).map((entry, idx) => `${idx + 1}. ${entry.q.slice(0, 140)}`).join('\n');
  return [
    'Hi Aki,',
    '',
    'Following up from akigogikar.com (Ask Aki):',
    questions ? `\nTopics explored:\n${questions}\n` : '',
    'Organization / Role: ',
    'Primary use case or deployment boundary (VPC / on-prem / cloud): ',
    'Agent actions requiring human governance: ',
    '',
    'Best,',
  ].filter(Boolean).join('\n');
}

function syncNextStepsBar() {
  const bar = $('aki-next-steps');
  const emailLink = $('aki-email-brief');
  if (!bar || !emailLink) return;
  const hasCompletedTurn = conversationLog.length > 0;
  bar.hidden = !hasCompletedTurn;
  if (!hasCompletedTurn) return;
  const subject = encodeURIComponent('OneNew / ActPass Inquiry (via Ask Aki)');
  const body = encodeURIComponent(buildBriefSummary());
  emailLink.href = `mailto:aki@onenew.ai?subject=${subject}&body=${body}`;
}

// Every prompt here has a stored answer (assets/ask-aki-precached.json), so follow-up chips answer instantly.
// scripts/precache-ask-aki.mjs reads these prompts; rerun it after changing them.
const FOLLOW_UPS = {
  cpu: [
    { label: 'Deploy on our CPU servers', prompt: 'How can our organization pilot OneNew on our own sovereign CPU infrastructure?' },
    { label: 'Fully on-premises?', prompt: 'Can OneNew run fully on-premises with no data leaving our network?' },
    { label: 'What a pilot involves', prompt: 'What does a OneNew pilot involve?' },
  ],
  actpass: [
    { label: 'What is ActPass?', prompt: 'What is ActPass?' },
    { label: 'Pilot ActPass with our agents', prompt: 'How can we scope an ActPass governance pilot with Aki?' },
    { label: 'Before a first call', prompt: 'What does Aki need from us before a first call?' },
  ],
  pilot: [
    { label: 'Before a first call', prompt: 'What does Aki need from us before a first call?' },
    { label: 'What a pilot involves', prompt: 'What does a OneNew pilot involve?' },
    { label: 'OneNew DB sovereign memory', prompt: 'How does OneNew DB keep organizational retrieval isolated and avoid hallucinations?' },
  ],
  general: [
    { label: 'Govern AI agents (ActPass)', prompt: 'How does ActPass govern autonomous AI agents before consequential actions execute?' },
    { label: 'What is OneNew?', prompt: 'What is OneNew?' },
    { label: 'Scope a pilot with Aki', prompt: 'How can our organization pilot OneNew or ActPass and connect with Aki?' },
    { label: 'Fully on-premises?', prompt: 'Can OneNew run fully on-premises with no data leaving our network?' },
  ],
};

function suggestFollowUps(userQuestion) {
  const q = userQuestion.toLowerCase();
  const topic = /triune|maple|turboserve|ternary|1\.58|cpu|forge|vault|on-prem/.test(q) ? 'cpu'
    : /actpass|govern|agent|allow|deny|approval|passport|ledger/.test(q) ? 'actpass'
    : /pilot|demo|book|meet|time|connect|start|scope|call/.test(q) ? 'pilot' : 'general';
  const asked = new Set([userQuestion.trim(), ...conversationLog.map(turn => turn.q)]);
  const seen = new Set();
  return [...FOLLOW_UPS[topic], ...FOLLOW_UPS.general]
    .filter(item => !asked.has(item.prompt) && !seen.has(item.prompt) && seen.add(item.prompt))
    .slice(0, 2);
}

function renderFollowUps(row, userQuestion) {
  const items = suggestFollowUps(userQuestion);
  const wrap = document.createElement('div');
  wrap.className = 'aki-followups';
  wrap.setAttribute('aria-label', 'Suggested next questions');
  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aki-followup-chip';
    btn.textContent = `${item.label} →`;
    btn.addEventListener('click', () => submit(item.prompt));
    wrap.append(btn);
  }
  row.append(wrap);
}

function updateControls() {
  $('aki-send').disabled = !loaded || !question.value.trim() || Boolean(controller);
  $('aki-send').hidden = Boolean(controller);
  $('aki-stop').hidden = !controller;
  question.readOnly = Boolean(controller);
  $('aki-reset').hidden = !$('aki-messages').childElementCount;
}
async function loadConfig() {
  if (configPromise) return configPromise;
  configPromise = (async () => {
    try {
      const response = await fetch(new URL('./ask-aki-config.json', import.meta.url), { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('Unavailable');
      config = validateConfig(await response.json());
      precached = await fetch(new URL('./ask-aki-precached.json', import.meta.url), { credentials: 'omit', signal: AbortSignal.timeout(8000) })
        .then(r => (r.ok ? r.json() : null)).catch(() => null);
      $('aki-mode').textContent = config.enabled ? 'Live on OneNew · Maple 20B-A1B (CPU) + OneNew DB · Read-only' : 'Preview · Live chat is not connected';
    } catch {
      config = { enabled: false };
      $('aki-mode').textContent = 'Chat is currently unavailable';
      notice('Couldn’t connect to Ask Aki. Please email aki@onenew.ai or connect on LinkedIn.');
    } finally { loaded = true; updateControls(); }
  })();
  return configPromise;
}
function openPanel(triggerEl, initialPrompt) {
  opener = triggerEl;
  humanVerified = true;
  if (!panel.open) {
    panel.showModal();
    launcher.hidden = true;
    loadConfig();
  }
  if (initialPrompt) {
    if (controller) {
      controller.abort('replaced');
      controller = undefined;
      lastSentAt = 0;
    }
    submit(initialPrompt);
  } else {
    question.focus({ preventScroll: true });
  }
}
for (const trigger of document.querySelectorAll('[data-open-ask-aki]')) {
  trigger.addEventListener('click', event => openPanel(event.currentTarget));
}
for (const trigger of document.querySelectorAll('[data-ask-aki-prompt]')) {
  trigger.addEventListener('click', event => openPanel(event.currentTarget, event.currentTarget.dataset.askAkiPrompt));
}
launcher.hidden = false;
// An in-page trigger is only shown when the widget has successfully initialized.
document.documentElement.classList.add('aki-ready');
$('aki-close').addEventListener('click', () => panel.close());
panel.addEventListener('close', () => { launcher.hidden = false; opener?.focus({ preventScroll: true }); });

// Fallback light-dismiss for browsers without declarative <dialog closedby="any"> support (e.g., Safari)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const isOutside = event => {
    const r = panel.getBoundingClientRect();
    return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
  };
  let pressedOutside = false;
  panel.addEventListener('pointerdown', event => { pressedOutside = event.target === panel && isOutside(event); });
  panel.addEventListener('pointerup', event => { if (pressedOutside && event.target === panel && isOutside(event)) panel.close(); pressedOutside = false; });
}

function renderPendingState(container, statusText, insightIndex) {
  const insight = CPU_WAIT_INSIGHTS[insightIndex % CPU_WAIT_INSIGHTS.length];
  container.replaceChildren();
  const status = document.createElement('span');
  status.className = 'aki-pending-status';
  const dot = document.createElement('span');
  dot.className = 'aki-pending-dot';
  dot.setAttribute('aria-hidden', 'true');
  status.append(dot, document.createTextNode(statusText));

  const fact = document.createElement('span');
  fact.className = 'aki-pending-fact';
  const heading = document.createElement('strong');
  heading.textContent = insight.title;
  fact.append(heading, document.createTextNode(insight.text));

  container.append(status, fact);
}

function addMessage(role, text) {
  const row = document.createElement('article');
  row.className = `aki-message aki-message-${role}`;
  const label = document.createElement('span');
  label.className = 'aki-message-label';
  label.textContent = role === 'user' ? 'You' : 'Ask Aki';
  const body = document.createElement('p');
  body.className = 'aki-message-body';
  renderMessageText(body, text);
  row.append(label, body);
  $('aki-messages').append(row);
  return { row, body };
}
function renderSources(row, sources) {
  if (!sources.length) return;
  const links = document.createElement('div');
  links.className = 'aki-sources';
  links.setAttribute('aria-label', 'Sources for this answer');
  for (const source of sources) {
    const a = document.createElement('a');
    a.href = source.url; a.textContent = source.title; a.target = '_blank'; a.rel = 'noopener noreferrer';
    links.append(a);
  }
  row.append(links);
}
function toBottom() { scroll.scrollTop = scroll.scrollHeight; }
async function submit(message) {
  if (controller) return;
  const honeypot = $('aki-hp');
  if (honeypot?.value || isAutomatedBotAgent(navigator.userAgent) || !humanVerified) {
    notice('Ask Aki is reserved for human visitors. Automated crawlers can read /llms.txt instead.');
    return;
  }
  const now = Date.now();
  if (now - lastSentAt < MIN_SEND_INTERVAL_MS) {
    notice('Please wait a moment before sending another question.');
    return;
  }
  await loadConfig();
  if (controller) return;
  const text = message.trim();
  if (!text) return;
  if (!config.enabled) {
    question.value = text;
    notice('This preview isn’t connected to live chat. Nothing was sent. You can email Aki directly or connect on LinkedIn.');
    updateControls(); question.focus(); return;
  }
  lastSentAt = Date.now();
  sessionId ||= crypto.randomUUID();
  notice('');
  $('aki-welcome').hidden = true;
  const attached = attachment;
  clearAttachment();
  const stored = precachedAnswer(precached, text, attached);
  if (stored) {
    // Starter question: show the answer the live model already wrote for it. Nothing is sent to the server.
    addMessage('user', text);
    const reply = addMessage('assistant', '');
    renderMessageText(reply.body, stored.text);
    renderSources(reply.row, stored.sources);
    const note = document.createElement('p');
    note.className = 'aki-precached-note';
    note.textContent = `Prepared answer · written by Maple 20B-A1B${stored.generatedAt ? ` on ${stored.generatedAt}` : ''} · follow-ups are answered live`;
    reply.row.append(note);
    conversationLog.push({ q: text, a: stored.text });
    syncNextStepsBar(); renderFollowUps(reply.row, text);
    question.value = ''; updateControls(); toBottom(); announce(`Ask Aki replied: ${stored.text}`);
    return;
  }
  addMessage('user', attached ? `${text}\n📎 ${attached.name}` : text);
  const reply = addMessage('assistant', '');
  reply.row.classList.add('aki-message-pending');
  let insightIdx = Math.floor(Math.random() * CPU_WAIT_INSIGHTS.length);
  let pendingStatus = attached
    ? 'Reading your document & generating on CPU…'
    : 'Generating live on CPU (Maple 20B-A1B via TurboServe)…';
  renderPendingState(reply.body, pendingStatus, insightIdx);
  question.value = '';
  const active = new AbortController();
  controller = active;
  let partial = '';
  updateControls(); toBottom(); announce('Ask Aki is preparing an answer.');
  const startedWaitAt = Date.now();
  const withElapsed = label => {
    const secs = Math.max(1, Math.round((Date.now() - startedWaitAt) / 1000));
    return secs >= 2 ? `${label.replace(/…$/, '')} (${secs}s)…` : label;
  };
  const ticker = setInterval(() => {
    if (partial) { clearInterval(ticker); return; }
    insightIdx = (insightIdx + 1) % CPU_WAIT_INSIGHTS.length;
    renderPendingState(reply.body, withElapsed(pendingStatus), insightIdx);
  }, 3200);
  const slow = setTimeout(() => {
    if (!partial) {
      pendingStatus = 'Still generating on CPU — grounding in Aki’s public sources…';
      renderPendingState(reply.body, withElapsed(pendingStatus), insightIdx);
    }
  }, 9000);
  try {
    const result = await sendQuestion({ config, sessionId, message: text, attachment: attached, timeoutMs: attached ? 300000 : 150000, signal: active.signal, onUpdate: update => {
      const nearBottom = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 90;
      if (update.thinking && !update.text) {
        pendingStatus = 'Reasoning on CPU (TurboServe + OneNew DB)…';
        if (!partial) renderPendingState(reply.body, pendingStatus, insightIdx);
      } else if (update.text) {
        clearInterval(ticker);
        partial = update.text;
        renderMessageText(reply.body, partial);
        reply.row.classList.remove('aki-message-pending');
      }
      if (nearBottom) toBottom();
    }});
    clearInterval(ticker);
    renderMessageText(reply.body, result.text);
    renderSources(reply.row, result.sources);
    conversationLog.push({ q: text, a: result.text });
    syncNextStepsBar();
    if (!result.blocked) renderFollowUps(reply.row, text);
    toBottom();
    announce(`Ask Aki replied: ${result.text}`);
  } catch (error) {
    clearInterval(ticker);
    if (active.signal.reason === 'reset' || active.signal.reason === 'replaced') {
      if (!partial) reply.row.remove();
      return;
    }
    let message = active.signal.aborted ? 'Response stopped.' : error.name === 'TimeoutError' ? 'The answer took too long. Please try again or email Aki.' : error instanceof TypeError ? 'Couldn’t reach Ask Aki. Check your connection or email Aki.' : error.message;
    if (partial) { renderMessageText(reply.body, `${partial}\n\n[Response incomplete]`); }
    else reply.row.remove();
    notice(message, text); announce(message);
  } finally {
    clearInterval(ticker);
    clearTimeout(slow);
    reply.row.classList.remove('aki-message-pending');
    if (controller === active) { controller = undefined; updateControls(); }
  }
}
$('aki-form').addEventListener('submit', event => { event.preventDefault(); submit(question.value); });
question.addEventListener('input', updateControls);
question.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); submit(question.value); } });
for (const prompt of panel.querySelectorAll('[data-aki-question]')) prompt.addEventListener('click', () => submit(prompt.dataset.akiQuestion));
$('aki-stop').addEventListener('click', () => controller?.abort('stopped'));
$('aki-attach').addEventListener('click', () => { if (!controller) $('aki-file').click(); });
$('aki-file').addEventListener('change', event => attach(event.target.files?.[0]));
$('aki-copy-brief')?.addEventListener('click', async event => {
  const btn = event.currentTarget;
  try {
    await navigator.clipboard.writeText(buildBriefSummary());
    const original = btn.textContent;
    btn.textContent = 'Copied brief ✓';
    announce('Conversation brief copied to clipboard.');
    setTimeout(() => { btn.textContent = original; }, 2200);
  } catch {
    notice('Clipboard unavailable — use Email Brief to Aki instead.');
  }
});
$('aki-reset').addEventListener('click', () => {
  controller?.abort('reset'); controller = undefined; sessionId = undefined; clearAttachment();
  conversationLog.length = 0; syncNextStepsBar();
  $('aki-messages').replaceChildren(); $('aki-welcome').hidden = false;
  question.value = ''; notice(''); updateControls(); announce('New conversation started. Previous messages were cleared from this panel, not from the service.'); question.focus();
});
