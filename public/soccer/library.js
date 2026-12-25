// Reuse this file's ?v= so a cached engine never pairs with a newer library.
const { advance, drawPitch } = await import(`./engine.js${new URL(import.meta.url).search}`);

const root = document.getElementById('soccer-library');
const catalog = JSON.parse(document.getElementById('soccer-catalog').textContent);
const get = selector => root.querySelector(selector);
const canvas = get('[data-pitch]');
const play = get('[data-play]');
const slider = get('#tactic-time');
const speed = get('[data-speed]');
const lanes = get('[data-lanes]');
const search = get('#tactic-search');
const category = get('#tactic-category');
let tactic, time = 0, playing = false, previousFrame = 0, frame = 0, scene = -1;

function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
}

function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    play.textContent = time >= tactic.duration ? 'Replay' : 'Play';
    play.setAttribute('aria-pressed', 'false');
}

function render() {
    drawPitch(canvas, tactic, time, { lanes: lanes.checked });
    slider.value = time;
    slider.setAttribute('aria-valuetext', `${time.toFixed(1)} of ${tactic.duration} seconds`);
    get('[data-clock]').textContent = `${time.toFixed(1)} / ${tactic.duration.toFixed(1)} s`;
    const nextScene = tactic.stages.findLastIndex(stage => time >= stage.time);
    if (nextScene !== scene) {
        scene = nextScene;
        get('[data-scene-title]').textContent = tactic.stages[scene].title;
        get('[data-scene-description]').textContent = tactic.stages[scene].description;
    }
    const phase = tactic.phases.findLastIndex(item => time >= item.time);
    get('[data-phases]').querySelectorAll('button').forEach((button, index) => {
        button.setAttribute('aria-pressed', String(index === phase));
    });
}

function seek(value) {
    time = Math.max(0, Math.min(tactic.duration, value));
    pause();
    render();
}

function animate(now) {
    if (!playing) return;
    time = advance(time, (now - previousFrame) / 1000, Number(speed.value), tactic.duration);
    previousFrame = now;
    render();
    if (time >= tactic.duration) pause();
    else frame = requestAnimationFrame(animate);
}

function statusLabel(status) {
    return (status || 'completed') === 'completed' ? 'Completed' : 'In development';
}

function statusBadge(status) {
    const key = status || 'completed';
    const pill = node('span', undefined, 'fb-status');
    pill.dataset.status = key;
    const dot = node('i', undefined, 'fb-status-dot');
    dot.setAttribute('aria-hidden', 'true');
    pill.append(dot, document.createTextNode(statusLabel(key)));
    return pill;
}

function selectTactic(id) {
    tactic = catalog.tactics.find(item => item.id === id) || catalog.tactics[0];
    time = 0;
    scene = -1;
    pause();
    get('#tactic-title').textContent = tactic.title;
    get('[data-summary]').textContent = tactic.summary;
    get('[data-overview]').textContent = tactic.overview;
    get('[data-note]').textContent = tactic.note;
    get('[data-shape]').textContent = `${tactic.formation} SHAPE`;
    canvas.setAttribute('aria-label', `${tactic.title}. ${tactic.summary} Read the full passing sequence below for details.`);
    slider.max = tactic.duration;
    get('[data-tags]').replaceChildren(
        statusBadge(tactic.status),
        ...[tactic.format, tactic.formation, tactic.category].map(text => node('span', text))
    );
    get('[data-cues]').replaceChildren(...tactic.cues.map(cue => {
        const item = node('div', undefined, 'fb-cue');
        item.append(node('strong', cue.role), node('p', cue.text));
        return item;
    }));
    get('[data-phases]').replaceChildren(...tactic.phases.map(phase => {
        const button = node('button', phase.label, 'fb-button');
        button.type = 'button';
        button.addEventListener('click', () => seek(phase.time));
        return button;
    }));
    get('[data-sequence]').replaceChildren(...tactic.stages.map(stage => {
        const item = node('li');
        const button = node('button', undefined, 'fb-button fb-quiet');
        button.type = 'button';
        button.append(node('time', `${stage.time.toFixed(1)}s`), node('span', stage.title));
        button.addEventListener('click', () => seek(stage.time));
        item.append(button);
        return item;
    }));
    root.querySelectorAll('[data-id]').forEach(link => {
        link.setAttribute('aria-current', String(link.dataset.id === tactic.id));
    });
    render();
}

function filterLibrary() {
    const query = search.value.trim().toLowerCase();
    let count = 0;
    for (const item of catalog.tactics) {
        const text = [item.title, item.summary, item.format, item.formation, item.category, statusLabel(item.status), ...item.tags].join(' ').toLowerCase();
        const visible = (!category.value || item.category === category.value) && text.includes(query);
        root.querySelector(`[data-id="${item.id}"]`).hidden = !visible;
        if (visible) count++;
    }
    get('[data-empty]').hidden = count > 0;
    get('[data-count]').textContent = count;
    drawPreviews();
}

function drawPreviews() {
    for (const preview of root.querySelectorAll('[data-preview]')) {
        const item = catalog.tactics.find(entry => entry.id === preview.dataset.preview);
        if (preview.clientWidth) drawPitch(preview, item, 0, { thumbnail: true });
    }
}

function selectedHash() {
    try { return decodeURIComponent(location.hash.slice(1)); }
    catch { return ''; }
}

for (const name of [...new Set(catalog.tactics.map(item => item.category))].sort()) {
    const option = node('option', name);
    option.value = name;
    category.append(option);
}
play.addEventListener('click', () => {
    if (playing) return pause();
    if (time >= tactic.duration) time = 0;
    playing = true;
    play.textContent = 'Pause';
    play.setAttribute('aria-pressed', 'true');
    previousFrame = performance.now();
    frame = requestAnimationFrame(animate);
});
get('[data-restart]').addEventListener('click', () => seek(0));
slider.addEventListener('input', () => seek(Number(slider.value)));
lanes.addEventListener('change', render);
search.addEventListener('input', filterLibrary);
category.addEventListener('change', filterLibrary);
window.addEventListener('hashchange', () => selectTactic(selectedHash()));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
get('[data-share]').addEventListener('click', async () => {
    const url = new URL(root.dataset.sharePath, location.origin);
    url.hash = tactic.id;
    try {
        await navigator.clipboard.writeText(url.href);
        get('[data-share]').textContent = 'Copied';
        get('[data-feedback]').textContent = 'Tactic link copied.';
        setTimeout(() => { get('[data-share]').textContent = 'Copy link'; }, 1800);
    } catch {
        history.replaceState(null, '', url);
        get('[data-feedback]').textContent = 'The address bar now contains the tactic link. Copy it to share.';
        get('[data-share]').textContent = 'Copy address bar';
    }
});
const libraryToggle = get('[data-library-toggle]');
const libraryBody = get('[data-library-body]');
const compact = window.matchMedia('(max-width: 760px)');
function setLibraryOpen(open) {
    libraryToggle.setAttribute('aria-expanded', String(open));
    libraryBody.hidden = !open;
    if (open) drawPreviews();
}
libraryToggle.addEventListener('click', () => setLibraryOpen(libraryBody.hidden));
root.querySelectorAll('[data-id]').forEach(link => link.addEventListener('click', () => {
    if (compact.matches) setLibraryOpen(false);
}));
setLibraryOpen(!compact.matches);
selectTactic(selectedHash());
new ResizeObserver(() => { render(); drawPreviews(); }).observe(root);
