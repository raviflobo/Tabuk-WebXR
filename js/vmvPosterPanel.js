/**
 * Live HTML Vision / Mission / Values wall board — corner-pinned like Who We Are standee.
 * Full DOM rebuild of the iceberg poster (no flat board JPG).
 */
(function () {
    /* Portrait board ~3:4 — matches photo-frame poster */
    const PANEL_W = 450;
    const PANEL_H = 600;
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
                                <img src="assets/images/vmv_iceberg_frame_bg.png?v=1" alt="" draggable="false" />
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
            this._facing = false;
            this._lastTransform = null;
            this.panel.classList.remove('is-on');
            this.panel.classList.add('is-hiding');
            this.panel.style.opacity = '0';
            this.panel.style.pointerEvents = 'none';
            this.panel.style.transform = 'none';
            this.panel.hidden = true;
            requestAnimationFrame(() => {
                if (this.panel) this.panel.classList.remove('is-hiding');
            });
        }

        setVisible(show) {
            this.visible = !!show;
            if (!this.panel) return;
            this.panel.setAttribute('aria-hidden', this.visible ? 'false' : 'true');
            if (!this.visible) this._hidePanelNow();
        }

        update() {
            if (!this.visible || !this.panel || !this.config || !this.viewer || !Pin) {
                if (this.panel && !this.visible) this._hidePanelNow();
                return;
            }
            if (this.viewer.camera) this.viewer.camera.updateMatrixWorld(true);

            let corners = Pin.effectiveCorners(
                this.config.corners,
                this.config.tiltTop,
                this.config.tiltBottom
            );
            corners = Pin.applyRot(this.viewer, corners, this.config.rot, this.config.radius);

            const tl = this.viewer.projectToScreen(corners.tl.pitch, corners.tl.yaw);
            const tr = this.viewer.projectToScreen(corners.tr.pitch, corners.tr.yaw);
            const br = this.viewer.projectToScreen(corners.br.pitch, corners.br.yaw);
            const bl = this.viewer.projectToScreen(corners.bl.pitch, corners.bl.yaw);
            const visibleCount = [tl, tr, br, bl].filter((p) => p.visible).length;

            if (visibleCount < 4) {
                this._hidePanelNow();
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
                this._hidePanelNow();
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
