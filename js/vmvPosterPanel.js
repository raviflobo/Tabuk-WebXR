/**
 * Live HTML Vision / Mission / Values wall board — corner-pinned like Who We Are standee.
 * Full DOM rebuild of the iceberg poster (no flat board JPG).
 */
(function () {
    /* Tall niche ~1.87:1 — 2× screen pixels so projected type stays sharp */
    const PANEL_W = 960;
    const PANEL_H = 1800;
    const Pin = window.HtmlCornerPin;

    const VISION = 'To be a leading pharmaceutical company valued for its trusted and diversified products.';
    const MISSION = 'Investing in differentiated technologies to deliver high-quality, affordable generic medicines for better global healthcare';

    /* White PNG icons (transparent bg) — 3 section + 4 values */
    const ICON_V = '3';
    const iconSrc = (name) => `assets/images/vmv_icons/white_${name}.png?v=${ICON_V}`;
    const iconImg = (name, cls) =>
        `<img class="${cls}" src="${iconSrc(name)}" alt="" draggable="false" />`;

    const VALUES = [
        { id: 'integrity', label: 'Integrity', icon: 'integrity' },
        { id: 'results', label: 'Results', icon: 'results' },
        { id: 'respect', label: 'Respect for people', icon: 'respect' },
        { id: 'stakeholder', label: 'Stakeholder Centric', icon: 'stakeholder' }
    ];

    class VmvPosterPanel {
        constructor(viewer) {
            this.viewer = viewer;
            this.root = null;
            this.panel = null;
            this.visible = false;
            this.config = null;
            this._mount();
        }

        _mount() {
            let root = document.getElementById('vmv-poster-root');
            if (!root) {
                root = document.createElement('div');
                root.id = 'vmv-poster-root';
                document.body.appendChild(root);
            }
            this.root = root;

            const valueRows = VALUES.map((v) => `
                <li class="vmv-standee-value">
                    ${iconImg(v.icon, 'vmv-standee-value-icon')}
                    <span class="vmv-standee-value-label">${v.label}</span>
                    <span class="vmv-standee-value-line" aria-hidden="true"></span>
                </li>
            `).join('');

            root.innerHTML = `
                <div class="vmv-standee-panel" id="vmv-standee-panel" hidden aria-hidden="true">
                    <div class="vmv-standee-frame">
                        <div class="vmv-standee-inner">
                            <figure class="vmv-standee-iceberg" aria-hidden="true">
                                <img src="assets/images/vmv_iceberg_standee.png?v=2" alt="" draggable="false" />
                            </figure>
                            <div class="vmv-standee-scrim" aria-hidden="true"></div>
                            <div class="vmv-standee-waterline" aria-hidden="true"></div>

                            <header class="vmv-standee-logo-wrap">
                                <img class="vmv-standee-logo" src="assets/logo_en.png" alt="Tabuk Pharmaceuticals" draggable="false" />
                            </header>

                            <section class="vmv-standee-vision">
                                ${iconImg('vision', 'vmv-standee-section-icon')}
                                <h3 class="vmv-standee-section-title">Our Vision</h3>
                                <p class="vmv-standee-body">${VISION}</p>
                            </section>

                            <section class="vmv-standee-mission">
                                ${iconImg('mission', 'vmv-standee-section-icon')}
                                <h3 class="vmv-standee-section-title">Our Mission</h3>
                                <p class="vmv-standee-body">${MISSION}</p>
                            </section>

                            <section class="vmv-standee-values-head">
                                ${iconImg('values', 'vmv-standee-section-icon large')}
                                <h3 class="vmv-standee-section-title values">Our Values</h3>
                            </section>

                            <ul class="vmv-standee-values-list">
                                ${valueRows}
                            </ul>

                            <p class="vmv-standee-team" aria-hidden="true">ONE TABUK TEAM</p>
                        </div>
                    </div>
                </div>
            `;
            this.panel = document.getElementById('vmv-standee-panel');
        }

        setConfig(overlayData) {
            if (!overlayData || !overlayData.corners) {
                this.config = null;
                return;
            }
            this.config = {
                corners: {
                    tl: { ...overlayData.corners.tl },
                    tr: { ...overlayData.corners.tr },
                    br: { ...overlayData.corners.br },
                    bl: { ...overlayData.corners.bl }
                },
                rot: typeof overlayData.rot === 'number' ? overlayData.rot : 0,
                tiltTop: typeof overlayData.tiltTop === 'number' ? overlayData.tiltTop : 0,
                tiltBottom: typeof overlayData.tiltBottom === 'number' ? overlayData.tiltBottom : 0,
                radius: typeof overlayData.radius === 'number' ? overlayData.radius : 300
            };
        }

        _hidePanelNow() {
            if (!this.panel) return;
            this._fadingOut = false;
            this._facing = false;
            this._lastTransform = null;
            if (this._fadeTimer) {
                clearTimeout(this._fadeTimer);
                this._fadeTimer = null;
            }
            this.panel.classList.remove('is-on', 'is-fading-out');
            this.panel.classList.add('is-hiding');
            this.panel.style.transition = '';
            this.panel.style.opacity = '0';
            this.panel.style.pointerEvents = 'none';
            this.panel.style.transform = 'none';
            this.panel.hidden = true;
            requestAnimationFrame(() => {
                if (this.panel) this.panel.classList.remove('is-hiding');
            });
        }

        beginSceneCrossfade() {
            if (!this.panel) return;
            if (this._fadingOut) return;
            if (this.panel.hidden && !this.visible) return;

            this._fadingOut = true;
            this.visible = false;
            this._fadeOutMs = 0;
            if (this._fadeTimer) {
                clearTimeout(this._fadeTimer);
                this._fadeTimer = null;
            }
            this.panel.setAttribute('aria-hidden', 'true');
            this.panel.classList.remove('is-on', 'is-hiding');
            this.panel.classList.add('is-fading-out');
            this.panel.hidden = false;
            this.panel.style.pointerEvents = 'none';
            this.panel.style.transition = 'none';
            this.panel.style.opacity = '1';
        }

        setCrossfadeOpacity(outgoingOp) {
            if (!this.panel || !this._fadingOut) return;
            const op = Math.max(0, Math.min(1, Number(outgoingOp)));
            this.panel.style.opacity = String(op);
            if (op <= 0.001) this._hidePanelNow();
        }

        endSceneCrossfade() {
            if (!this._fadingOut) return;
            this._hidePanelNow();
        }

        setVisible(show, options = {}) {
            if (!this.panel) {
                this.visible = !!show;
                return;
            }
            if (show) {
                if (this._fadeTimer) {
                    clearTimeout(this._fadeTimer);
                    this._fadeTimer = null;
                }
                this._fadingOut = false;
                this._fadeOutMs = 0;
                this.panel.classList.remove('is-fading-out', 'is-hiding');
                this.visible = true;
                this.panel.setAttribute('aria-hidden', 'false');

                // Already pinned — refresh transform only (Navigate remount must not fade out→in)
                const alreadyOn = !this.panel.hidden && this.panel.classList.contains('is-on');
                if (alreadyOn && !options.force) {
                    this.panel.style.transition = '';
                    this.update();
                    return;
                }

                // Instant pin with the 360 — skip opacity fade that reads as "hidden then showing"
                this.panel.style.transition = 'none';
                this.panel.hidden = true;
                this.panel.classList.remove('is-on');
                this.panel.style.opacity = '0';
                this.panel.style.transform = 'none';
                this.update();
                if (this.panel && !this.panel.hidden) {
                    this.panel.style.opacity = '1';
                }
                requestAnimationFrame(() => {
                    if (this.panel) this.panel.style.transition = '';
                });
                return;
            }
            // Always force-hide (even mid crossfade) so return-from-VMV never leaves the board up
            this.visible = false;
            this.panel.setAttribute('aria-hidden', 'true');
            this._hidePanelNow();
        }

        update() {
            if (this._fadingOut) return;
            if (!this.visible || !this.panel || !this.config || !this.viewer || !Pin) {
                if (this.panel && !this.visible && !this.panel.hidden) this._hidePanelNow();
                return;
            }
            if (this.viewer.camera) this.viewer.camera.updateMatrixWorld(true);

            let corners = Pin.effectiveCorners(
                this.config.corners,
                this.config.tiltTop,
                this.config.tiltBottom
            );
            corners = Pin.applyRot(this.viewer, corners, this.config.rot, this.config.radius);

            const screen = Pin.planarScreenCorners(this.viewer, corners, this.config.radius);
            if (!screen) {
                // Keep logical visibility but don't flash unpinned at 0,0
                this.panel.hidden = true;
                this.panel.classList.remove('is-on');
                this.panel.style.opacity = '0';
                this.panel.style.transform = 'none';
                return;
            }
            const { tl, tr, br, bl } = screen;
            if ([tl, tr, br, bl].some((p) => !p || !p.visible)) {
                this.panel.hidden = true;
                this.panel.classList.remove('is-on');
                this.panel.style.opacity = '0';
                this.panel.style.transform = 'none';
                return;
            }

            const m = Pin.matrix3dFromCorners(
                PANEL_W,
                PANEL_H,
                { x: tl.x, y: tl.y },
                { x: tr.x, y: tr.y },
                { x: br.x, y: br.y },
                { x: bl.x, y: bl.y }
            );
            if (!m) {
                this.panel.hidden = true;
                this.panel.classList.remove('is-on');
                this.panel.style.opacity = '0';
                this.panel.style.transform = 'none';
                return;
            }

            this._facing = true;
            this._lastTransform = `matrix3d(${m.join(',')})`;
            this.panel.hidden = false;
            this.panel.style.transform = this._lastTransform;
            this.panel.style.pointerEvents = 'none';
            this.panel.classList.add('is-on');
            this.panel.style.opacity = '';
        }
    }

    window.VmvPosterPanel = VmvPosterPanel;
})();
