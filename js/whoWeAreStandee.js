/**
 * Who We Are 16:9 poster — corner-pinned panel using framed design artwork.
 */
(function () {
    /* Native art size ≈ 16:9 (1653×919) */
    const PANEL_W = 1653;
    const PANEL_H = 919;
    const Pin = window.HtmlCornerPin;
    const POSTER_SRC = 'assets/images/who_we_are_framed_16x9.png?v=9';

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
                    <img
                        class="who-standee-poster"
                        src="${POSTER_SRC}"
                        alt="Who We Are — Founded 1994, largest private pharma in KSA, 2,400+ professionals, 17+ MENA countries"
                        width="${PANEL_W}"
                        height="${PANEL_H}"
                        draggable="false"
                        decoding="async"
                    />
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
                this.panel.hidden = true;
                this.panel.classList.remove('is-on');
                this.panel.style.opacity = '0';
                this.panel.style.transform = 'none';
                this.update();
                return;
            }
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
