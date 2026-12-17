/**
 * Level 3 UI — leadership grid/detail, HR hub + panels, Next Steps scroll.
 * Attaches helpers onto WebXRApp.prototype after app.js loads.
 */
(function () {
    const DATA = () => window.LEVEL3_DATA || {};

    function iconSvg(kind) {
        const common = 'viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
        switch (kind) {
            case 'briefcase':
                return `<svg ${common}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/></svg>`;
            case 'handshake':
                return `<svg ${common}><path d="M11 17l-2 2a2.5 2.5 0 0 1-3.5-3.5l5.5-5.5"/><path d="M13 7l2-2a2.5 2.5 0 0 1 3.5 3.5L13 14"/><path d="M8 12l3 3"/><path d="M14 8l-1.5 1.5"/></svg>`;
            case 'laptop':
                return `<svg ${common}><rect x="3" y="4" width="18" height="12" rx="1"/><path d="M2 20h20"/></svg>`;
            case 'team':
                return `<svg ${common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
            case 'graduate':
                return `<svg ${common}><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>`;
            case 'chart':
                return `<svg ${common}><path d="M3 3v18h18"/><path d="M7 14l4-4 3 3 5-6"/></svg>`;
            case 'signpost':
                return `<svg ${common}><path d="M12 3v18"/><path d="M4 8h10l2 2-2 2H4z"/><path d="M20 14H10l-2 2 2 2h10z"/></svg>`;
            case 'people':
                return `<svg ${common}><circle cx="9" cy="8" r="3"/><circle cx="16" cy="9" r="2.5"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><path d="M15 15c2.2 0 4 1.3 4 3.5V20"/><path d="M12 4.5l1 2 2 .3-1.5 1.4.4 2.1L12 9.2l-1.9 1.1.4-2.1L9 6.8l2-.3z"/></svg>`;
            case 'sprout':
                return `<svg ${common}><path d="M12 22V11"/><path d="M12 11c-4-1-6-4-6-8 5 0 6 3 6 8z"/><path d="M12 13c4-1 6-4 6-7-4 0-6 2-6 7z"/></svg>`;
            case 'onboard':
                return `<svg ${common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/></svg>`;
            case 'grow':
                return `<svg ${common}><path d="M12 22V11"/><path d="M12 11c-4-1-6-4-6-8 5 0 6 3 6 8z"/><path d="M12 13c4-1 6-4 6-7-4 0-6 2-6 7z"/></svg>`;
            case 'peopletech':
                return `<svg ${common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 0v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
            default:
                return `<svg ${common}><circle cx="12" cy="12" r="9"/></svg>`;
        }
    }

    function openCinematic(overlayId, bodyClass) {
        const overlay = document.getElementById(overlayId);
        if (!overlay) return null;
        document.body.classList.add('is-level3-popup-open');
        overlay.hidden = false;
        overlay.className = `timeline-cinematic level3-cinematic${bodyClass ? ` ${bodyClass}` : ''}`;
        requestAnimationFrame(() => overlay.classList.add('is-open'));
        return overlay;
    }

    function closeCinematic(overlayId, app, restore) {
        const overlay = document.getElementById(overlayId);
        if (!overlay) return;
        overlay.className = 'timeline-cinematic level3-cinematic';
        overlay.hidden = true;
        document.body.classList.remove(
            'is-level3-popup-open',
            'is-level3-next-steps-open',
            'is-level3-peopletech-maximized'
        );
        if (restore !== false && app) {
            app._restoreHotspotsHudVisibility();
            const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.level3;
            if (scene && app.currentSceneId === 'level3' && app.hotspots) {
                app.hotspots.setHotspots(app._buildHotspotList(scene));
            }
            if (typeof app.syncLevel3HrHub === 'function') app.syncLevel3HrHub();
        }
    }

    function attachLevel3Methods(proto) {
        proto.initLevel3Ui = function initLevel3Ui() {
            if (this._level3UiReady) return;
            this._level3UiReady = true;
            if (typeof this.level3Step !== 'number') this.level3Step = 1;
            this.level3LeadersVisited = this.level3LeadersVisited || new Set();
            this.level3LeadershipDone = !!this.level3LeadershipDone;
            this.level3HrVisited = this.level3HrVisited || new Set();
            this.level3HrDone = !!this.level3HrDone;
            this.level3HrHubExpanded = !!this.level3HrHubExpanded;

            const bindClose = (id, fn) => {
                const btn = document.getElementById(id);
                if (btn) btn.addEventListener('click', () => fn.call(this));
            };
            bindClose('level3-leadership-close', this.closeLevel3LeadershipPopup);
            bindClose('level3-onboarding-close', this.closeLevel3OnboardingPopup);
            bindClose('level3-growing-close', this.closeLevel3GrowingPopup);
            bindClose('level3-peopletech-close', this.closeLevel3PeopleTechPopup);
            const ptMaximize = document.getElementById('level3-peopletech-maximize');
            if (ptMaximize && !ptMaximize._ptMaxBound) {
                ptMaximize._ptMaxBound = true;
                ptMaximize.addEventListener('click', () => this.toggleLevel3PeopleTechMaximize());
            }
            const nsDone = document.getElementById('level3-next-steps-done');
            if (nsDone) nsDone.addEventListener('click', () => this.finishLevel3NextStepsToStart());
            const nsMaximize = document.getElementById('level3-next-steps-maximize');
            if (nsMaximize && !nsMaximize._nsMaxBound) {
                nsMaximize._nsMaxBound = true;
                nsMaximize.addEventListener('click', () => this.toggleLevel3NextStepsMaximize());
            }
            const nsPrev = document.getElementById('level3-next-steps-prev');
            const nsNext = document.getElementById('level3-next-steps-next');
            if (nsPrev) nsPrev.addEventListener('click', () => this.setLevel3NextStepsSlide((this.level3NsSlide || 0) - 1));
            if (nsNext) nsNext.addEventListener('click', () => this.setLevel3NextStepsSlide((this.level3NsSlide || 0) + 1));
            const nsDots = document.querySelector('#level3-next-steps-overlay .level3-ns-dots');
            if (nsDots && !nsDots._nsDotsBound) {
                nsDots._nsDotsBound = true;
                nsDots.addEventListener('click', (e) => {
                    const btn = e.target.closest('[data-ns-goto]');
                    if (!btn) return;
                    const idx = Number(btn.getAttribute('data-ns-goto'));
                    if (Number.isFinite(idx)) this.setLevel3NextStepsSlide(idx);
                });
            }
            const nsHint = document.getElementById('level3-ns-scroll-hint');
            if (nsHint && !nsHint._nsHintBound) {
                nsHint._nsHintBound = true;
                nsHint.addEventListener('click', () => {
                    const slides = document.querySelectorAll('#level3-next-steps-overlay .level3-ns-slide');
                    const next = Math.min(slides.length - 1, (this.level3NsSlide || 0) + 1);
                    this.setLevel3NextStepsSlide(next);
                });
            }
            const nsSlider = document.getElementById('level3-ns-slider');
            if (nsSlider && !nsSlider._nsScrollBound) {
                nsSlider._nsScrollBound = true;
                let ticking = false;
                nsSlider.addEventListener('scroll', () => {
                    if (ticking) return;
                    ticking = true;
                    requestAnimationFrame(() => {
                        ticking = false;
                        if (typeof this.syncLevel3NextStepsFromScroll === 'function') {
                            this.syncLevel3NextStepsFromScroll();
                        }
                    });
                }, { passive: true });
            }

            const hub = document.getElementById('level3-hr-hub');
            if (hub) {
                hub.addEventListener('click', (e) => {
                    const btn = e.target.closest('[data-hr-action]');
                    if (!btn) return;
                    const action = btn.getAttribute('data-hr-action');
                    if (action === 'onboarding') this.openLevel3OnboardingPopup();
                    else if (action === 'growing') this.openLevel3GrowingPopup();
                    else if (action === 'peopletech') this.openLevel3PeopleTechPopup();
                });
            }

            const grid = document.getElementById('level3-leadership-grid');
            if (grid) {
                grid.addEventListener('click', (e) => {
                    const card = e.target.closest('[data-leader-id]');
                    if (!card) return;
                    this.openLevel3LeaderDetail(card.getAttribute('data-leader-id'));
                });
            }
            const back = document.getElementById('level3-leadership-back');
            if (back) {
                back.addEventListener('click', () => this.showLevel3LeadershipGrid());
            }
        };

        proto.revealLevel3Step = function revealLevel3Step(step) {
            this.level3Step = step;
            if (step !== 3) {
                /* keep leadershipDone once earned */
            }
            // HR hub lives on step 4 now — close HR panels when leaving it
            if (step !== 4) {
                this.closeLevel3HrContentPopups({ restore: false });
            }
            this.hideReceptionTip();
            this.closeLevel3LeadershipPopup({ restoreScene: false });
            this.closeLevel3NextStepsPopup({ restoreScene: false });

            // Never carry Level 1 Who We Are / white TVs / VMV board onto Leadership etc.
            if (typeof this._clearReceptionSceneOverlays === 'function') {
                this._clearReceptionSceneOverlays();
            }

            const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.level3;
            if (!scene || this.currentSceneId !== 'level3' || !this.hotspots) return;

            this._restoreHotspotsHudVisibility();
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays([]);
            }
            this.syncLevel3HrHub();

            const slideId = `level3_step${step}`;
            const slideIdx = (this._devSlides || []).findIndex((s) => s.id === slideId);
            if (slideIdx >= 0) {
                this._devSlideIndex = slideIdx;
                this._updateDevSlideLabel();
                this._syncFlowNavigatorCurrent();
            }
            if (this.devPanelOpen) {
                this.refreshDevHotspotList();
            }
            this.syncDevOrientationPanel();
        };

        proto._refreshLevel3Hotspots = function _refreshLevel3Hotspots() {
            if (this.currentSceneId !== 'level3' || !this.hotspots || !window.COURSE_DATA?.scenes?.level3) return;
            // Rebuild single stuck HR hub (expanded/visited baked into hotspot data)
            this.hotspots.setHotspots(this._buildHotspotList(window.COURSE_DATA.scenes.level3));
        };

        /** Toggle HR option links in place — avoids remount stretch of the main pill. */
        proto._applyLevel3HrHubDomExpanded = function _applyLevel3HrHubDomExpanded(expanded) {
            if (!this.hotspots || !this.hotspots.elements) return false;
            const entry = this.hotspots.elements.find(
                (e) => e.data && e.data.id === 'level3_hr_services'
            );
            if (!entry || !entry.el) return false;
            entry.data.hrExpanded = !!expanded;
            entry.el.classList.toggle('is-hr-expanded', !!expanded);
            const links = entry.el.querySelector('.hr-pill-links');
            if (links) links.hidden = !expanded;
            const main = entry.el.querySelector('.hr-pill-main');
            if (main) main.setAttribute('aria-expanded', expanded ? 'true' : 'false');
            // Force wall-stick remasure so W×H matches content (no matrix stretch)
            entry.el._hrNatW = null;
            entry.el._hrNatExpanded = undefined;
            if (typeof this.hotspots.updatePositions === 'function') {
                this.hotspots.updatePositions();
            }
            return true;
        };

        proto.setLevel3HrHubExpanded = function setLevel3HrHubExpanded(expanded) {
            this.level3HrHubExpanded = !!expanded;
            // Legacy 2D hub stays hidden — options are 3D hotspots in the 360
            const hub = document.getElementById('level3-hr-hub');
            if (hub) {
                hub.hidden = true;
                hub.classList.remove('is-visible', 'is-expanded', 'is-links-in');
            }
            if (!this._applyLevel3HrHubDomExpanded(!!expanded)) {
                this._refreshLevel3Hotspots();
            }
        };

        proto.toggleLevel3HrHubExpanded = function toggleLevel3HrHubExpanded() {
            this.setLevel3HrHubExpanded(!this.level3HrHubExpanded);
        };

        /**
         * After all three HR options on Toward HR (step 4): unlock Your Next Steps.
         */
        proto.unlockLevel3HrNextArrow = function unlockLevel3HrNextArrow() {
            this.level3HrDone = true;
            this._refreshLevel3Hotspots();
            if (this.devPanelOpen && typeof this.refreshDevHotspotList === 'function') {
                this.refreshDevHotspotList();
            }
        };

        proto._level3HrAllVisited = function _level3HrAllVisited() {
            const visited = this.level3HrVisited || new Set();
            return visited.has('onboarding')
                && visited.has('growing')
                && visited.has('peopletech');
        };

        /**
         * After the third HR panel closes — unlock Next Steps, collapse hub, smooth pan to it.
         */
        proto._maybePanToLevel3NextStepsAfterHr = function _maybePanToLevel3NextStepsAfterHr() {
            if (this.currentSceneId !== 'level3' || this.level3Step !== 4) return;
            if (!this._level3HrAllVisited()) return;
            if (this._level3HrNextStepsPanDone) return;
            this._level3HrNextStepsPanDone = true;
            this.unlockLevel3HrNextArrow();
            if (typeof this.setLevel3HrHubExpanded === 'function') {
                this.setLevel3HrHubExpanded(false);
            }
            if (typeof this._smoothLookToHotspotAfterVideo === 'function') {
                this._smoothLookToHotspotAfterVideo('level3_next_steps', { useHotspotPos: true });
            }
        };

        proto.syncLevel3HrHub = function syncLevel3HrHub() {
            const hub = document.getElementById('level3-hr-hub');
            if (hub) {
                hub.hidden = true;
                hub.classList.remove('is-visible', 'is-expanded', 'is-links-in');
            }
            const onLevel3HrStep = this.currentSceneId === 'level3' && this.level3Step === 4;
            // Leaving Toward HR — reset so next visit starts with options closed
            if (!onLevel3HrStep) {
                this.level3HrHubExpanded = false;
                return;
            }
            // Popup open — hide hub but keep expanded so close restores the three options
            if (document.body.classList.contains('is-level3-popup-open')) {
                return;
            }
            // Remount while preserving open/closed — only HR Services toggles collapse
            this._refreshLevel3Hotspots();
        };

        proto.markLevel3HrVisited = function markLevel3HrVisited(key) {
            this.level3HrVisited.add(key);
            // Refresh visited ticks; Next Steps unlocks only after all three (on close + pan)
            this._refreshLevel3Hotspots();
        };

        proto.closeLevel3HrContentPopups = function closeLevel3HrContentPopups(opts = {}) {
            this.closeLevel3OnboardingPopup({ restoreScene: false });
            this.closeLevel3GrowingPopup({ restoreScene: false });
            this.closeLevel3PeopleTechPopup({ restoreScene: false });
            if (opts.restore !== false) {
                this._restoreHotspotsHudVisibility();
                this.syncLevel3HrHub();
            }
        };

        proto.renderLevel3LeadershipGrid = function renderLevel3LeadershipGrid() {
            const grid = document.getElementById('level3-leadership-grid');
            if (!grid) return;
            const team = (DATA().LEADERSHIP_TEAM || []);
            const visited = this.level3LeadersVisited || new Set();
            grid.innerHTML = team.map((l) => {
                const seen = visited.has(l.id) ? ' is-visited' : '';
                if (l.vacant) {
                    return `
                        <button type="button" class="level3-leader-card is-vacant${seen}" data-leader-id="${l.id}" aria-label="Chief Financial Officer vacant">
                            <span class="level3-leader-avatar is-vacant" aria-hidden="true">
                                <span class="level3-leader-vacant-mark">TBC</span>
                            </span>
                            <span class="level3-leader-meta">
                                <span class="level3-leader-name">To be confirmed</span>
                                <span class="level3-leader-role">${l.gridRole}</span>
                            </span>
                        </button>`;
                }
                return `
                    <button type="button" class="level3-leader-card${seen}" data-leader-id="${l.id}" aria-label="${l.name}, ${l.gridRole}">
                        <span class="level3-leader-avatar">
                            <img src="${l.img}" alt="" draggable="false">
                        </span>
                        <span class="level3-leader-meta">
                            <span class="level3-leader-name">${l.name}</span>
                            <span class="level3-leader-role">${l.gridRole}</span>
                        </span>
                    </button>`;
            }).join('');
        };

        proto.showLevel3LeadershipGrid = function showLevel3LeadershipGrid() {
            const gridWrap = document.getElementById('level3-leadership-grid-view');
            const detail = document.getElementById('level3-leadership-detail-view');
            if (gridWrap) gridWrap.hidden = false;
            if (detail) detail.hidden = true;
        };

        proto.showLevel3LeadershipPopup = function showLevel3LeadershipPopup() {
            this.closeFlowNavigator();
            this.hideReceptionTip();
            this.renderLevel3LeadershipGrid();
            this.showLevel3LeadershipGrid();
            /* Visiting the Leadership Team unlocks the Follow the arrow */
            this.level3LeadershipDone = true;
            openCinematic('level3-leadership-overlay', 'level3-leadership-cinematic');
            // Sync after open so body.is-level3-popup-open hides the HR hub
            this.syncLevel3HrHub();
        };

        proto.closeLevel3LeadershipPopup = function closeLevel3LeadershipPopup(opts = {}) {
            closeCinematic('level3-leadership-overlay', this, opts.restoreScene !== false);
            /* Reveal Follow the arrow on step 3 once the team has been visited */
            if (opts.restoreScene !== false
                && this.currentSceneId === 'level3'
                && this.level3Step === 3
                && this.level3LeadershipDone
                && this.hotspots
                && window.COURSE_DATA?.scenes?.level3) {
                this.hotspots.setHotspots(this._buildHotspotList(window.COURSE_DATA.scenes.level3));
                // Same as Manufacturing / Product / VMV: smooth pan to Follow the arrow
                if (typeof this._smoothLookToHotspotAfterVideo === 'function') {
                    this._smoothLookToHotspotAfterVideo('level3_follow_4');
                }
            }
        };

        proto.openLevel3LeaderDetail = function openLevel3LeaderDetail(leaderId) {
            const team = DATA().LEADERSHIP_TEAM || [];
            const leader = team.find((l) => l.id === leaderId);
            if (!leader) return;
            const gridWrap = document.getElementById('level3-leadership-grid-view');
            const detail = document.getElementById('level3-leadership-detail-view');
            if (gridWrap) gridWrap.hidden = true;
            if (!detail) return;

            if (!leader.vacant) {
                this.level3LeadersVisited.add(leader.id);
                this.level3LeadershipDone = true;
            }

            detail.hidden = false;
            if (leader.vacant) {
                detail.innerHTML = `
                    <button type="button" id="level3-leadership-back" class="level3-leadership-back">
                        <span aria-hidden="true">←</span> Back to team
                    </button>
                    <article class="level3-leader-detail-card is-vacant">
                        <div class="level3-leader-detail-aside">
                            <div class="level3-leader-detail-photo is-vacant" aria-hidden="true">TBC</div>
                        </div>
                        <div class="level3-leader-detail-copy">
                            <p class="level3-leader-detail-role">${leader.role}</p>
                            <h2 class="level3-leader-detail-name">Position to be confirmed</h2>
                            <p class="level3-leader-detail-bio">${leader.bio}</p>
                        </div>
                    </article>`;
            } else {
                const paragraphs = String(leader.bio || '')
                    .split(/\n\n+/)
                    .map((p) => `<p class="level3-leader-detail-bio">${p}</p>`)
                    .join('');
                const linkedinUrl = typeof leader.linkedin === 'string' && leader.linkedin.trim()
                    ? leader.linkedin.trim()
                    : '';
                const linkedinHtml = linkedinUrl
                    ? `<a class="level3-linkedin-btn" href="${linkedinUrl}" target="_blank" rel="noopener noreferrer">LinkedIn Profile</a>`
                    : `<button type="button" class="level3-linkedin-btn" disabled title="LinkedIn link coming soon">LinkedIn Profile</button>`;
                detail.innerHTML = `
                    <button type="button" id="level3-leadership-back" class="level3-leadership-back">
                        <span aria-hidden="true">←</span> Back to team
                    </button>
                    <article class="level3-leader-detail-card">
                        <div class="level3-leader-detail-aside">
                            <div class="level3-leader-detail-photo">
                                <img src="${leader.img}" alt="${leader.name}" draggable="false">
                            </div>
                            ${linkedinHtml}
                        </div>
                        <div class="level3-leader-detail-copy">
                            <div class="level3-leader-detail-head">
                                <p class="level3-leader-detail-role">${leader.role}</p>
                                <h2 class="level3-leader-detail-name">${leader.name}</h2>
                                ${leader.badge ? `<p class="level3-leader-detail-badge"><span aria-hidden="true">★</span> ${leader.badge}</p>` : ''}
                            </div>
                            <div class="level3-leader-detail-bios">${paragraphs}</div>
                        </div>
                    </article>`;
            }
            const back = document.getElementById('level3-leadership-back');
            if (back) {
                back.addEventListener('click', () => {
                    this.showLevel3LeadershipGrid();
                    this.renderLevel3LeadershipGrid();
                });
            }
        };

        proto.openLevel3OnboardingPopup = function openLevel3OnboardingPopup() {
            this.markLevel3HrVisited('onboarding');
            this.closeFlowNavigator();
            const body = document.getElementById('level3-onboarding-body');
            if (body) {
                const items = DATA().ONBOARDING_ITEMS || [];
                body.innerHTML = `
                    <p class="level3-onboard-kicker"><span>1 of 3</span> Onboarding Journey</p>
                    <h2 class="level3-onboard-title">Your first steps at Tabuk.</h2>
                    <p class="level3-onboard-sub">HR supports you from day one.</p>
                    <ul class="level3-onboard-list">
                        ${items.map((it) => `
                            <li class="level3-onboard-item">
                                <span class="level3-onboard-icon" aria-hidden="true">${iconSvg(it.icon)}</span>
                                <span>${it.text}</span>
                            </li>`).join('')}
                    </ul>`;
            }
            openCinematic('level3-onboarding-overlay', 'level3-hr-panel-cinematic');
            this.syncLevel3HrHub();
        };

        proto.closeLevel3OnboardingPopup = function closeLevel3OnboardingPopup(opts = {}) {
            closeCinematic('level3-onboarding-overlay', this, opts.restoreScene !== false);
            if (opts.restoreScene !== false) this._maybePanToLevel3NextStepsAfterHr();
        };

        proto.openLevel3GrowingPopup = function openLevel3GrowingPopup() {
            this.markLevel3HrVisited('growing');
            this.closeFlowNavigator();
            const body = document.getElementById('level3-growing-body');
            if (body) {
                const segs = DATA().GROWING_SEGMENTS || [];
                const alt = segs.map((s) => `${s.title}: ${s.text}`).join(' · ');
                body.innerHTML = `
                    <p class="level3-growing-intro">Opportunities for you to learn, perform, grow and build a rewarding career.</p>
                    <div class="level3-growing-arch level3-growing-arch--image" role="img" aria-label="Growing with Tabuk career path. ${alt}">
                        <img
                            class="level3-growing-arch-img"
                            src="assets/growing-with-tabuk-arch-transparent.png?v=1"
                            alt=""
                            width="1800"
                            height="1108"
                            decoding="async"
                        />
                    </div>`;
            }
            openCinematic('level3-growing-overlay', 'level3-hr-panel-cinematic level3-growing-cinematic');
            this.syncLevel3HrHub();
        };

        proto.closeLevel3GrowingPopup = function closeLevel3GrowingPopup(opts = {}) {
            closeCinematic('level3-growing-overlay', this, opts.restoreScene !== false);
            if (opts.restoreScene !== false) this._maybePanToLevel3NextStepsAfterHr();
        };

        proto._fitLevel3PeopleTechFrame = function _fitLevel3PeopleTechFrame() {
            const overlay = document.getElementById('level3-peopletech-overlay');
            const frame = document.getElementById('level3-peopletech-frame');
            if (!frame) return;
            if (overlay && overlay.classList.contains('is-maximized')) {
                frame.style.height = '100%';
                return;
            }
            let doc;
            try { doc = frame.contentDocument; } catch (e) { return; }
            if (!doc || !doc.body) return;
            const wrap = doc.querySelector('.wrap') || doc.body;
            // Extra slack so Sign In / Next in the tour footer is not clipped
            const next = Math.ceil(wrap.getBoundingClientRect().height + 20);
            if (next > 120) frame.style.height = `${next}px`;
        };

        proto._syncLevel3PeopleTechMaximizeUi = function _syncLevel3PeopleTechMaximizeUi(maximized) {
            const overlay = document.getElementById('level3-peopletech-overlay');
            const btn = document.getElementById('level3-peopletech-maximize');
            if (overlay) overlay.classList.toggle('is-maximized', !!maximized);
            document.body.classList.toggle('is-level3-peopletech-maximized', !!maximized);
            if (!btn) return;
            btn.setAttribute('aria-pressed', maximized ? 'true' : 'false');
            btn.setAttribute('aria-label', maximized ? 'Restore popup view' : 'Maximize view');
            btn.title = maximized ? 'Restore popup view' : 'Maximize view';
            const expandIcon = btn.querySelector('.level3-ns-maximize-icon-expand');
            const collapseIcon = btn.querySelector('.level3-ns-maximize-icon-collapse');
            if (expandIcon) expandIcon.hidden = !!maximized;
            if (collapseIcon) collapseIcon.hidden = !maximized;
            requestAnimationFrame(() => this._fitLevel3PeopleTechFrame());
        };

        proto.toggleLevel3PeopleTechMaximize = function toggleLevel3PeopleTechMaximize() {
            const overlay = document.getElementById('level3-peopletech-overlay');
            if (!overlay || overlay.hidden) return;
            this._syncLevel3PeopleTechMaximizeUi(!overlay.classList.contains('is-maximized'));
        };

        proto.openLevel3PeopleTechPopup = function openLevel3PeopleTechPopup() {
            this.markLevel3HrVisited('peopletech');
            this.closeFlowNavigator();
            const frame = document.getElementById('level3-peopletech-frame');
            const src = DATA().PEOPLETECH_SRC || 'PeopleTech ESS – Interactive User Manual.html';
            const busted = `${src}${src.includes('?') ? '&' : '?'}v=7`;
            const fit = () => {
                this._fitLevel3PeopleTechFrame();
                requestAnimationFrame(() => this._fitLevel3PeopleTechFrame());
            };
            const bindFitHooks = () => {
                fit();
                let doc;
                try { doc = frame.contentDocument; } catch (e) { return; }
                if (!doc || doc._level3FitBound) return;
                doc._level3FitBound = true;
                ['next', 'prev', 'go'].forEach((id) => {
                    const btn = doc.getElementById(id);
                    if (btn) btn.addEventListener('click', () => setTimeout(fit, 80));
                });
                if (typeof ResizeObserver !== 'undefined') {
                    const ro = new ResizeObserver(() => fit());
                    const wrap = doc.querySelector('.wrap');
                    if (wrap) ro.observe(wrap);
                }
            };
            if (frame) {
                if (frame.getAttribute('src') !== busted) {
                    frame.onload = bindFitHooks;
                    frame.setAttribute('src', busted);
                } else {
                    bindFitHooks();
                }
            }
            openCinematic('level3-peopletech-overlay', 'level3-hr-panel-cinematic level3-peopletech-cinematic');
            this._syncLevel3PeopleTechMaximizeUi(false);
            this.syncLevel3HrHub();
            setTimeout(bindFitHooks, 400);
        };

        proto.closeLevel3PeopleTechPopup = function closeLevel3PeopleTechPopup(opts = {}) {
            const frame = document.getElementById('level3-peopletech-frame');
            if (frame && opts.restoreScene !== false) {
                // keep src cached for faster reopen
            }
            this._syncLevel3PeopleTechMaximizeUi(false);
            document.body.classList.remove('is-level3-peopletech-maximized');
            closeCinematic('level3-peopletech-overlay', this, opts.restoreScene !== false);
            if (opts.restoreScene !== false) this._maybePanToLevel3NextStepsAfterHr();
        };

        proto.updateLevel3NextStepsChrome = function updateLevel3NextStepsChrome(index) {
            const slides = Array.from(document.querySelectorAll('#level3-next-steps-overlay .level3-ns-slide'));
            if (!slides.length) return;
            const i = Math.max(0, Math.min(slides.length - 1, index | 0));
            this.level3NsSlide = i;
            const slider = document.getElementById('level3-ns-slider');
            if (slider) slider.setAttribute('data-ns-slide', String(i));
            slides.forEach((slide, idx) => slide.classList.toggle('is-active', idx === i));
            const dots = document.querySelectorAll('#level3-next-steps-overlay .level3-ns-dots .level3-ns-dot, #level3-next-steps-overlay .level3-ns-dots span');
            dots.forEach((dot, idx) => {
                const active = idx === i;
                dot.classList.toggle('is-active', active);
                if (dot.setAttribute) dot.setAttribute('aria-current', active ? 'true' : 'false');
            });
            const prev = document.getElementById('level3-next-steps-prev');
            const next = document.getElementById('level3-next-steps-next');
            if (prev) {
                prev.hidden = false;
                prev.disabled = i === 0;
                prev.setAttribute('aria-disabled', i === 0 ? 'true' : 'false');
            }
            if (next) {
                next.hidden = false;
                next.disabled = i >= slides.length - 1;
                next.setAttribute('aria-disabled', i >= slides.length - 1 ? 'true' : 'false');
            }
            const hint = document.getElementById('level3-ns-scroll-hint');
            if (hint) {
                const onLast = i >= slides.length - 1;
                hint.hidden = onLast;
                hint.classList.toggle('is-hidden', onLast);
                hint.disabled = onLast;
            }
        };

        proto.syncLevel3NextStepsFromScroll = function syncLevel3NextStepsFromScroll() {
            const slider = document.getElementById('level3-ns-slider');
            if (!slider) return;
            const slides = Array.from(slider.querySelectorAll('.level3-ns-slide'));
            if (!slides.length) return;
            const mid = slider.scrollTop + slider.clientHeight * 0.5;
            let best = 0;
            let bestDist = Infinity;
            slides.forEach((slide, idx) => {
                const center = slide.offsetTop + slide.offsetHeight * 0.5;
                const dist = Math.abs(center - mid);
                if (dist < bestDist) {
                    bestDist = dist;
                    best = idx;
                }
            });
            if (best !== this.level3NsSlide) this.updateLevel3NextStepsChrome(best);
        };

        proto.setLevel3NextStepsSlide = function setLevel3NextStepsSlide(index) {
            const slider = document.getElementById('level3-ns-slider');
            const slides = Array.from(document.querySelectorAll('#level3-next-steps-overlay .level3-ns-slide'));
            if (!slides.length) return;
            const i = Math.max(0, Math.min(slides.length - 1, index | 0));
            this.updateLevel3NextStepsChrome(i);
            const target = slides[i];
            if (slider && target) {
                slider.scrollTo({ top: target.offsetTop, behavior: 'smooth' });
            }
        };

        proto._syncLevel3NextStepsMaximizeUi = function _syncLevel3NextStepsMaximizeUi(maximized) {
            const overlay = document.getElementById('level3-next-steps-overlay');
            const btn = document.getElementById('level3-next-steps-maximize');
            if (overlay) overlay.classList.toggle('is-maximized', !!maximized);
            document.body.classList.toggle('is-level3-next-steps-maximized', !!maximized);
            if (!btn) return;
            btn.setAttribute('aria-pressed', maximized ? 'true' : 'false');
            btn.setAttribute('aria-label', maximized ? 'Restore popup view' : 'Maximize view');
            btn.title = maximized ? 'Restore popup view' : 'Maximize view';
            const expandIcon = btn.querySelector('.level3-ns-maximize-icon-expand');
            const collapseIcon = btn.querySelector('.level3-ns-maximize-icon-collapse');
            if (expandIcon) expandIcon.hidden = !!maximized;
            if (collapseIcon) collapseIcon.hidden = !maximized;
        };

        proto.toggleLevel3NextStepsMaximize = function toggleLevel3NextStepsMaximize() {
            const overlay = document.getElementById('level3-next-steps-overlay');
            if (!overlay || overlay.hidden) return;
            const next = !overlay.classList.contains('is-maximized');
            this._syncLevel3NextStepsMaximizeUi(next);
            const slider = document.getElementById('level3-ns-slider');
            if (slider) {
                requestAnimationFrame(() => {
                    this.setLevel3NextStepsSlide(this.level3NsSlide || 0);
                });
            }
        };

        proto.showLevel3NextStepsPopup = function showLevel3NextStepsPopup() {
            this.closeFlowNavigator();
            this.hideReceptionTip();
            openCinematic('level3-next-steps-overlay', 'level3-next-steps-cinematic');
            document.body.classList.add('is-level3-next-steps-open');
            this._syncLevel3NextStepsMaximizeUi(false);
            const slider = document.getElementById('level3-ns-slider');
            if (slider) slider.scrollTop = 0;
            this.updateLevel3NextStepsChrome(0);
            this.syncLevel3HrHub();
            /* Keep Navigate FAB visible on this panel */
            const menuBtn = document.getElementById('menu-toggle-btn');
            if (menuBtn) {
                menuBtn.classList.remove('is-open', 'is-auto-hidden');
                menuBtn.setAttribute('aria-expanded', 'false');
            }
            if (typeof this._revealNavFab === 'function') this._revealNavFab();
        };

        proto.closeLevel3NextStepsPopup = function closeLevel3NextStepsPopup(opts = {}) {
            this._syncLevel3NextStepsMaximizeUi(false);
            document.body.classList.remove('is-level3-next-steps-open', 'is-level3-next-steps-maximized');
            closeCinematic('level3-next-steps-overlay', this, opts.restoreScene !== false);
        };

        /** END — close Next Steps and return the experience to the start. */
        proto.finishLevel3NextStepsToStart = function finishLevel3NextStepsToStart() {
            this.closeLevel3NextStepsPopup({ restoreScene: false });
            /* Reset Level 3 progress so a fresh run can replay the tour */
            this.level3Step = 1;
            this.level3LeadersVisited = new Set();
            this.level3LeadershipDone = false;
            this.level3HrVisited = new Set();
            this.level3HrDone = false;
            this.level3HrHubExpanded = false;
            this._level3HrNextStepsPanDone = false;
            this.level3NsSlide = 0;
            document.body.classList.remove(
                'is-level3-popup-open',
                'is-level3-next-steps-open',
                'is-level3-next-steps-maximized'
            );
            if (typeof this.jumpToFlowStep === 'function') {
                this.jumpToFlowStep('welcome');
            } else if (typeof this.loadScene === 'function') {
                this.loadScene('welcome');
            }
        };
    }

    function boot(attempt) {
        const App = window.WebXRApp;
        if (!App || !App.prototype) {
            if ((attempt || 0) < 100) {
                setTimeout(() => boot((attempt || 0) + 1), 20);
            } else {
                console.error('[Level3] WebXRApp not found — leadership / HR UI not attached');
            }
            return;
        }
        attachLevel3Methods(App.prototype);
        // If app already constructed (race), bind UI listeners now
        if (window.app && typeof window.app.initLevel3Ui === 'function' && !window.app._level3UiReady) {
            window.app.initLevel3Ui();
            window.app._level3UiReady = true;
        }
    }
    boot(0);
})();
