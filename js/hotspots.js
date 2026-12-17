/**
 * Hotspot & Navigation Portal Manager
 * Renders spatial interactive markers projected accurately onto the 360 sphere
 */

/** Last-screen replays share visited ticks with the earlier Level 1 content. */
const HOTSPOT_VISIT_ALIASES = {
    map_ceo_play: ['video_welcome'],
    video_welcome: ['map_ceo_play'],
    map_chro_play: ['video_chro'],
    video_chro: ['map_chro_play'],
    map_who_play: ['reception_right_video'],
    reception_right_video: ['map_who_play'],
    map_vmv_play: ['vision_mission_values'],
    vision_mission_values: ['map_vmv_play']
};

class HotspotManager {
    constructor(viewer, overlayContainerId, onHotspotClick) {
        this.viewer = viewer;
        this.container = document.getElementById(overlayContainerId);
        this.onHotspotClick = onHotspotClick;
        this.hotspots = [];
        this.elements = [];

        // Connect render callback from viewer
        this.viewer.onSceneRendered = () => this.updatePositions();
    }

    /**
     * Place N chevrons along a forward→right curve.
     * @param {number} count 3–12
     * @param {number} curvePct 0 = straight, 100 = full 90° right bend
     * @param {number} spacing 0.4–2.0 path-length multiplier (1 = current default spread)
     */
    static layoutArrowCurve(count = 6, curvePct = 100, spacing = 1) {
        const n = Math.max(3, Math.min(12, Math.round(count)));
        const bend = Math.max(0, Math.min(100, Number(curvePct) || 0)) / 100;
        const space = Math.max(0.4, Math.min(2, Number(spacing) || 1));
        const pathLen = 150 * space;
        const startY = 82;
        const slots = [];
        for (let i = 0; i < n; i += 1) {
            const t = n === 1 ? 0 : i / (n - 1);
            let tx;
            let ty;
            let rotz;
            if (bend < 0.02) {
                tx = 0;
                ty = startY - t * pathLen;
                rotz = 0;
            } else {
                const totalRad = (Math.PI / 2) * bend;
                const radius = pathLen / Math.max(totalRad, 0.001);
                const a = t * totalRad;
                tx = radius * (1 - Math.cos(a));
                ty = startY - radius * Math.sin(a);
                rotz = (a * 180) / Math.PI;
            }
            const delay = (t * 0.55).toFixed(2);
            slots.push({
                style: [
                    `--tx:${tx.toFixed(1)}px`,
                    `--ty:${ty.toFixed(1)}px`,
                    `--rotz:${rotz.toFixed(1)}deg`,
                    `animation-delay:${delay}s`
                ].join(';')
            });
        }
        return slots;
    }

    setHotspots(hotspotDataList) {
        // Clean up previous DOM markers + 3D gum-stuck avatars
        this.container.innerHTML = '';
        this.elements = [];
        this.hotspots = hotspotDataList || [];

        if (this.viewer && typeof this.viewer.syncSceneAvatars === 'function') {
            this.viewer.syncSceneAvatars(this.hotspots);
        }

        this.hotspots.forEach(data => {
            // 3D GLB/PNG avatar still gets a small HTML pin so DEV Pitch/Yaw placement works like other hotspots
            const el = this.createHotspotElement(data);
            this.container.appendChild(el);
            this.elements.push({ data, el });
        });

        this.updatePositions();
    }

    _visitAliasIds(id) {
        if (!id) return [];
        return HOTSPOT_VISIT_ALIASES[id] || [];
    }

    _isHotspotVisited(data) {
        if (!data) return false;
        if (data.visited) return true;
        if (!this.visitedIds || !data.id) return false;
        if (this.visitedIds.has(data.id)) return true;
        // 57_D last-screen replays tick if the earlier CEO / CHRO / Who / VMV was visited
        return this._visitAliasIds(data.id).some((aliasId) => this.visitedIds.has(aliasId));
    }

    _supportsVisitedCheck(data) {
        if (!data || data.interactive === false) return false;
        if (data.hitOnly) return false;
        if (data.icon === 'monitor' || data.icon === 'ipad') return true;
        if (data.icon === 'play') return true;
        if (data.type === 'portal' && data.showPlay && data.hideArrow) return true;
        return false;
    }

    _checkIconSvg(fill = '#ffffff', size = 14) {
        // Filled tick, optically centered in the 24×24 circle (matches white play glyph)
        return `<svg class="hotspot-play-icon hotspot-check-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${fill}" aria-hidden="true"><path d="M10.1 16.85 5.7 12.45l1.55-1.55 2.85 2.85 6.7-6.7 1.55 1.55z"/></svg>`;
    }

    _playIconSvg(fill = '#ffffff', size = 14) {
        return `<svg class="hotspot-play-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${fill}" aria-hidden="true"><path d="M8.5 5.8v12.4L19 12 8.5 5.8z"/></svg>`;
    }

    _applyVisitedVisual(entry) {
        if (!entry || !entry.el || !entry.data) return false;
        if (!this._supportsVisitedCheck(entry.data)) return false;
        entry.data.visited = true;
        entry.el.classList.add('is-visited');
        const hosts = entry.el.querySelectorAll('.hotspot-monitor-play, .hotspot-inner-circle');
        hosts.forEach((host) => {
            const existing = host.querySelector('.hotspot-play-icon');
            if (!existing || existing.classList.contains('hotspot-check-icon')) return;
            const size = existing.getAttribute('width') || '14';
            existing.outerHTML = this._checkIconSvg('#ffffff', size);
        });
        return true;
    }

    /** Swap play-style markers to a tick after the user visits that hotspot. */
    markVisited(id) {
        if (!id) return false;
        const ids = [id, ...this._visitAliasIds(id)];
        ids.forEach((visitId) => {
            if (this.visitedIds) this.visitedIds.add(visitId);
        });
        let applied = false;
        ids.forEach((visitId) => {
            const entry = this.elements.find((e) => e.data && e.data.id === visitId);
            if (entry && this._applyVisitedVisual(entry)) applied = true;
        });
        return applied || !!(this.visitedIds && this.visitedIds.has(id));
    }

    createHotspotElement(data) {
        const wrapper = document.createElement('div');
        const isAvatar = data.type === 'avatar';
        const isNametag = data.type === 'nametag';
        const visited = this._isHotspotVisited(data);
        if (visited) data.visited = true;
        const typeClass = data.icon === 'hrPill'
            ? 'hotspot-hr-pill-wrap'
            : data.type === 'portal'
                ? 'hotspot-portal'
                : isAvatar
                    ? 'hotspot-avatar'
                    : isNametag
                        ? 'hotspot-nametag'
                        : 'hotspot-info';
        wrapper.className = `hotspot-item ${typeClass}${data.locked ? ' hotspot-locked' : ''}${visited && this._supportsVisitedCheck(data) ? ' is-visited' : ''}`;
        wrapper.setAttribute('data-id', data.id);
        wrapper.setAttribute('data-icon', data.icon || '');
        if (isAvatar || isNametag || data.interactive === false) {
            // Decorative 360 UI only — not clickable
            wrapper.setAttribute('aria-hidden', 'true');
            wrapper.removeAttribute('role');
            wrapper.tabIndex = -1;
            wrapper.style.pointerEvents = 'none';
        } else {
            wrapper.setAttribute('role', 'button');
            wrapper.setAttribute('tabindex', data.locked ? '-1' : '0');
            if (data.locked) {
                wrapper.setAttribute('aria-disabled', 'true');
                wrapper.title = 'Complete this step to continue';
            }
        }

        if (data.type === 'avatar') {
            // Placement pin only — the real avatar is the 3D mesh in the panorama
            wrapper.innerHTML = `
                <div class="hotspot-avatar-pin" title="${data.label || 'Avatar'}">
                    <span class="hotspot-avatar-pin-dot"></span>
                    <span class="hotspot-avatar-pin-label">${data.label || 'Avatar'}</span>
                </div>
            `;
        } else if (data.type === 'nametag') {
            const rot = typeof data.rot === 'number' ? data.rot : 0;
            wrapper.style.setProperty('--name-rot', `${rot}deg`);
            wrapper.innerHTML = `
                <div class="hotspot-nametag-pill">${data.label || ''}</div>
            `;
        } else if (data.type === 'portal') {
            // 3 stacked 3D chevrons — arrowYaw 0 = straight, 90 = right, -90 = left
            const yawRot = typeof data.arrowYaw === 'number' ? data.arrowYaw : 0;
            const promptGap = typeof data.promptOffsetY === 'number' ? data.promptOffsetY : 6;
            const arrowScale = typeof data.arrowScale === 'number' ? data.arrowScale : 1;
            const arrowVersion = data.arrowVersion === 'v2' ? 'v2' : 'v1';
            const arrowCount = Math.max(3, Math.min(12, Math.round(Number(data.arrowCount) || 6)));
            const arrowCurve = Math.max(0, Math.min(100, Number(data.arrowCurve) || 100));
            const arrowSpacing = Math.max(0.4, Math.min(2, Number(data.arrowSpacing) || 1));
            wrapper.style.setProperty('--arrow-prompt-gap', `${promptGap}px`);
            wrapper.style.setProperty('--arrow-scale', String(arrowScale));
            if (arrowVersion === 'v2') wrapper.classList.add('hotspot-portal-arrow-v2');
            // Solid closed chevron (reference shape) — fixed colors, no color picker
            const chevronSvg = (key) => `
                <div class="portal-chevron portal-chevron-${key}" aria-hidden="true">
                    <svg viewBox="0 0 120 72" width="96" height="58">
                        <path d="M8 60 L60 8 L112 60 L88 60 L60 32 L32 60 Z"
                              fill="#2F8FD6"
                              stroke="#7EC8F0"
                              stroke-width="3"
                              stroke-linejoin="round"/>
                    </svg>
                </div>`;

            // v2: N chevrons on a smooth forward→right curve (arrowCurve 0–100, spacing 0.4–2)
            const curveChevron = (i, style) => `
                <div class="portal-curve-chevron" data-curve-i="${i}" style="${style}" aria-hidden="true">
                    <svg viewBox="0 0 120 72" width="72" height="44">
                        <path d="M8 60 L60 8 L112 60 L88 60 L60 32 L32 60 Z"
                              fill="#2F8FD6"
                              stroke="#7EC8F0"
                              stroke-width="3"
                              stroke-linejoin="round"/>
                    </svg>
                </div>`;
            const curveSlots = HotspotManager.layoutArrowCurve(arrowCount, arrowCurve, arrowSpacing);
            const curveArrowHtml = () => `
                <div class="portal-arrow-stage portal-arrow-stage-curve">
                    <div class="portal-arrow-curve" data-arrow-count="${arrowCount}" data-arrow-curve="${arrowCurve}" data-arrow-spacing="${arrowSpacing}" style="--arrow-yaw: ${yawRot}deg;">
                        ${curveSlots.map((slot, i) => curveChevron(i, slot.style)).join('')}
                    </div>
                </div>`;

            // Default stays "Follow the arrow"; CEO/CHRO set an explicit prompt
            const promptText = data.prompt || 'Follow the arrow';
            // Glued image prop (e.g. Level 2 kiosk) — 3D mesh is the marker; HTML = prompt + hit
            if (data.glue && data.image) {
                const promptX = typeof data.promptOffsetX === 'number' ? data.promptOffsetX : 0;
                const promptY = typeof data.promptOffsetY === 'number' ? data.promptOffsetY : 0;
                wrapper.classList.add('hotspot-portal-kiosk');
                wrapper.style.setProperty('--prompt-offset-x', `${promptX}px`);
                wrapper.style.setProperty('--prompt-offset-y', `${promptY}px`);
                wrapper.innerHTML = `
                    <div class="portal-indicator portal-kiosk-indicator">
                        <div class="portal-arrow-prompt">${promptText}</div>
                        <div class="hotspot-kiosk-hit" aria-hidden="true"></div>
                    </div>
                `;
            // Play-only portal (e.g. Vision / Mission / Values) — same marker as play hotspots
            } else if (data.showPlay && data.hideArrow) {
                wrapper.classList.add('hotspot-portal-play-only');
                if (data.playOnWhite) wrapper.classList.add('hotspot-portal-play-white');
                wrapper.setAttribute('data-icon', 'play');
                // Glyph is white on the blue/green circle (CSS may recolor play-white)
                const playFill = '#ffffff';
                const markerGlyph = visited
                    ? this._checkIconSvg(playFill, 20)
                    : this._playIconSvg(playFill, 20);
                wrapper.innerHTML = `
                    <div class="portal-indicator portal-play-only-indicator">
                        <div class="hotspot-marker">
                            <div class="hotspot-pulse-ring" aria-hidden="true"></div>
                            <div class="hotspot-pulse-ring-outer" aria-hidden="true"></div>
                            <div class="hotspot-inner-circle">
                                ${markerGlyph}
                            </div>
                        </div>
                        <div class="portal-arrow-prompt">${promptText}</div>
                    </div>
                `;
            } else {
                const playBtn = data.showPlay
                    ? `<div class="portal-video-btn" aria-hidden="true">
                            ${visited ? this._checkIconSvg('#ffffff', 16) : this._playIconSvg('#ffffff', 16)}
                       </div>`
                    : '';
                const arrowBody = arrowVersion === 'v2'
                    ? curveArrowHtml()
                    : `<div class="portal-arrow-stage">
                            <div class="portal-arrow-3d">
                                <div class="portal-arrow-motion">
                                    ${chevronSvg('a')}
                                    ${chevronSvg('b')}
                                    ${chevronSvg('c')}
                                </div>
                            </div>
                        </div>`;
                wrapper.innerHTML = `
                    <div class="portal-indicator" style="--arrow-yaw: ${yawRot}deg;">
                        ${playBtn}
                        <div class="portal-arrow-prompt">${promptText}</div>
                        ${arrowBody}
                    </div>
                `;
            }
        } else if (data.icon === 'hrPill') {
            // Level 3 HR — one 360-stuck glass hub (same stick model as Follow the arrow)
            const stroke = '#fff';
            const icons = {
                hr: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/></svg>`,
                onboarding: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 0v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/></svg>`,
                growing: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22V11"/><path d="M12 11c-4-1-6-4-6-8 5 0 6 3 6 8z"/><path d="M12 13c4-1 6-4 6-7-4 0-6 2-6 7z"/></svg>`,
                peopletech: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 0v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
            };
            const expanded = !!data.hrExpanded;
            const visited = data.hrVisited || {};
            wrapper.classList.add('hotspot-hr-pill', 'hotspot-hr-hub');
            if (data.glue !== false) wrapper.classList.add('is-hr-wall');
            if (expanded) wrapper.classList.add('is-hr-expanded');
            // matrix3d maps local (0,0); geometric pivot is plane center (pitch/yaw)
            wrapper.style.transformOrigin = '0 0';
            const spacing = typeof data.hrSpacing === 'number' && Number.isFinite(data.hrSpacing)
                ? Math.max(0, Math.min(40, data.hrSpacing))
                : 10;
            const linkSpacing = typeof data.hrLinkSpacing === 'number' && Number.isFinite(data.hrLinkSpacing)
                ? Math.max(0, Math.min(24, data.hrLinkSpacing))
                : 6;
            wrapper.style.setProperty('--hr-spacing', `${spacing}px`);
            wrapper.style.setProperty('--hr-link-spacing', `${linkSpacing}px`);
            const title = data.prompt || 'HR Services';
            const sub = data.promptSub || 'Tap to explore';
            const link = (action, label, tone, delay) => `
                <button type="button" class="hr-pill hr-pill-link${visited[action] ? ' is-hr-visited' : ''}"
                    data-hr-action="${action}" style="--hr-i:${delay}">
                    <span class="hr-pill-icon is-${tone}" aria-hidden="true">${icons[action]}</span>
                    <span class="hr-pill-label">${label}</span>
                    <span class="hr-pill-chevron" aria-hidden="true">›</span>
                </button>`;
            wrapper.innerHTML = `
                <div class="hr-pill-stack" role="presentation">
                    <button type="button" class="hr-pill hr-pill-main" data-hr-action="toggle" aria-expanded="${expanded ? 'true' : 'false'}">
                        <span class="hr-pill-icon" aria-hidden="true">${icons.hr}</span>
                        <span class="hr-pill-sep" aria-hidden="true"></span>
                        <span class="hr-pill-copy">
                            <strong>${title}</strong>
                            <em>${sub}</em>
                        </span>
                    </button>
                    <div class="hr-pill-links"${expanded ? '' : ' hidden'}>
                        ${link('onboarding', 'Onboarding Journey', 'blue', 0)}
                        ${link('growing', 'Growing with Tabuk', 'green', 1)}
                        ${link('peopletech', 'PeopleTech', 'purple', 2)}
                    </div>
                </div>
            `;
        } else if (data.icon === 'monitor' || data.icon === 'ipad') {
            // Glued 3D tablet — play on screen + name box above (offsets from courseData / DEV)
            const labelY = typeof data.labelOffsetY === 'number' ? data.labelOffsetY : -36;
            const labelX = typeof data.labelOffsetX === 'number' ? data.labelOffsetX : 0;
            const playY = typeof data.playOffsetY === 'number' ? data.playOffsetY : -48;
            const promptWidth = typeof data.promptWidth === 'number' ? data.promptWidth : 160;
            const monitorScale = typeof data.scale === 'number' && Number.isFinite(data.scale)
                ? Math.max(0.25, Math.min(2.5, data.scale))
                : 1;
            wrapper.style.setProperty('--label-offset-y', `${labelY}px`);
            wrapper.style.setProperty('--label-offset-x', `${labelX}px`);
            wrapper.style.setProperty('--play-offset-y', `${playY}px`);
            wrapper.style.setProperty('--prompt-width', `${promptWidth}px`);
            wrapper.style.setProperty('--monitor-scale', String(monitorScale));
            if (data.playOnWhite) wrapper.classList.add('hotspot-monitor-play-white');
            if (data.hitOnly) wrapper.classList.add('hotspot-monitor-hit-only');
            if (data.outlineHit) wrapper.classList.add('hotspot-monitor-outline-hit');
            const tooltip = data.hideLabel
                ? ''
                : `<div class="hotspot-tooltip"><span class="tooltip-title">${data.label}</span></div>`;
            // Hit-only: play/text are baked into the glued TV panel (no floating HTML chrome)
            if (data.hitOnly) {
                wrapper.innerHTML = `
                    <div class="hotspot-monitor-hit hotspot-monitor-hit-area" aria-hidden="true"></div>
                    ${tooltip}
                `;
            } else {
                const promptHtml = data.prompt
                    ? `<div class="hotspot-monitor-prompt">${data.prompt}</div>`
                    : '';
                const playFill = '#ffffff';
                // Outline hit: transparent shell — only the play/navigate control receives clicks
                const playClick = data.outlineHit ? ' hotspot-monitor-play-click' : '';
                // No glued TV (Who We Are) — white plate behind prompt TEXT only; icon sits above it
                const needsWhitePlate = !!(data.playOnWhite && data.outlineHit);
                if (needsWhitePlate) wrapper.classList.add('hotspot-monitor-has-plate');
                // Location pin, navigate compass, product grid, or default play triangle
                // Visited interactive markers become a matching tick on the same blue circle
                let markerIcon;
                if (visited) {
                    markerIcon = this._checkIconSvg(playFill, 14);
                } else if (data.promptIcon === 'location') {
                    markerIcon = `<svg class="hotspot-play-icon hotspot-location-icon" viewBox="0 0 24 24" width="15" height="15" fill="${playFill}" aria-hidden="true">
                            <path d="M12 2.5c-3.6 0-6.5 2.8-6.5 6.3 0 4.7 5.4 10.8 6.1 11.6a.6.6 0 0 0 .9 0c.7-.8 6.1-6.9 6.1-11.6 0-3.5-2.9-6.3-6.6-6.3zm0 8.6a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8z"/>
                       </svg>`;
                } else if (data.promptIcon === 'navigate') {
                    markerIcon = `<svg class="hotspot-play-icon hotspot-navigate-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${playFill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="3"/>
                            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
                       </svg>`;
                } else if (data.promptIcon === 'leadership') {
                    markerIcon = `<svg class="hotspot-play-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${playFill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 0v2"/>
                            <circle cx="9" cy="7" r="4"/>
                            <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                       </svg>`;
                } else if (data.promptIcon === 'product') {
                    // Product / therapeutic areas — capsule + grid (matches play-white theme)
                    markerIcon = `<svg class="hotspot-play-icon hotspot-product-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${playFill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="3" y="3" width="7" height="7" rx="1.5"/>
                            <rect x="14" y="3" width="7" height="7" rx="1.5"/>
                            <rect x="3" y="14" width="7" height="7" rx="1.5"/>
                            <path d="M14 17.5h7"/>
                            <path d="M17.5 14v7"/>
                       </svg>`;
                } else {
                    markerIcon = this._playIconSvg(playFill, 14);
                }
                const playBlock = `
                    <div class="hotspot-monitor-hit" aria-hidden="true">
                        <div class="hotspot-monitor-play${playClick}">
                            ${markerIcon}
                        </div>
                    </div>`;
                if (needsWhitePlate) {
                    wrapper.innerHTML = `
                        <div class="hotspot-monitor-plate-stack">
                            ${playBlock}
                            <div class="hotspot-monitor-white-plate">
                                ${promptHtml}
                            </div>
                        </div>
                        ${tooltip}
                    `;
                } else {
                    wrapper.innerHTML = `
                        ${playBlock}
                        ${promptHtml}
                        ${tooltip}
                    `;
                }
            }
        } else {
            // Concentric pulsing circular marker — rings + icon share one center stack
            const iconSvg = (visited && (data.icon === 'play' || !data.icon))
                ? this._checkIconSvg('#ffffff', 20)
                : this.getIconSvg(data.icon || 'info');
            wrapper.innerHTML = `
                <div class="hotspot-marker">
                    <div class="hotspot-pulse-ring" aria-hidden="true"></div>
                    <div class="hotspot-pulse-ring-outer" aria-hidden="true"></div>
                    <div class="hotspot-inner-circle">
                        ${iconSvg}
                    </div>
                </div>
                <div class="hotspot-tooltip">
                    <span class="tooltip-title">${data.label}</span>
                </div>
            `;
        }

        if (!isNametag && data.interactive !== false) {
            const handleTrigger = (e, payload = data) => {
                e.stopPropagation();
                if (this.onHotspotClick) {
                    this.onHotspotClick(payload);
                }
            };

            // HR hub — main + option pills are separate click targets (one 360 stick point)
            if (data.icon === 'hrPill' && data.hrHub) {
                const bindHr = (el, payload) => {
                    if (!el) return;
                    el.addEventListener('pointerdown', (e) => {
                        if (this.viewer && typeof this.viewer.onPointerDown === 'function') {
                            this.viewer.onPointerDown(e);
                        }
                    });
                    el.addEventListener('click', (e) => {
                        if (this.viewer && typeof this.viewer.didLookDrag === 'function' && this.viewer.didLookDrag()) {
                            e.preventDefault();
                            e.stopPropagation();
                            return;
                        }
                        handleTrigger(e, payload);
                    });
                };
                bindHr(wrapper.querySelector('[data-hr-action="toggle"]'), data);
                wrapper.querySelectorAll('.hr-pill-link[data-hr-action]').forEach((btn) => {
                    const action = btn.getAttribute('data-hr-action');
                    bindHr(btn, {
                        ...data,
                        id: `level3_hr_${action}`,
                        hrAction: action
                    });
                });
            } else {

            // Prefer whole plate stack (play + label) when present so the prompt is also clickable
            const clickTarget = (data.outlineHit && (
                wrapper.querySelector('.hotspot-monitor-plate-stack')
                || wrapper.querySelector('.hotspot-monitor-play-click')
            )) || wrapper;

            clickTarget.addEventListener('pointerdown', (e) => {
                if (this.viewer && typeof this.viewer.onPointerDown === 'function') {
                    this.viewer.onPointerDown(e);
                }
            });
            clickTarget.addEventListener('click', (e) => {
                if (this.viewer && typeof this.viewer.didLookDrag === 'function' && this.viewer.didLookDrag()) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                handleTrigger(e);
            });
            if (clickTarget === wrapper) {
                wrapper.addEventListener('keydown', (e) => {
                    // Space is reserved for DEV panel toggle — use Enter to activate
                    if (e.key === 'Enter') {
                        handleTrigger(e);
                    }
                });
            } else {
                clickTarget.setAttribute('role', 'button');
                clickTarget.setAttribute('tabindex', '0');
                clickTarget.setAttribute(
                    'aria-label',
                    data.label
                        || (data.promptIcon === 'location'
                            ? 'Select location'
                            : data.promptIcon === 'navigate'
                                ? 'Navigate'
                                : data.promptIcon === 'product'
                                    ? 'Product and Therapeutic Areas'
                                    : data.promptIcon === 'leadership'
                                        ? 'Our Leadership Team'
                                        : data.promptIcon === 'hr'
                                            ? 'HR Services'
                                            : data.promptIcon === 'hr-onboard'
                                                ? 'Onboarding Journey'
                                                : data.promptIcon === 'hr-grow'
                                                    ? 'Growing with Tabuk'
                                                    : data.promptIcon === 'hr-peopletech'
                                                        ? 'PeopleTech'
                                                        : 'Play')
                );
                clickTarget.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') handleTrigger(e);
                });
            }
            } // end non-hrPill click wiring
        }

        return wrapper;
    }

    getIconSvg(type) {
        switch (type) {
            case 'play':
                return `<svg class="hotspot-play-icon" viewBox="0 0 24 24" width="20" height="20" fill="#ffffff" aria-hidden="true"><path d="M8.5 5.8v12.4L19 12 8.5 5.8z"/></svg>`;
            case 'navigate':
                return `<svg class="hotspot-play-icon hotspot-navigate-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
            case 'location':
                return `<svg class="hotspot-play-icon hotspot-location-icon" viewBox="0 0 24 24" width="20" height="20" fill="#ffffff" aria-hidden="true"><path d="M12 2.5c-3.6 0-6.5 2.8-6.5 6.3 0 4.7 5.4 10.8 6.1 11.6a.6.6 0 0 0 .9 0c.7-.8 6.1-6.9 6.1-11.6 0-3.5-2.9-6.3-6.6-6.3zm0 8.6a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8z"/></svg>`;
            case 'info':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`;
            case 'eye':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>`;
            case 'target':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2"/></svg>`;
            case 'diamond':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12.16 3l8.84 8.84-8.84 8.84-8.84-8.84L12.16 3zm0 2.83L6.15 11.84l6.01 6.01 6.01-6.01-6.01-6.01z"/></svg>`;
            case 'factory':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M22 22H2V10l7-3v4l7-3v4l6-3v14zM4 20h16V10.27l-4 2V8.27l-7 3V7.27L4 9.42V20z"/></svg>`;
            case 'globe':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
            case 'check':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`;
            case 'dropper':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 3a3 3 0 0 0-4.24 0l-1.5 1.5 4.24 4.24 1.5-1.5A3 3 0 0 0 19 3zM12 5.8L3.2 14.6a1 1 0 0 0-.29.71V19a1 1 0 0 0 1 1h3.69a1 1 0 0 0 .71-.29L17.1 10.9 12 5.8z"/></svg>`;
            case 'award':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="12" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
            case 'users':
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`;
            default:
                return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="12" cy="12" r="8"/></svg>`;
        }
    }

    /**
     * Screen-space Z rotation so a floor arrow stays glued to the 360 while panning.
     * arrowYaw 0 = toward horizon along the hotspot meridian; 90 = +yaw (right on floor).
     * CSS rotateZ(0) points chevrons "up" on the tilted stage, so return atan2(dx, -dy).
     */
    _portalArrowScreenYaw(data) {
        const authored = typeof data.arrowYaw === 'number' ? data.arrowYaw : 0;
        const pitch = Number(data.pitch);
        const yaw = Number(data.yaw);
        if (!Number.isFinite(pitch) || !Number.isFinite(yaw)) return authored;

        const stepDeg = 3;
        const rad = (authored * Math.PI) / 180;
        const cosPitch = Math.cos((pitch * Math.PI) / 180);
        const pitchStep = stepDeg * Math.cos(rad);
        const yawStep = (stepDeg * Math.sin(rad)) / Math.max(0.25, Math.abs(cosPitch));

        const origin = this.viewer.projectToScreen(pitch, yaw);
        const tip = this.viewer.projectToScreen(pitch + pitchStep, yaw + yawStep);
        if (!origin.visible || !tip.visible) return authored;

        const dx = tip.x - origin.x;
        const dy = tip.y - origin.y;
        if ((dx * dx) + (dy * dy) < 0.25) return authored;

        // CSS Y-down: positive rotateZ is clockwise from up — matches atan2(dx, -dy)
        let screenYaw = (Math.atan2(dx, -dy) * 180) / Math.PI;
        if (!Number.isFinite(screenYaw)) return authored;
        screenYaw = ((screenYaw % 360) + 360) % 360;
        if (screenYaw > 180) screenYaw -= 360;
        return Math.round(screenYaw * 10) / 10;
    }

    _applyPortalArrowScreenYaw(el, data) {
        if (data.type !== 'portal' || data.hideArrow || (data.glue && data.image)) return;
        if (!el.querySelector('.portal-arrow-3d, .portal-arrow-curve')) return;
        const screenYaw = this._portalArrowScreenYaw(data);
        const yawTargets = el.querySelectorAll('.portal-indicator, .portal-arrow-curve');
        yawTargets.forEach((node) => node.style.setProperty('--arrow-yaw', `${screenYaw}deg`));
    }

    updatePositions() {
        this.elements.forEach(({ data, el }) => {
            const screen = this.viewer.projectToScreen(data.pitch, data.yaw);
            if (!data.hidden && screen.visible) {
                el.style.display = 'block';
                // Position with left/top — keep transform free for chevron scale/animation
                // (parent translate3d + child transform animations can freeze the arrow on drag)
                el.style.left = `${screen.x}px`;
                el.style.top = `${screen.y}px`;
                if (data.type === 'nametag') {
                    const rot = typeof data.rot === 'number' ? data.rot : 0;
                    el.style.transform = `translate(-50%, -50%) rotate(${rot}deg)`;
                } else if (data.icon === 'hrPill') {
                    // Stick to pitch/yaw on the wall (matrix3d). Pivot = plane center.
                    if (!this._applyHrWallStick(el, data)) {
                        const hrVisual = this._hrVisualScale(data);
                        el.style.left = `${screen.x}px`;
                        el.style.top = `${screen.y}px`;
                        el.style.width = '';
                        el.style.height = '';
                        el.style.transformOrigin = 'center center';
                        el.style.transform = `translate(-50%, -50%) scale(${hrVisual})`;
                    }
                } else {
                    el.style.transform = '';
                }
                // Keep floor chevrons pointing along the pano path while the sphere/view rotates
                this._applyPortalArrowScreenYaw(el, data);
            } else {
                el.style.display = 'none';
            }
        });
    }

    setNametagRot(id, rot) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.type !== 'nametag') return false;
        hotspot.rot = rot;
        if (entry) {
            entry.data.rot = rot;
            entry.el.style.setProperty('--name-rot', `${rot}deg`);
        }
        this.updatePositions();
        return true;
    }

    setPromptOffsetY(id, promptOffsetY) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.type !== 'portal') return false;
        if (typeof promptOffsetY !== 'number') return false;
        hotspot.promptOffsetY = promptOffsetY;
        if (entry) {
            entry.data.promptOffsetY = promptOffsetY;
            entry.el.style.setProperty('--arrow-prompt-gap', `${promptOffsetY}px`);
            if (hotspot.glue && hotspot.image) {
                entry.el.style.setProperty('--prompt-offset-y', `${promptOffsetY}px`);
            }
        }
        return true;
    }

    /** Level 2 kiosk text box — absolute X/Y from the hotspot anchor */
    setKioskPromptOffset(id, { promptOffsetX, promptOffsetY } = {}) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.type !== 'portal' || !(hotspot.glue && hotspot.image)) return false;
        if (typeof promptOffsetX === 'number') {
            hotspot.promptOffsetX = promptOffsetX;
            if (entry) {
                entry.data.promptOffsetX = promptOffsetX;
                entry.el.style.setProperty('--prompt-offset-x', `${promptOffsetX}px`);
            }
        }
        if (typeof promptOffsetY === 'number') {
            hotspot.promptOffsetY = promptOffsetY;
            if (entry) {
                entry.data.promptOffsetY = promptOffsetY;
                entry.el.style.setProperty('--prompt-offset-y', `${promptOffsetY}px`);
            }
        }
        return true;
    }

    setArrowScale(id, arrowScale) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.type !== 'portal') return false;
        if (typeof arrowScale !== 'number') return false;
        const scale = Math.max(0.25, Math.min(1.5, arrowScale));
        hotspot.arrowScale = scale;
        if (entry) {
            entry.data.arrowScale = scale;
            entry.el.style.setProperty('--arrow-scale', String(scale));
        }
        return true;
    }

    /** Fallback billboard scale when wall pin cannot project. */
    _hrVisualScale(data) {
        const scale = typeof data.scale === 'number' && Number.isFinite(data.scale)
            ? Math.max(0.25, Math.min(2.5, data.scale))
            : 1;
        const radius = typeof data.radius === 'number' && Number.isFinite(data.radius)
            ? Math.max(160, Math.min(520, data.radius))
            : 370;
        return Math.round(scale * (370 / radius) * 1000) / 1000;
    }

    /**
     * Stick HR hub to a fixed pitch/yaw on the 360 (same planar pin as Who We Are / VMV).
     * Scale = angular width; Distance = sphere depth. Size does not grow while panning.
     */
    _applyHrWallStick(el, data) {
        const Pin = window.HtmlCornerPin;
        if (!Pin || !this.viewer || !this.viewer.camera || !window.THREE) return false;
        this.viewer.camera.updateMatrixWorld(true);

        const pitch = Number(data.pitch);
        const yaw = Number(data.yaw);
        if (!Number.isFinite(pitch) || !Number.isFinite(yaw)) return false;

        const scale = typeof data.scale === 'number' && Number.isFinite(data.scale)
            ? Math.max(0.25, Math.min(2.5, data.scale))
            : 1;
        const radius = typeof data.radius === 'number' && Number.isFinite(data.radius)
            ? Math.max(160, Math.min(520, data.radius))
            : 370;

        const stack = el.querySelector('.hr-pill-stack') || el;
        const mainBtn = el.querySelector('.hr-pill-main');
        const expanded = !!data.hrExpanded;
        // Main pill CSS height is locked — angular size of MAIN stays constant on expand.
        const HR_W = 300;
        const HR_MAIN_H = 60;
        if (mainBtn) {
            mainBtn.style.height = `${HR_MAIN_H}px`;
            mainBtn.style.minHeight = `${HR_MAIN_H}px`;
            mainBtn.style.maxHeight = `${HR_MAIN_H}px`;
            mainBtn.style.flex = `0 0 ${HR_MAIN_H}px`;
            mainBtn.style.boxSizing = 'border-box';
        }
        const spacing = typeof data.hrSpacing === 'number' && Number.isFinite(data.hrSpacing)
            ? Math.max(0, Math.min(40, data.hrSpacing))
            : 10;
        const linkSpacing = typeof data.hrLinkSpacing === 'number' && Number.isFinite(data.hrLinkSpacing)
            ? Math.max(0, Math.min(24, data.hrLinkSpacing))
            : 6;
        el.style.setProperty('--hr-spacing', `${spacing}px`);
        el.style.setProperty('--hr-link-spacing', `${linkSpacing}px`);
        // Remeasure when expand / spacing changes so matrix W×H matches the real border box
        const spacingKey = `${spacing}|${linkSpacing}`;
        if (!el._hrNatW || el._hrNatExpanded !== expanded || el._hrSpacingKey !== spacingKey) {
            el.style.left = '0px';
            el.style.top = '0px';
            el.style.width = `${HR_W}px`;
            el.style.height = 'auto';
            el.style.transform = 'none';
            el.style.overflow = 'visible';
            el._hrNatW = Math.max(120, Math.round(stack.offsetWidth || HR_W));
            el._hrNatH = Math.max(
                HR_MAIN_H,
                Math.round(stack.offsetHeight || HR_MAIN_H)
            );
            el._hrNatExpanded = expanded;
            el._hrSpacingKey = spacingKey;
        }
        const w = el._hrNatW;
        const h = el._hrNatH;

        // Main button angular band is LOCKED to pitch/yaw.
        // On expand, the plane grows DOWN only — main pill does not move.
        // hrPivot "center" = pitch/yaw is center of the MAIN button (not the full stack).
        // hrPivot "top" = pitch/yaw is top edge of the main button.
        const yawHalf = 11 * scale;
        const mainPitchSpan = yawHalf * 2 * (HR_MAIN_H / Math.max(1, w));
        const pitchSpan = mainPitchSpan * (h / HR_MAIN_H);
        const pivot = data.hrPivot === 'top' ? 'top' : 'center';
        const mainHalf = mainPitchSpan * 0.5;
        const topPitch = pivot === 'top' ? pitch : (pitch + mainHalf);
        const bottomPitch = topPitch - pitchSpan;
        let corners = {
            tl: { pitch: topPitch, yaw: yaw - yawHalf },
            tr: { pitch: topPitch, yaw: yaw + yawHalf },
            br: { pitch: bottomPitch, yaw: yaw + yawHalf },
            bl: { pitch: bottomPitch, yaw: yaw - yawHalf }
        };
        // Rot X / Y / Z around MAIN button center (stable on open/close)
        const rotX = typeof data.rotX === 'number' && Number.isFinite(data.rotX) ? data.rotX : 0;
        const rotY = typeof data.rotY === 'number' && Number.isFinite(data.rotY)
            ? data.rotY
            : (typeof data.rot === 'number' && Number.isFinite(data.rot) ? data.rot : 0);
        const rotZ = typeof data.rotZ === 'number' && Number.isFinite(data.rotZ) ? data.rotZ : 0;
        const mainCenterPitch = pivot === 'top' ? (pitch - mainHalf) : pitch;
        const pivotPY = { pitch: mainCenterPitch, yaw };
        if (rotX && typeof Pin.applyRotX === 'function') {
            corners = Pin.applyRotX(this.viewer, corners, rotX, radius, pivotPY);
        }
        if (rotY && typeof Pin.applyRotY === 'function') {
            corners = Pin.applyRotY(this.viewer, corners, rotY, radius, pivotPY);
        }
        if (rotZ && typeof Pin.applyRotZ === 'function') {
            corners = Pin.applyRotZ(this.viewer, corners, rotZ, radius, pivotPY);
        }

        const screen = Pin.planarScreenCorners(this.viewer, corners, radius);
        if (!screen) return false;
        const { tl, tr, br, bl } = screen;
        if ([tl, tr, br, bl].some((p) => !p || !p.visible)) return false;

        const m = Pin.matrix3dFromCorners(
            w,
            h,
            { x: tl.x, y: tl.y },
            { x: tr.x, y: tr.y },
            { x: br.x, y: br.y },
            { x: bl.x, y: bl.y }
        );
        if (!m) return false;

        el.style.left = '0px';
        el.style.top = '0px';
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.overflow = 'visible';
        el.style.transformOrigin = '0 0';
        el.style.transform = `matrix3d(${m.join(',')})`;
        return true;
    }

    /** HR Services hub — pivot (center|top) + Rot X/Y/Z + spacing. */
    setHrPivot(id, {
        hrPivot, rotX, rotY, rotZ, rot, hrSpacing, hrLinkSpacing
    } = {}) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.icon !== 'hrPill') return false;
        if (hrPivot === 'top' || hrPivot === 'center') {
            hotspot.hrPivot = hrPivot;
            if (entry) entry.data.hrPivot = hrPivot;
        }
        const clampRot = (n) => Math.max(-90, Math.min(90, n));
        const writeRot = (key, val) => {
            if (typeof val !== 'number' || !Number.isFinite(val)) return;
            const next = clampRot(val);
            hotspot[key] = next;
            if (entry) entry.data[key] = next;
        };
        writeRot('rotX', rotX);
        writeRot('rotY', typeof rotY === 'number' ? rotY : rot);
        writeRot('rotZ', rotZ);
        if (typeof hotspot.rotY === 'number') {
            hotspot.rot = hotspot.rotY;
            if (entry) entry.data.rot = hotspot.rotY;
        }
        if (typeof hrSpacing === 'number' && Number.isFinite(hrSpacing)) {
            const next = Math.max(0, Math.min(40, hrSpacing));
            hotspot.hrSpacing = next;
            if (entry) {
                entry.data.hrSpacing = next;
                entry.el.style.setProperty('--hr-spacing', `${next}px`);
            }
        }
        if (typeof hrLinkSpacing === 'number' && Number.isFinite(hrLinkSpacing)) {
            const next = Math.max(0, Math.min(24, hrLinkSpacing));
            hotspot.hrLinkSpacing = next;
            if (entry) {
                entry.data.hrLinkSpacing = next;
                entry.el.style.setProperty('--hr-link-spacing', `${next}px`);
            }
        }
        if (entry) {
            entry.el._hrNatW = null;
            entry.el._hrNatExpanded = undefined;
            entry.el._hrSpacingKey = undefined;
            this.updatePositions();
        }
        return true;
    }

    /** HR Services hub — resize (1 = 100%). */
    setHrScale(id, scale) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.icon !== 'hrPill') return false;
        if (typeof scale !== 'number' || !Number.isFinite(scale)) return false;
        const next = Math.max(0.25, Math.min(2.5, scale));
        hotspot.scale = next;
        if (entry) {
            entry.data.scale = next;
            this.updatePositions();
        }
        return true;
    }

    /** HR Services hub — distance (higher = farther on the sphere). */
    setHrRadius(id, radius) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.icon !== 'hrPill') return false;
        if (typeof radius !== 'number' || !Number.isFinite(radius)) return false;
        const next = Math.max(160, Math.min(520, radius));
        hotspot.radius = next;
        if (entry) {
            entry.data.radius = next;
            this.updatePositions();
        }
        return true;
    }

    /** Floor arrow turn in pano space: 0 = straight (horizon), 90 = right, -90 = left */
    setArrowYaw(id, arrowYaw) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.type !== 'portal') return false;
        if (typeof arrowYaw !== 'number' || Number.isNaN(arrowYaw)) return false;
        let yaw = ((arrowYaw % 360) + 360) % 360;
        if (yaw > 180) yaw -= 360;
        yaw = Math.round(yaw * 10) / 10;
        hotspot.arrowYaw = yaw;
        if (entry) {
            entry.data.arrowYaw = yaw;
            // Screen CSS yaw is view-compensated so the arrow stays glued while panning
            this._applyPortalArrowScreenYaw(entry.el, entry.data);
        }
        return true;
    }

    /** v2 curve: chevron count + bend (0–100) + spacing (0.4–2 path multiplier) */
    setArrowCurveLayout(id, { arrowCount, arrowCurve, arrowSpacing } = {}) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || hotspot.type !== 'portal' || hotspot.arrowVersion !== 'v2') return false;

        if (typeof arrowCount === 'number') {
            hotspot.arrowCount = Math.max(3, Math.min(12, Math.round(arrowCount)));
        }
        if (typeof arrowCurve === 'number') {
            hotspot.arrowCurve = Math.max(0, Math.min(100, Math.round(arrowCurve)));
        }
        if (typeof arrowSpacing === 'number') {
            hotspot.arrowSpacing = Math.max(0.4, Math.min(2, Math.round(arrowSpacing * 100) / 100));
        }
        const count = typeof hotspot.arrowCount === 'number' ? hotspot.arrowCount : 6;
        const curve = typeof hotspot.arrowCurve === 'number' ? hotspot.arrowCurve : 100;
        const spacing = typeof hotspot.arrowSpacing === 'number' ? hotspot.arrowSpacing : 1;

        if (entry) {
            entry.data.arrowCount = count;
            entry.data.arrowCurve = curve;
            entry.data.arrowSpacing = spacing;
            const host = entry.el.querySelector('.portal-arrow-curve');
            if (host) {
                host.setAttribute('data-arrow-count', String(count));
                host.setAttribute('data-arrow-curve', String(curve));
                host.setAttribute('data-arrow-spacing', String(spacing));
                this._applyPortalArrowScreenYaw(entry.el, entry.data);
                const slots = HotspotManager.layoutArrowCurve(count, curve, spacing);
                host.innerHTML = slots.map((slot, i) => `
                    <div class="portal-curve-chevron" data-curve-i="${i}" style="${slot.style}" aria-hidden="true">
                        <svg viewBox="0 0 120 72" width="72" height="44">
                            <path d="M8 60 L60 8 L112 60 L88 60 L60 32 L32 60 Z"
                                  fill="#2F8FD6"
                                  stroke="#7EC8F0"
                                  stroke-width="3"
                                  stroke-linejoin="round"/>
                        </svg>
                    </div>
                `).join('');
            }
        }
        return true;
    }

    setLabelOffset(id, { labelOffsetY, labelOffsetX, playOffsetY, promptWidth } = {}) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot) return false;
        if (typeof labelOffsetY === 'number') hotspot.labelOffsetY = labelOffsetY;
        if (typeof labelOffsetX === 'number') hotspot.labelOffsetX = labelOffsetX;
        if (typeof playOffsetY === 'number') hotspot.playOffsetY = playOffsetY;
        if (typeof promptWidth === 'number') hotspot.promptWidth = promptWidth;
        if (entry) {
            if (typeof labelOffsetY === 'number') {
                entry.data.labelOffsetY = labelOffsetY;
                entry.el.style.setProperty('--label-offset-y', `${labelOffsetY}px`);
            }
            if (typeof labelOffsetX === 'number') {
                entry.data.labelOffsetX = labelOffsetX;
                entry.el.style.setProperty('--label-offset-x', `${labelOffsetX}px`);
            }
            if (typeof playOffsetY === 'number') {
                entry.data.playOffsetY = playOffsetY;
                entry.el.style.setProperty('--play-offset-y', `${playOffsetY}px`);
            }
            if (typeof promptWidth === 'number') {
                entry.data.promptWidth = promptWidth;
                entry.el.style.setProperty('--prompt-width', `${promptWidth}px`);
            }
        }
        return true;
    }

    /** Monitor / play-white hotspot — overall size (1 = 100%). */
    setMonitorScale(id, scale) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (!hotspot || (hotspot.icon !== 'monitor' && hotspot.icon !== 'ipad')) return false;
        if (typeof scale !== 'number' || !Number.isFinite(scale)) return false;
        const next = Math.max(0.25, Math.min(2.5, scale));
        hotspot.scale = next;
        if (entry) {
            entry.data.scale = next;
            entry.el.style.setProperty('--monitor-scale', String(next));
        }
        return true;
    }

    /** 57_D last-screen CEO / CHRO / Who / VMV plays — shared overall size. */
    setMapPlayScale(scale) {
        const ids = ['map_ceo_play', 'map_chro_play', 'map_who_play', 'map_vmv_play'];
        let ok = false;
        ids.forEach((id) => {
            if (this.setMonitorScale(id, scale)) ok = true;
        });
        return ok;
    }

    setHotspotHidden(id, hidden) {
        const hotspot = this.getHotspotById(id);
        const entry = this.elements.find((e) => e.data.id === id);
        if (hotspot) hotspot.hidden = !!hidden;
        if (entry) {
            entry.data.hidden = !!hidden;
            if (hidden) {
                entry.el.style.display = 'none';
                entry.el.setAttribute('aria-hidden', 'true');
            } else {
                entry.el.removeAttribute('aria-hidden');
            }
        }
        if (hotspot && this.viewer && (hotspot.type === 'avatar' || hotspot.glue)) {
            if (!hidden && !this.viewer.getSceneAvatarSettings(id)) {
                // CHRO unlock etc. — mesh was skipped while hidden; create now
                this.viewer.addSceneAvatar(hotspot);
            } else {
                this.viewer.setSceneAvatarHidden(id, !!hidden);
            }
        }
        this.updatePositions();
        return !!(hotspot || entry);
    }

    getHotspotById(id) {
        return this.hotspots.find((h) => h.id === id) || null;
    }

    setHotspotCoords(id, pitch, yaw) {
        const hotspot = this.getHotspotById(id);
        if (!hotspot) return false;
        hotspot.pitch = pitch;
        hotspot.yaw = yaw;
        if ((hotspot.type === 'avatar' || hotspot.glue) && this.viewer) {
            // Ensure 3D image exists (e.g. after scene load) then move it
            if (!this.viewer.getSceneAvatarSettings(id)) {
                this.viewer.addSceneAvatar(hotspot);
            } else {
                this.viewer.setSceneAvatarCoords(id, pitch, yaw);
            }
        }
        this.updatePositions();
        return true;
    }

    exportHotspotCoords() {
        return this.hotspots.map((h) => {
            const row = {
                id: h.id,
                label: h.label || h.id,
                pitch: Math.round(h.pitch),
                yaw: Math.round(h.yaw)
            };
            if (h.type === 'nametag') {
                row.rot = Math.round(h.rot || 0);
            }
            return row;
        });
    }
}

window.HotspotManager = HotspotManager;
