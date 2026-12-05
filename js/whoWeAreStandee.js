/**
 * Live HTML Who We Are standee panel — pinned to 4 pitch/yaw corners.
 * Vector/HTML design (no exported banner JPEG) so text stays sharp at any angle.
 */
(function () {
    /* Match physical 2×5 roll-up (W:H = 2:5) so camera warp doesn’t squeeze */
    const PANEL_W = 320;
    const PANEL_H = 800;

    /** Solve Ax=b (Gaussian elimination). */
    function solve(A, b) {
        const n = b.length;
        const M = A.map((row, i) => row.concat([b[i]]));
        for (let col = 0; col < n; col += 1) {
            let pivot = col;
            for (let r = col + 1; r < n; r += 1) {
                if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
            }
            if (Math.abs(M[pivot][col]) < 1e-10) return null;
            if (pivot !== col) {
                const tmp = M[col];
                M[col] = M[pivot];
                M[pivot] = tmp;
            }
            const div = M[col][col];
            for (let c = col; c <= n; c += 1) M[col][c] /= div;
            for (let r = 0; r < n; r += 1) {
                if (r === col) continue;
                const f = M[r][col];
                for (let c = col; c <= n; c += 1) M[r][c] -= f * M[col][c];
            }
        }
        return M.map((row) => row[n]);
    }

    /**
     * CSS matrix3d mapping a W×H rectangle → 4 destination screen points (tl,tr,br,bl).
     * From Frank Lin / general homography → CSS matrix3d.
     */
    function matrix3dFromCorners(w, h, tl, tr, br, bl) {
        const src = [
            { x: 0, y: 0 },
            { x: w, y: 0 },
            { x: w, y: h },
            { x: 0, y: h }
        ];
        const dst = [tl, tr, br, bl];
        const A = [];
        const b = [];
        for (let i = 0; i < 4; i += 1) {
            const s = src[i];
            const d = dst[i];
            A.push([s.x, s.y, 1, 0, 0, 0, -s.x * d.x, -s.y * d.x]);
            b.push(d.x);
            A.push([0, 0, 0, s.x, s.y, 1, -s.x * d.y, -s.y * d.y]);
            b.push(d.y);
        }
        const h8 = solve(A, b);
        if (!h8) return null;
        // Row-major homography [[h0,h1,h2],[h3,h4,h5],[h6,h7,1]] → CSS matrix3d (column-major)
        return [
            h8[0], h8[3], 0, h8[6],
            h8[1], h8[4], 0, h8[7],
            0, 0, 1, 0,
            h8[2], h8[5], 0, 1
        ].map((n) => (Math.abs(n) < 1e-10 ? 0 : Number(n)));
    }

    function effectiveCorners(base, tiltTop, tiltBottom) {
        const tTop = Number(tiltTop) || 0;
        const tBot = Number(tiltBottom) || 0;
        return {
            tl: { pitch: base.tl.pitch - tTop * 0.5, yaw: base.tl.yaw },
            tr: { pitch: base.tr.pitch + tTop * 0.5, yaw: base.tr.yaw },
            br: { pitch: base.br.pitch + tBot * 0.5, yaw: base.br.yaw },
            bl: { pitch: base.bl.pitch - tBot * 0.5, yaw: base.bl.yaw }
        };
    }

    /** Apply in-plane rot around center in pitch/yaw space via 3D vectors (viewer helper). */
    function applyRot(viewer, corners, rotDeg, radius) {
        if (!viewer || !window.THREE || !Math.abs(rotDeg)) return corners;
        const THREE = window.THREE;
        const scale = (radius || 370) / 500;
        const order = ['tl', 'tr', 'br', 'bl'];
        const vecs = order.map((key) => {
            const c = corners[key];
            return viewer.coordsToVector3(c.pitch, c.yaw).multiplyScalar(scale);
        });
        const center = new THREE.Vector3()
            .add(vecs[0]).add(vecs[1]).add(vecs[2]).add(vecs[3])
            .multiplyScalar(0.25);
        const edgeA = new THREE.Vector3().subVectors(vecs[1], vecs[0]);
        const edgeB = new THREE.Vector3().subVectors(vecs[3], vecs[0]);
        const normal = new THREE.Vector3().crossVectors(edgeA, edgeB).normalize();
        if (normal.lengthSq() < 1e-8) return corners;
        const q = new THREE.Quaternion().setFromAxisAngle(normal, THREE.MathUtils.degToRad(rotDeg));
        const out = {};
        order.forEach((key, i) => {
            const v = vecs[i].clone().sub(center).applyQuaternion(q).add(center).normalize();
            const clampedY = Math.max(-1, Math.min(1, v.y));
            const phi = Math.acos(clampedY);
            let pitch = 90 - THREE.MathUtils.radToDeg(phi);
            pitch = Math.max(-85, Math.min(85, pitch));
            let yaw = THREE.MathUtils.radToDeg(Math.atan2(v.z, v.x));
            yaw = ((yaw % 360) + 360) % 360;
            out[key] = { pitch, yaw };
        });
        return out;
    }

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
                                <div class="who-footer-sci" role="img" aria-label="Pharmaceutical laboratory"></div>
                                <div class="who-footer-net" role="img" aria-label="Global network"></div>
                            </div>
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
            this._facing = false;
            this._hideFrames = 0;
            this._lastTransform = null;
            this.panel.classList.remove('is-on');
            this.panel.classList.add('is-hiding');
            this.panel.style.opacity = '0';
            this.panel.style.pointerEvents = 'none';
            this.panel.style.transform = 'none';
            this.panel.hidden = true;
            // Allow soft fade-in next time; keep hide instant
            requestAnimationFrame(() => {
                if (this.panel) this.panel.classList.remove('is-hiding');
            });
        }

        setVisible(show) {
            this.visible = !!show;
            if (!this.panel) return;
            this.panel.setAttribute('aria-hidden', this.visible ? 'false' : 'true');
            if (!this.visible) {
                this._hidePanelNow();
            }
        }

        update() {
            if (!this.visible || !this.panel || !this.config || !this.viewer) {
                if (this.panel && !this.visible) this._hidePanelNow();
                return;
            }
            // Project with the same camera matrix used for this rendered frame
            if (this.viewer.camera) this.viewer.camera.updateMatrixWorld(true);

            let corners = effectiveCorners(
                this.config.corners,
                this.config.tiltTop,
                this.config.tiltBottom
            );
            corners = applyRot(this.viewer, corners, this.config.rot, this.config.radius);

            const tl = this.viewer.projectToScreen(corners.tl.pitch, corners.tl.yaw);
            const tr = this.viewer.projectToScreen(corners.tr.pitch, corners.tr.yaw);
            const br = this.viewer.projectToScreen(corners.br.pitch, corners.br.yaw);
            const bl = this.viewer.projectToScreen(corners.bl.pitch, corners.bl.yaw);
            const pts = [tl, tr, br, bl];
            const visibleCount = pts.filter((p) => p.visible).length;

            // Need all 4 corners in front — otherwise hide instantly (no ghost fade
            // when CHRO look settles on the TV and standee goes behind)
            if (visibleCount < 4) {
                this._hidePanelNow();
                return;
            }

            const m = matrix3dFromCorners(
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
            const next = `matrix3d(${m.join(',')})`;
            this._lastTransform = next;
            this.panel.hidden = false;
            this.panel.style.transform = next;
            this.panel.style.pointerEvents = 'none';
            this.panel.classList.add('is-on');
            this.panel.style.opacity = '';
        }
    }

    window.WhoWeAreStandee = WhoWeAreStandee;
})();
