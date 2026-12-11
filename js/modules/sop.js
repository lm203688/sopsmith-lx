/* SOPSmith business module: process notes -> structured SOP documents.
   Flow: paste steps/notes (or write by hand) → Gemini BYOK structures the SOP
   (goal, prerequisites, numbered steps with owner + checkpoint, exception handling) →
   preview + edit → export Markdown/text → history in IndexedDB.
   v1 takes text input (screen recording transcription is out of scope), no team hosting.
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }.
   Manual and AI limits are soft (localStorage, resettable by clearing storage). */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'sop',
  title: 'SOP',
  order: 70,
  async init(ctx) {
    const api = makeSop(ctx.config, ctx);
    ctx.sop = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makeSop(config, ctx) {
  const cfg = config || {};
  const manualLimit = makeLimit({ prefix: cfg.limitPrefix || 'sopsmith_manual_', max: cfg.manualMax || 10 });
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'sopsmith_ai_', max: 20 });

  const SOP_PROMPT = 'You are a technical writer for small-business process documentation. Given raw notes, produce a structured SOP. Respond with JSON only: {"goal":"...","prerequisites":["..."],"steps":[{"title":"...","detail":"...","owner":"...","checkpoint":"..."}],"exceptions":["..."]}. Keep steps in the order given in the notes. JSON only.';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function nowIso() { return new Date().toISOString(); }
  function lines(text) { return String(text || '').split('\n').map((s) => s.trim()).filter(Boolean); }

  function stepsFrom(steps) {
    if (Array.isArray(steps)) {
      return steps.filter((s) => s && (s.title || s.detail))
        .map((s, i) => i + 1 + '. ' + (s.title || '') + (s.detail ? ' — ' + s.detail : '') +
          (s.owner ? ' [Owner: ' + s.owner + ']' : '') + (s.checkpoint ? ' [Check: ' + s.checkpoint + ']' : ''))
        .join('\n');
    }
    return String(steps || '');
  }

  function mockData(input) {
    const raw = lines(input.notes);
    const steps = (raw.length ? raw.slice(0, 6) : ['Open the tool', 'Complete the task', 'Confirm the result']).map((t, i) => ({
      title: t, detail: '', owner: input.owner || 'Owner', checkpoint: i === raw.length - 1 ? 'Result verified' : ''
    }));
    return {
      goal: (input.goal || 'Complete the process') + ' — ' + (input.title || 'process'),
      prerequisites: raw.length ? [] : ['Access to the tool', 'Current owner assigned'],
      steps,
      exceptions: ['If a step is blocked, log it and escalate to the owner.']
    };
  }

  async function list() {
    const rows = await ctx.db.getAll('sops');
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function add(rec) {
    if (!ctx.pro.isPro() && !manualLimit.canUse()) {
      return { ok: false, error: 'Manual SOP limit reached for this month (up to ' + manualLimit.max + '). Pro removes the limit.' };
    }
    rec = Object.assign({ source: 'manual', createdAt: nowIso(), updatedAt: nowIso() }, rec);
    rec.stepCount = rec.steps ? rec.steps.split('\n').filter(Boolean).length : 0;
    const id = await ctx.db.add('sops', rec);
    manualLimit.recordUsage();
    return { ok: true, id };
  }

  async function remove(id) { return ctx.db.remove('sops', id); }

  async function generate(input, opts) {
    opts = opts || {};
    if (!ctx.pro.isPro() && !aiLimit.canUse()) {
      return { ok: false, error: 'AI SOP limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit.' };
    }
    if (opts.mock) {
      aiLimit.recordUsage();
      return { ok: true, data: mockData(input) };
    }
    const key = (ctx.settings && ctx.settings.getKey()) || '';
    const inputText = SOP_PROMPT +
      '\n\nTitle: ' + (input.title || '') + '\nTeam: ' + (input.team || '') +
      '\nOwner: ' + (input.owner || '') + '\nAudience: ' + (input.audience || '') +
      '\nGoal: ' + (input.goal || '') + '\nRaw notes:\n' + (input.notes || '');
    const r = await ctx.gemini.extract(inputText, { apiKey: key, provider: 'gemini' });
    if (!r.ok) return r;
    const data = r.data || {};
    if (!data.goal || !Array.isArray(data.steps)) return { ok: false, error: 'Generation did not return a valid SOP. Try again.' };
    aiLimit.recordUsage();
    return { ok: true, data };
  }

  async function saveGenerated(input, data) {
    const stepsText = stepsFrom(data.steps);
    const rec = {
      title: input.title || '', team: input.team || '', owner: input.owner || '', audience: input.audience || '',
      notes: input.notes || '', goal: data.goal || '', prerequisites: lines(data.prerequisites).join('\n'),
      steps: stepsText, exceptions: lines(data.exceptions).join('\n'),
      stepCount: stepsText ? stepsText.split('\n').filter(Boolean).length : 0,
      source: 'ai', createdAt: nowIso(), updatedAt: nowIso()
    };
    const id = await ctx.db.add('sops', rec);
    return { ok: true, id };
  }

  function toMarkdown(rec) {
    const out = ['# SOP: ' + (rec.title || 'Untitled')];
    out.push('');
    if (rec.goal) { out.push('## Goal', rec.goal, ''); }
    if (rec.team || rec.owner) { out.push('## Owner', '**Team:** ' + (rec.team || '-') + ' | **Owner:** ' + (rec.owner || '-'), ''); }
    if (rec.prerequisites) { out.push('## Prerequisites', ...lines(rec.prerequisites).map((s) => '- ' + s), ''); }
    if (rec.steps) { out.push('## Steps', rec.steps, ''); }
    if (rec.exceptions) { out.push('## Exceptions', ...lines(rec.exceptions).map((s) => '- ' + s), ''); }
    return out.join('\n');
  }

  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function render(el) {
    el.innerHTML =
      '<div class="panel narrow">' +
        '<h2>SOP workbench</h2>' +
        '<div class="row between"><p class="muted small" data-x="limits"></p>' +
        '<button class="ghost" data-x="upgrade">Upgrade to Pro ($24)</button></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Process notes</h3>' +
        '<div class="grid2">' +
          '<label><span>SOP title</span><input data-x="title" placeholder="New customer onboarding" /></label>' +
          '<label><span>Team</span><input data-x="team" placeholder="Support" /></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label><span>Owner</span><input data-x="owner" placeholder="Jamie Chen" /></label>' +
          '<label><span>Audience</span><input data-x="audience" placeholder="New support hires" /></label>' +
        '</div>' +
        '<label><span>Goal</span><input data-x="goal" placeholder="Onboard a new customer in under one day" /></label>' +
        '<label><span>Notes (one step per line)</span><textarea data-x="notes" rows="6" placeholder="Collect billing details&#10;Create the workspace&#10;Invite the team&#10;Run the first call"></textarea></label>' +
        '<div class="row"><button class="primary" data-x="gen">Generate SOP</button>' +
        '<button class="ghost" data-x="saveManual">Save manual SOP</button>' +
        '<label class="inline"><input data-x="mock" type="checkbox" /> Mock (offline test)</label></div>' +
        '<p class="muted small" data-x="status">Paste raw notes, then Generate. AI uses your own key (Settings). We are not in the middle.</p>' +
      '</div>' +
      '<div class="panel narrow" data-x="previewBox" hidden>' +
        '<div class="row between"><h3 data-x="previewTitle">Preview</h3>' +
        '<div><button class="ghost" data-x="save">Save SOP</button>' +
        '<button class="ghost" data-x="copy">Copy</button>' +
        '<button class="ghost" data-x="exportOne">Export .md</button></div></div>' +
        '<pre data-x="preview" class="muted small"></pre>' +
      '</div>' +
      '<div class="panel narrow"><h3>Saved SOPs</h3>' +
        '<div class="row"><button class="ghost" data-x="exportAll">Export all as .md</button></div>' +
        '<div data-x="list"></div></div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const upgradeBtn = el.querySelector('[data-x="upgrade"]');
    if (upgradeBtn) upgradeBtn.addEventListener('click', () => ctx.pro && ctx.pro.openCheckout());
    let lastGen = null;
    const renderLimits = () => {
      q('limits').textContent = 'Free limits this month — manual: ' + manualLimit.remaining() + '/' + manualLimit.max +
        ' · AI: ' + aiLimit.remaining() + '/' + aiLimit.max + '.';
    };
    const readInput = () => ({
      title: q('title').value.trim(), team: q('team').value.trim(), owner: q('owner').value.trim(),
      audience: q('audience').value.trim(), goal: q('goal').value.trim(), notes: q('notes').value
    });
    const renderList = async () => {
      const rows = await list();
      const box = q('list');
      if (!rows.length) { box.innerHTML = '<p class="empty">No SOPs yet. Generate or save one above.</p>'; return; }
      box.innerHTML = '<div class="table-wrap"><table class="mini"><thead><tr>' +
        '<th>SOP</th><th>Team</th><th>Owner</th><th>Steps</th><th></th></tr></thead><tbody>' +
        rows.map((r) => '<tr><td>' + esc(r.title) + '</td><td>' + esc(r.team) + '</td><td>' + esc(r.owner) + '</td>' +
          '<td>' + (Number(r.stepCount) || 0) + '</td>' +
          '<td><button class="btn-inline danger" data-del="' + r.id + '">Delete</button></td></tr>').join('') +
        '</tbody></table></div>';
      box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Delete this SOP?')) return;
        await remove(Number(b.dataset.del)); renderList();
      }));
    };
    const showPreview = (title, text) => {
      q('previewBox').hidden = false;
      q('previewTitle').textContent = title;
      q('preview').textContent = text;
    };

    q('gen').addEventListener('click', async () => {
      const input = readInput();
      if (!input.notes.trim() && !input.title.trim()) { q('status').textContent = 'Enter a title or some notes first.'; return; }
      const mock = q('mock').checked;
      q('status').textContent = mock ? 'Generating (mock)...' : 'Generating…';
      const r = await generate(input, { mock });
      if (!r.ok) { q('status').textContent = r.error; return; }
      lastGen = { input, data: r.data };
      showPreview('Preview — ' + (input.title || 'SOP'), toMarkdown(Object.assign({}, input, {
        goal: r.data.goal, prerequisites: lines(r.data.prerequisites).join('\n'),
        steps: stepsFrom(r.data.steps), exceptions: lines(r.data.exceptions).join('\n')
      })));
      q('status').textContent = 'SOP ready. Save it or copy the Markdown.';
      renderLimits();
    });
    q('save').addEventListener('click', async () => {
      if (!lastGen) return;
      const res = await saveGenerated(lastGen.input, lastGen.data);
      if (!res.ok) { q('status').textContent = res.error; return; }
      q('status').textContent = 'SOP saved.';
      renderList();
    });
    q('saveManual').addEventListener('click', async () => {
      const input = readInput();
      if (!input.title.trim()) { q('status').textContent = 'Enter an SOP title first.'; return; }
      const rec = {
        title: input.title, team: input.team, owner: input.owner, audience: input.audience,
        notes: input.notes, goal: input.goal, prerequisites: '', steps: input.notes, exceptions: ''
      };
      const res = await add(rec);
      if (!res.ok) { q('status').textContent = res.error; return; }
      q('status').textContent = 'Manual SOP saved.';
      renderLimits(); renderList();
    });
    q('copy').addEventListener('click', () => {
      if (!lastGen) return;
      if (navigator.clipboard) navigator.clipboard.writeText(q('preview').textContent);
      q('status').textContent = 'Copied to clipboard.';
    });
    q('exportOne').addEventListener('click', () => {
      if (!lastGen) return;
      const safe = (lastGen.input.title || 'sop').replace(/[^\w-]+/g, '-').toLowerCase();
      download(safe + '.md', q('preview').textContent, 'text/markdown');
    });
    q('exportAll').addEventListener('click', async () => {
      const rows = await list();
      if (!rows.length) { q('status').textContent = 'No SOPs to export.'; return; }
      download('sopsmith-sops.md', rows.map(toMarkdown).join('\n\n---\n\n'), 'text/markdown');
      q('status').textContent = 'Exported ' + rows.length + ' SOPs.';
    });
    renderLimits();
    renderList();
  }

  return { list, add, remove, generate, saveGenerated, toMarkdown, render };
}
