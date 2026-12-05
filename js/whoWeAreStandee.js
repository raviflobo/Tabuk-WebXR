/**
 * Live HTML Who We Are standee panel — pinned to 4 pitch/yaw corners.
 * Vector/HTML design so text stays sharp; warp updated every frame from camera.
 */
(function () {
    const PANEL_W = 320;
    const PANEL_H = 800;
    const Pin = window.HtmlCornerPin;

    class WhoWeAreStandee {
        constructor(viewer) {
            this.viewer = viewer;
            this.root = null;
            this.panel = null;
            this.visible = false;
            this.config = null;
            this._mount();
        }

        _mount() {
            let root = document.getElementById('who-we-are-standee-root');
            if (!root) {
                root = document.createElement('div');
                root.id = 'who-we-are-standee-root';
                document.body.appendChild(root);
            }
            this.root = root;
            root.innerHTML = `
                <div class="who-standee-panel" id="who-standee-panel" hidden aria-hidden="true">
                    <div class="who-standee-inner">
                        <div class="who-standee-accent top">
                            <svg viewBox="0 0 320 130" preserveAspectRatio="none" aria-hidden="true">
                                <defs>
                                    <linearGradient id="whoTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                        <stop offset="0%" stop-color="#1a4068"/>
                                        <stop offset="38%" stop-color="#2f6d8a"/>
                                        <stop offset="72%" stop-color="#4aaf9a"/>
                                        <stop offset="100%" stop-color="#9ad06a"/>
                                    </linearGradient>
                                </defs>
                                <path fill="url(#whoTopGrad)" d="M0 0h320v58c-70 62-150 48-320 18V0z"/>
                            </svg>
                            <div class="who-standee-logo-wrap">
                                <img class="who-standee-logo" src="assets/images/who_standee_logo.png" alt="Tabuk Pharmaceuticals" draggable="false" />
                            </div>
                        </div>

                        <header class="who-standee-header">
                            <h2 class="who-standee-title">
                                <span class="who">WHO</span>
                                <span class="we">WE ARE</span>
                            </h2>
                            <div class="who-standee-rule" aria-hidden="true"></div>
                            <p class="who-standee-tagline">Innovation · Quality · Global Health</p>
                        </header>

                        <div class="who-standee-grid">
                            <article class="who-standee-metric">
                                <div class="who-badge-wrap">
                                    <span class="who-ring outer"></span>
                                    <span class="who-ring mid"></span>
                                    <div class="who-badge">
                                        <svg viewBox="0 0 64 64" aria-hidden="true">
                                            <path d="M12 48c5 7 15 10 24 10h10c7 0 13-2 16-5"/>
                                            <path d="M10 44h13l4-6 6 4 5-8 4 3"/>
                                            <path d="M28 10h11v30H28zM39 16h11v24H39z"/>
                                            <path d="M31 6h5v4M42 12h5v4"/>
                                            <path d="M31 18h5M31 24h5M31 30h5M42 22h5M42 28h5"/>
                                        </svg>
                                    </div>
                                </div>
                                <p class="who-metric-label">Founded</p>
                                <p class="who-metric-value">1994</p>
                            </article>

                            <article class="who-standee-metric">
                                <div class="who-badge-wrap">
                                    <span class="who-ring outer"></span>
                                    <span class="who-ring mid"></span>
                                    <div class="who-badge">
                                        <svg viewBox="0 0 64 64" aria-hidden="true">
                                            <path d="M15 24c2-9 11-14 21-14 10 0 17 5 21 12l2 3c2 4 1 8-2 12-4 6-11 10-18 11-8 2-16 0-21-5-4-4-6-9-3-14z"/>
                                            <rect x="29" y="22" width="10" height="18" rx="1.6"/>
                                            <path d="M31 22v-4h6v4M32 29h4M34 27v8"/>
                                            <circle class="fill" cx="21" cy="42" r="2.8"/>
                                            <circle class="fill" cx="46" cy="40" r="2.8"/>
                                        </svg>
                                    </div>
                                </div>
                                <p class="who-metric-label">Largest Private</p>
                                <p class="who-metric-value">Pharma in KSA</p>
                            </article>

                            <article class="who-standee-metric">
                                <div class="who-badge-wrap">
                                    <span class="who-ring outer"></span>
                                    <span class="who-ring mid"></span>
                                    <div class="who-badge">
                                        <svg viewBox="0 0 64 64" aria-hidden="true">
                                            <circle cx="32" cy="13" r="5"/>
                                            <circle cx="15" cy="18" r="4"/>
                                            <circle cx="49" cy="18" r="4"/>
                                            <path d="M21 31c0-4 5-7 11-7s11 3 11 7v4H21z"/>
                                            <path d="M7 34c1-3 4-5 9-6M57 34c-1-3-4-5-9-6"/>
                                            <circle cx="32" cy="48" r="8"/>
                                            <circle cx="32" cy="48" r="3"/>
                                            <path d="M32 38.8v2.2M32 55v2.2M41.2 48h2.2M20.6 48h2.2"/>
                                            <path d="M28.4 48.3l2.5 2.5 5-5.2" stroke-width="2.4"/>
                                        </svg>
                                    </div>
                                </div>
                                <p class="who-metric-label">Professionals</p>
                                <p class="who-metric-value">2,400+</p>
                            </article>

                            <article class="who-standee-metric">
                                <div class="who-badge-wrap">
                                    <span class="who-ring outer"></span>
                                    <span class="who-ring mid"></span>
                                    <div class="who-badge">
                                        <svg viewBox="0 0 64 64" aria-hidden="true">
                                            <circle cx="30" cy="30" r="15.5"/>
                                            <ellipse cx="30" cy="30" rx="6.5" ry="15.5"/>
                                            <path d="M14.5 30h31M16.5 22.5h27M16.5 37.5h27"/>
                                            <ellipse cx="42" cy="36" rx="14.5" ry="7.5" transform="rotate(-28 42 36)" stroke="#9fd24a" stroke-width="2.3"/>
                                            <circle class="fill" cx="50" cy="28" r="3"/>
                                        </svg>
                                    </div>
                                </div>
                                <p class="who-metric-label">MENA Countries</p>
                                <p class="who-metric-value">17+</p>
                            </article>
                        </div>

                        <footer class="who-standee-footer">
                            <div class="who-footer-media">
                                <img class="who-footer-sci" src="assets/images/who_standee_footer_lab.jpg" alt="" draggable="false" />
                                <img class="who-footer-net" src="assets/images/who_standee_footer_network.jpg" alt="" draggable="false" />
                            </div>
                            <div class="who-footer-wave" aria-hidden="true"></div>
                        </footer>
                    </div>
                </div>
            `;
            this.panel = document.getElementById('who-standee-panel');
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
                radius: typeof overlayData.radius === 'number' ? overlayData.radius : 370
            };
        }

        _hidePanelNow() {
            if (!this.panel) return;
            this._fadingOut = false;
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

        /**
         * Begin crossfade with the 360 dissolve — freeze pin; opacity driven by
         * setCrossfadeOpacity(outgoing) each dissolve frame.
         */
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

        /** Match outgoing sphere opacity (1 → 0) during dissolve smoothstep. */
        setCrossfadeOpacity(outgoingOp) {
            if (!this.panel || !this._fadingOut) return;
            const op = Math.max(0, Math.min(1, Number(outgoingOp)));
            this.panel.style.opacity = String(op);
            if (op <= 0.001) this._hidePanelNow();
        }

        /** Finish crossfade if dissolve ended while still partially visible. */
        endSceneCrossfade() {
            if (!this._fadingOut) return;
            this._hidePanelNow();
        }

        setVisible(show) {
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
                this.panel.style.transition = '';
                this.visible = true;
                this.panel.setAttribute('aria-hidden', 'false');
                // Stay off-screen until update() has a valid corner pin (avoids top-left flash)
                this.panel.hidden = true;
                this.panel.classList.remove('is-on');
                this.panel.style.opacity = '0';
                this.panel.style.transform = 'none';
                this.update();
                return;
            }
            // Always force-hide (even mid crossfade) so corridor / lift never keep the standee
            this.visible = false;
            this.panel.setAttribute('aria-hidden', 'true');
            this._hidePanelNow();
        }

        update() {
            // While fading with scene dissolve, keep last transform frozen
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

            // Planar 3D → screen (avoids non-planar sphere pins folding into a ghost copy)
            const screen = Pin.planarScreenCorners(this.viewer, corners, this.config.radius);
            if (!screen) {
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

            this.panel.hidden = false;
            this.panel.style.transform = `matrix3d(${m.join(',')})`;
            this.panel.style.pointerEvents = 'none';
            this.panel.classList.remove('is-hiding');
            this.panel.classList.add('is-on');
            this.panel.style.opacity = '';
        }
    }

    window.WhoWeAreStandee = WhoWeAreStandee;
})();
