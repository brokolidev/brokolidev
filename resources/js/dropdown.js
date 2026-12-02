/**
 * Flux-style dropdown.
 *
 * Progressively enhances every native <select> on the page into a button + floating
 * menu that matches the Flux UI dropdown look (https://fluxui.dev/components/dropdown).
 * The native <select> stays in the DOM as the source of truth: picking an item sets
 * select.value and dispatches "input" + "change", so existing page scripts keep working.
 *
 * Opt out per element with <select data-native>.
 */

const CHEVRON = '<svg class="ui-dropdown-chevron" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clip-rule="evenodd"/></svg>';
const CHECK = '<svg class="ui-dropdown-check" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clip-rule="evenodd"/></svg>';

let uid = 0;
let openInstance = null;

function enhance(select) {
    if (select.dataset.dropdownReady || select.hasAttribute('data-native') || select.multiple) return;
    select.dataset.dropdownReady = 'true';

    const id = `ui-dropdown-${++uid}`;
    const wrapper = document.createElement('div');
    wrapper.className = 'ui-dropdown';
    for (const cls of select.classList) wrapper.classList.add(`ui-dropdown--${cls}`);

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.id = `${id}-trigger`;
    trigger.className = 'ui-dropdown-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', `${id}-menu`);
    trigger.innerHTML = `<span class="ui-dropdown-value"></span>${CHEVRON}`;

    const menu = document.createElement('div');
    menu.id = `${id}-menu`;
    menu.className = 'ui-dropdown-menu';
    menu.setAttribute('role', 'listbox');
    menu.tabIndex = -1;
    menu.hidden = true;

    // Accessible name: reuse the select's <label>(s).
    const labelIds = [...(select.labels || [])].map((label, i) => {
        if (!label.id) label.id = `${id}-label-${i}`;
        return label.id;
    });
    if (labelIds.length) {
        trigger.setAttribute('aria-labelledby', `${labelIds.join(' ')} ${trigger.id}`);
        menu.setAttribute('aria-labelledby', labelIds.join(' '));
    } else if (select.getAttribute('aria-label')) {
        trigger.setAttribute('aria-label', select.getAttribute('aria-label'));
    }

    select.parentNode.insertBefore(wrapper, select);
    wrapper.append(trigger, menu, select);
    select.classList.add('ui-dropdown-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    select.addEventListener('focus', () => trigger.focus());

    let active = -1;
    const items = () => [...menu.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];

    function sync() {
        const selected = select.options[select.selectedIndex];
        trigger.querySelector('.ui-dropdown-value').textContent = selected ? selected.text : '';
        for (const item of menu.querySelectorAll('[role="option"]')) {
            const isSelected = item.dataset.value === select.value;
            item.setAttribute('aria-selected', String(isSelected));
        }
        trigger.disabled = select.disabled;
    }

    function build() {
        menu.replaceChildren(...[...select.options].map((option, index) => {
            const item = document.createElement('div');
            item.id = `${id}-option-${index}`;
            item.className = 'ui-dropdown-item';
            item.setAttribute('role', 'option');
            item.dataset.value = option.value;
            if (option.disabled) item.setAttribute('aria-disabled', 'true');
            item.innerHTML = CHECK;
            const text = document.createElement('span');
            text.textContent = option.text;
            item.append(text);
            return item;
        }));
        sync();
    }

    function highlight(index) {
        const list = items();
        if (!list.length) return;
        active = (index + list.length) % list.length;
        list.forEach((item, i) => item.toggleAttribute('data-active', i === active));
        menu.setAttribute('aria-activedescendant', list[active].id);
        list[active].scrollIntoView({ block: 'nearest' });
    }

    function place() {
        wrapper.classList.remove('ui-dropdown--up');
        const rect = trigger.getBoundingClientRect();
        const below = window.innerHeight - rect.bottom;
        if (below < menu.offsetHeight + 12 && rect.top > below) wrapper.classList.add('ui-dropdown--up');
    }

    function open() {
        if (select.disabled) return;
        if (openInstance && openInstance !== api) openInstance.close(false);
        openInstance = api;
        menu.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        wrapper.classList.add('ui-dropdown--open');
        place();
        const list = items();
        highlight(Math.max(0, list.findIndex(item => item.dataset.value === select.value)));
        menu.focus({ preventScroll: true });
    }

    function close(focusTrigger = true) {
        if (menu.hidden) return;
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        wrapper.classList.remove('ui-dropdown--open');
        menu.removeAttribute('aria-activedescendant');
        if (openInstance === api) openInstance = null;
        if (focusTrigger) trigger.focus({ preventScroll: true });
    }

    function choose(item) {
        if (!item || item.getAttribute('aria-disabled') === 'true') return;
        const changed = select.value !== item.dataset.value;
        select.value = item.dataset.value;
        sync();
        close();
        if (changed) {
            select.dispatchEvent(new Event('input', { bubbles: true }));
            select.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    const api = { close, wrapper };

    trigger.addEventListener('click', event => {
        event.preventDefault();
        menu.hidden ? open() : close();
    });
    trigger.addEventListener('keydown', event => {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
            event.preventDefault();
            open();
        }
    });
    menu.addEventListener('keydown', event => {
        const list = items();
        switch (event.key) {
            case 'ArrowDown': event.preventDefault(); highlight(active + 1); break;
            case 'ArrowUp': event.preventDefault(); highlight(active - 1); break;
            case 'Home': event.preventDefault(); highlight(0); break;
            case 'End': event.preventDefault(); highlight(list.length - 1); break;
            case 'Enter':
            case ' ': event.preventDefault(); choose(list[active]); break;
            case 'Escape': event.preventDefault(); close(); break;
            case 'Tab': close(false); break;
            default:
                if (event.key.length === 1) {
                    const key = event.key.toLowerCase();
                    const start = active + 1;
                    const match = [...list.slice(start), ...list.slice(0, start)]
                        .find(item => item.textContent.trim().toLowerCase().startsWith(key));
                    if (match) highlight(list.indexOf(match));
                }
        }
    });
    menu.addEventListener('mousemove', event => {
        const item = event.target.closest('[role="option"]');
        if (item && !item.hasAttribute('data-active')) highlight(items().indexOf(item));
    });
    menu.addEventListener('click', event => choose(event.target.closest('[role="option"]')));

    // Keep the menu in step with script-driven changes to the native select.
    select.addEventListener('change', sync);
    new MutationObserver(build).observe(select, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled'] });

    build();
}

function enhanceAll(root = document) {
    root.querySelectorAll('select').forEach(enhance);
}

document.addEventListener('pointerdown', event => {
    if (openInstance && !openInstance.wrapper.contains(event.target)) openInstance.close(false);
});
window.addEventListener('resize', () => openInstance?.close(false));

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceAll());
else enhanceAll();

window.FluxDropdown = { enhance, enhanceAll };
