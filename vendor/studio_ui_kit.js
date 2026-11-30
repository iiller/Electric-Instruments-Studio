/* Studio UI Kit — Offline Lucide SVG Icons + Pro-Audio Rotary Knob Web Component */
(() => {
  // 1. Official Lucide 1.75px-stroke SVG icon paths (offline, zero network)
  const ICONS = {
    'book-open': '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    'settings': '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    'play': '<polygon points="6 3 20 12 6 21 6 3"/>',
    'square': '<rect width="14" height="14" x="5" y="5" rx="2"/>',
    'mic': '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    'volume-2': '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
    'volume-x': '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
    'crosshair': '<circle cx="12" cy="12" r="10"/><line x1="22" x2="18" y1="12" y2="12"/><line x1="6" x2="2" y1="12" y2="12"/><line x1="12" x2="12" y1="6" y2="2"/><line x1="12" x2="12" y1="22" y2="18"/>',
    'ruler': '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
    'folder-open': '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
    'palette': '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    'pipette': '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
    'contrast': '<circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    'sliders': '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    'keyboard': '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
    'music': '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    'sparkles': '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>'
  };

  window.studioIcon = (name, size = 16) => {
    const body = ICONS[name] || '';
    return `<svg class="studio-svg-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  };

  // 2. Pro-Audio Hardware Rotary Knob Web Component (<studio-knob>)
  class StudioKnob extends HTMLElement {
    constructor() {
      super();
      this._value = 0;
      this._min = 0;
      this._max = 100;
      this._step = 1;
      this._default = 0;
      this._unit = '';
      this._label = '';
      this._dragging = false;
      this._startY = 0;
      this._startVal = 0;
    }

    connectedCallback() {
      this._min = Number(this.getAttribute('min') ?? 0);
      this._max = Number(this.getAttribute('max') ?? 100);
      this._step = Number(this.getAttribute('step') ?? 1) || 1;
      this._value = Number(this.getAttribute('value') ?? this._min);
      this._default = Number(this.getAttribute('default') ?? this._value);
      this._unit = this.getAttribute('unit') || '';
      this._label = this.getAttribute('label') || '';

      this.tabIndex = 0;
      this.setAttribute('role', 'slider');
      this.setAttribute('aria-label', this._label);
      this.setAttribute('aria-valuemin', String(this._min));
      this.setAttribute('aria-valuemax', String(this._max));
      this.title = `${this._label}（上下拖拽调节 · Shift 精调 · 滚轮微调 · 双击复位）`;

      this.innerHTML = `
        <div class="sk-dial">
          <svg viewBox="0 0 64 64" class="sk-svg" aria-hidden="true">
            <circle class="sk-track" cx="32" cy="32" r="25" pathLength="100" stroke-dasharray="75 100" transform="rotate(135 32 32)"/>
            <circle class="sk-fill" cx="32" cy="32" r="25" pathLength="100" stroke-dasharray="0 100" transform="rotate(135 32 32)"/>
          </svg>
          <div class="sk-cap"><i class="sk-tick"></i></div>
        </div>
        <span class="sk-label"></span>
        <output class="sk-val"></output>
      `;

      this._fill = this.querySelector('.sk-fill');
      this._cap = this.querySelector('.sk-cap');
      this._labelEl = this.querySelector('.sk-label');
      this._valEl = this.querySelector('.sk-val');
      this._labelEl.textContent = this._label;
      this._render();

      const onMove = e => {
        if (!this._dragging) return;
        const dy = this._startY - e.clientY;
        const span = this._max - this._min;
        const sensitivity = e.shiftKey ? 520 : 150;
        this._setValue(this._startVal + (dy / sensitivity) * span, true);
      };

      const onUp = () => {
        if (!this._dragging) return;
        this._dragging = false;
        this.classList.remove('dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        this.dispatchEvent(new Event('change', { bubbles: true }));
      };

      this.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault();
        this.focus();
        this._dragging = true;
        this._startY = e.clientY;
        this._startVal = this._value;
        this.classList.add('dragging');
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });

      this.addEventListener('dblclick', () => {
        this._setValue(this._default, true);
        this.dispatchEvent(new Event('change', { bubbles: true }));
      });

      this.addEventListener('wheel', e => {
        e.preventDefault();
        const dir = e.deltaY < 0 ? 1 : -1;
        const mult = e.shiftKey ? 1 : Math.max(1, Math.round((this._max - this._min) / this._step / 40));
        this._setValue(this._value + dir * this._step * mult, true);
      }, { passive: false });

      this.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
          e.preventDefault();
          this._setValue(this._value + this._step, true);
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
          e.preventDefault();
          this._setValue(this._value - this._step, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          this._setValue(this._default, true);
        }
      });
    }

    get value() {
      return this._value;
    }

    set value(v) {
      this._setValue(Number(v), false);
    }

    _quantize(v) {
      const clamped = Math.max(this._min, Math.min(this._max, v));
      const snapped = Math.round((clamped - this._min) / this._step) * this._step + this._min;
      const decimals = (String(this._step).split('.')[1] || '').length;
      return Number(Math.max(this._min, Math.min(this._max, snapped)).toFixed(decimals));
    }

    _setValue(v, emit) {
      if (!Number.isFinite(v)) return;
      const next = this._quantize(v);
      if (next === this._value) return;
      this._value = next;
      this._render();
      if (emit) this.dispatchEvent(new Event('input', { bubbles: true }));
    }

    _render() {
      const ratio = this._max === this._min ? 0 : (this._value - this._min) / (this._max - this._min);
      const deg = -135 + ratio * 270;
      if (this._cap) this._cap.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      if (this._fill) this._fill.setAttribute('stroke-dasharray', `${(ratio * 75).toFixed(2)} 100`);
      if (this._valEl) this._valEl.textContent = `${this._value}${this._unit}`;
      this.setAttribute('aria-valuenow', String(this._value));
    }
  }

  if (!customElements.get('studio-knob')) {
    customElements.define('studio-knob', StudioKnob);
  }
})();
