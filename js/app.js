/**
 * Tabuk WebXR Induction Application Coordinator
 * Connects Viewer, Hotspots, Modals, Assessment, and SCORM 1.2
 */

class WebXRApp {
    constructor() {
        this.currentSceneId = null;
        this.viewer = null;
        this.whoWeAreStandee = null;
        this.hotspots = null;
        this.assessment = null;
        this.visitedScenes = new Set();
        this.visitedHotspots = new Set();
        this.isAudioMuted = this._loadAudioMutedPreference();
        this.devPanelOpen = false;
        this._devSaveBaseUrl = null;
        this.receptionChroUnlocked = false;
        this.receptionChroArrived = false;
        this.receptionRightUnlocked = false;
        this.receptionRightArrived = false;
        this.receptionLeftArrived = false;
        this.receptionVmvEntryUnlocked = false;
        this.receptionGuidesCorridorArrived = false;
        this.receptionLiftAreaArrived = false;
        this.receptionLiftUnlocked = false;
        this.receptionReturnFromVmv = false;
        this.receptionEntranceRightArrived = false;
        this.receptionLevel2Active = false;
        this.receptionLevel2Step = 0;
        this.receptionLevel2ProductDone = false;
        this._openedFromMapSelect = false;
        this.level3Step = 1;
        this.level3LeadersVisited = new Set();
        this.level3LeadershipDone = false;
        this.level3HrVisited = new Set();
        this.level3HrDone = false;
        this.level3HrHubExpanded = false;
        this._flowNavLevel = 1;
        this._devSlideIndex = -1;
        this._devModelPlaceMode = false;
        this._cornerDragActive = false;
        this._cornerDragKey = null;
        this._cornerDragRaf = null;
        this._cornerDragLayer = null;
        this._navFabHideTimer = null;
        this._navFabIdleMs = 2800;
        this._devUnlockCode = '0080';
        this._devUnlockBuffer = '';
        // Full induction scrubber — start → end (Level 1 + Level 2 scenes)
        this._devSlides = [
            { id: 'welcome', label: '01 Welcome ENTER', kind: 'scene', scene: 'welcome', gates: { welcomeModal: true, welcomePortal: false } },
            { id: 'welcome_portal', label: '02 Welcome → Reception', kind: 'scene', scene: 'welcome', gates: { welcomeModal: false, welcomePortal: true } },
            { id: 'reception_left_arrow', label: '03 Reception left arrow', kind: 'scene', scene: 'reception', gates: { leftArrived: false, chro: false, chroArrived: false, right: false, rightArrived: false, vmv: false, liftArea: false, lift: false, tip: 'left' } },
            { id: 'reception_ceo', label: '04 Reception CEO', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: false, chroArrived: false, right: false, rightArrived: false, vmv: false, liftArea: false, lift: false, tip: 'ceo' } },
            { id: 'reception_chro_arrow', label: '05 CHRO Follow arrow', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: false, rightArrived: false, vmv: false, liftArea: false, lift: false } },
            { id: 'reception_chro', label: '06 Reception CHRO Office TV', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: true, right: false, rightArrived: false, vmv: false, liftArea: false, lift: false, tip: 'chro' } },
            { id: 'reception_who_play', label: '07 Who We Are play (60_D)', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: true, right: true, rightArrived: true, vmv: false, liftArea: false, lift: false } },
            { id: 'timeline', label: '08 Timeline', kind: 'cinematic', mode: 'wip' },
            { id: 'people', label: '09 People', kind: 'cinematic', mode: 'wip' },
            { id: 'footprint', label: '10 Footprint', kind: 'cinematic', mode: 'wip' },
            { id: 'scale', label: '11 Scale', kind: 'cinematic', mode: 'wip' },
            { id: 'reception_guides', label: '12 Discover guides arrow', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: true, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: false, lift: false } },
            { id: 'reception_guides_corridor', label: '13 Guides corridor 0062', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: true, right: true, rightArrived: true, vmv: true, guidesCorridor: true, liftArea: false, lift: false } },
            { id: 'reception_lift_vmv', label: '14 Near lift 0063 · VMV', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: true, right: true, rightArrived: true, vmv: true, guidesCorridor: true, liftArea: true, lift: false } },
            { id: 'vision', label: '15 Vision', kind: 'values', mode: 'vision' },
            { id: 'mission', label: '16 Mission', kind: 'values', mode: 'mission' },
            { id: 'values', label: '17 Values intro', kind: 'values', mode: 'values' },
            { id: 'vault', label: '18 Vault intro', kind: 'values', mode: 'vault' },
            { id: 'scenario1', label: '19 Vault scenario 1', kind: 'values', mode: 'scenario:0' },
            { id: 'scenario2', label: '20 Vault scenario 2', kind: 'values', mode: 'scenario:1' },
            { id: 'scenario3', label: '21 Vault scenario 3', kind: 'values', mode: 'scenario:2' },
            { id: 'scenario4', label: '22 Vault scenario 4', kind: 'values', mode: 'scenario:3' },
            { id: 'summary', label: '23 Summary → Level 2', kind: 'values', mode: 'summary' },
            { id: 'reception_return_back', label: '24 Return to reception back · 0062', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: true, liftArea: false, lift: true, returnFromVmv: true, entranceRight: false, level2: false, level2Step: 0 } },
            { id: 'reception_entrance_right', label: '25 Main entrance · 0059_D', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: false, lift: true, returnFromVmv: false, entranceRight: true, level2: false, level2Step: 0 } },
            { id: 'reception_level2', label: '26 Move to Dammam Plant · 57_D kiosk', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: true, lift: true, returnFromVmv: false, entranceRight: false, level2: true, level2Step: 0 } },
            { id: 'level2_screen18', label: '27 Level 2 · 01 Exterior', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: true, lift: true, returnFromVmv: false, entranceRight: false, level2: true, level2Step: 18 } },
            { id: 'level2_screen19', label: '28 Level 2 · 02 Lobby', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: true, lift: true, returnFromVmv: false, entranceRight: false, level2: true, level2Step: 19 } },
            { id: 'level2_screen21', label: '29 Level 2 · 03 Reception', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: true, lift: true, returnFromVmv: false, entranceRight: false, level2: true, level2Step: 21 } },
            { id: 'level2_screen22', label: '30 Level 2 · 04 Hallway', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: true, lift: true, returnFromVmv: false, entranceRight: false, level2: true, level2Step: 22 } },
            { id: 'level2_screen23', label: '31 Level 2 · 05 Corridor · 0018_D', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: true, lift: true, returnFromVmv: false, entranceRight: false, level2: true, level2Step: 23 } },
            { id: 'level2_screen24', label: '32 Level 2 · 06 Passage · 0039_D', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: true, lift: true, returnFromVmv: false, entranceRight: false, level2: true, level2Step: 24 } },
            { id: 'level2_screen25', label: '33 Level 2 · 07 Product areas · 0051_D', kind: 'scene', scene: 'reception', gates: { leftArrived: true, chro: true, chroArrived: false, right: true, rightArrived: true, vmv: true, guidesCorridor: false, liftArea: true, lift: true, returnFromVmv: false, entranceRight: false, level2: true, level2Step: 25 } },
            { id: 'level3_lobby', label: '35 Level 3 · Office Lobby', kind: 'scene', scene: 'level3', gates: { level3Step: 1 } },
            { id: 'level3_step2', label: '36 Level 3 · Corridor 85_D', kind: 'scene', scene: 'level3', gates: { level3Step: 2 } },
            { id: 'level3_step3', label: '37 Level 3 · Leadership 81_D', kind: 'scene', scene: 'level3', gates: { level3Step: 3, level3LeadershipDone: true } },
            { id: 'level3_step4', label: '38 Level 3 · Toward HR · HR + Next Steps', kind: 'scene', scene: 'level3', gates: { level3Step: 4, level3LeadershipDone: true, level3HrDone: true } }
        ];
        this.welcomePortalUnlocked = false;
        this._receptionTipTimer = null;
        this._chroIntroAudio = null;
        this._ceoIntroAudio = null;
        this._welcomeEnterAudio = null;
        this._tipAvatarRaf = null;
        this._tipAvatarKeying = false;
        this._tipAvatarIdleLoop = false;
        this._sceneTransitioning = false;
        this._flowMediaSig = null;
        this._flowMediaKey = null;
        this._flowOrientGen = 0;
        this._flowPendingOrient = null;
        this._timelineBeatTimers = [];
        this._cinematicSpeech = null;
        this._cinematicSpeechGen = 0;
        this._speechKeepAlive = null;
        this.footprintPins = null;
        this.footprintPinKey = 'ksa';
        this._footprintDragKey = null;
        this._footprintDragEdge = null;
        this.devPanelSide = 'right';
        
        // Sound effects synthesis via Web Audio API (zero external asset dependency)
        this.audioCtx = null;
    }

    init() {
        console.log("%c[Tabuk WebXR Induction] Initializing...", "color:#0072CE; font-weight:bold; font-size:14px;");

        // Apply last DEV Save snapshot into COURSE_DATA before scenes mount
        this.applyDevSavedSettings();

        // 1. Initialize SCORM (off while SCORM_ENABLED is false in scorm.js)
        if (window.SCORM_ENABLED && window.scorm) {
            window.scorm.init();
        }

        // 2. Initialize 360 Viewer
        this.viewer = new window.PanoramaViewer('vr-viewport');
        this._primeCinematicVoices();
        if (this.viewer && typeof this.viewer.preloadScreenOverlayTexture === 'function') {
            this.viewer.preloadScreenOverlayTexture('assets/images/Scene 2/Navy Regional Network Map.png');
            this.viewer.preloadScreenOverlayTexture('assets/images/Scene 2/Neon Blue Regional Network Map.png');
        }

        // Live HTML Who We Are standee + VMV wall board (corner-pinned panels)
        if (window.WhoWeAreStandee) {
            this.whoWeAreStandee = new window.WhoWeAreStandee(this.viewer);
        }
        if (window.VmvPosterPanel) {
            this.vmvPosterPanel = new window.VmvPosterPanel(this.viewer);
        }
        if (this.whoWeAreStandee || this.vmvPosterPanel) {
            const origSyncOverlays = this.viewer.syncScreenOverlays.bind(this.viewer);
            this.viewer.syncScreenOverlays = (list) => {
                origSyncOverlays(list);
                this._syncWhoWeAreHtmlPanel(list);
                this._syncVmvHtmlPanel(list);
            };
        }

        // 3. Initialize Hotspot Manager
        this.hotspots = new window.HotspotManager(
            this.viewer,
            'hotspots-layer',
            (hotspotData) => this.handleHotspotClick(hotspotData)
        );
        // Shared visited set — play markers flip to a tick after interaction
        this.hotspots.visitedIds = this.visitedHotspots;

        // 4. Initialize Assessment Engine
        this.assessment = new window.AssessmentEngine('assessment-overlay-content', (score) => {
            console.log("Assessment completed with score:", score);
        });
        window.assessmentEngine = this.assessment;

        // CEO welcome finished + closed → CHRO intro tip, then swap hotspots
        if (window.modalManager) {
            window.modalManager.onWelcomeVideoClosed = (profile, ended) => {
                this.handleWelcomeVideoClosed(profile, ended);
            };
        }

        // 5. Bind UI Controls
        this.valuesExperience = new window.ValuesExperience(this);
        this.bindUI();
        if (typeof this.initLevel3Ui === 'function') {
            this.initLevel3Ui();
        } else {
            // level3Flow may attach one tick later — retry briefly
            let tries = 0;
            const waitL3 = () => {
                if (typeof this.initLevel3Ui === 'function') {
                    this.initLevel3Ui();
                    return;
                }
                if (++tries < 50) setTimeout(waitL3, 20);
            };
            setTimeout(waitL3, 0);
        }

        // 6. Preload all video/audio, then open first scene
        this.assets = new window.AssetLoader();
        this.bindAssetLoadingUI();
        const cinematicMode = new URLSearchParams(window.location.search).get('cinematic');
        if (
            cinematicMode === 'wip'
            || cinematicMode === 'timeline'
            || cinematicMode === 'people'
            || cinematicMode === 'footprint'
            || cinematicMode === 'scale'
            || cinematicMode === 'closing'
        ) {
            this.hideAssetLoadingScreen();
            // 09–12 animations collapsed to WIP placeholder
            const previewMode = (
                cinematicMode === 'timeline'
                || cinematicMode === 'people'
                || cinematicMode === 'footprint'
                || cinematicMode === 'scale'
            ) ? 'wip' : cinematicMode;
            this._openCinematicPreview(previewMode);
            return;
        }
        if (cinematicMode === 'values' || cinematicMode === 'vault') {
            this.hideAssetLoadingScreen();
            this.valuesExperience.open({ start: cinematicMode === 'vault' ? 'vault' : 'vision' });
            return;
        }
        this.runAssetPreload();
    }

    _openCinematicPreview(mode) {
        if (mode === 'closing') {
            this._returnToWhoWeAreForVmvEntry();
            return;
        }
        const idx = this._devSlides.findIndex((s) => s.mode === mode || s.id === mode);
        if (idx >= 0) {
            this.devGotoSlide(idx);
            return;
        }
        this._devShowCinematicSlide(mode || 'timeline');
    }

    bindAssetLoadingUI() {
        const retryBtn = document.getElementById('asset-loading-retry');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                this.runAssetPreload({ onlyFailed: true });
            });
        }
    }

    updateAssetLoadingUI(progress, { error = null } = {}) {
        const fill = document.getElementById('asset-loading-bar-fill');
        const percentEl = document.getElementById('asset-loading-percent');
        const errorBox = document.getElementById('asset-loading-error');
        const errorText = document.getElementById('asset-loading-error-text');
        const screen = document.getElementById('asset-loading-screen');

        const pct = Math.max(0, Math.min(100, progress.percent || 0));
        if (fill) fill.style.width = `${pct}%`;
        if (percentEl) percentEl.textContent = `${pct}%`;

        if (error) {
            if (errorBox) errorBox.hidden = false;
            if (errorText) errorText.textContent = error;
            if (screen) screen.setAttribute('aria-busy', 'false');
        } else {
            if (errorBox) errorBox.hidden = true;
            if (screen) screen.setAttribute('aria-busy', 'true');
        }
    }

    hideAssetLoadingScreen() {
        const screen = document.getElementById('asset-loading-screen');
        if (!screen) return;
        screen.classList.add('is-done');
        screen.setAttribute('aria-busy', 'false');
        screen.setAttribute('aria-hidden', 'true');
        setTimeout(() => {
            if (screen.parentNode) screen.hidden = true;
        }, 500);
    }

    async runAssetPreload({ onlyFailed = false } = {}) {
        if (!this.assets) return;

        const screen = document.getElementById('asset-loading-screen');
        if (screen) {
            screen.hidden = false;
            screen.classList.remove('is-done');
            screen.setAttribute('aria-hidden', 'false');
        }

        this.updateAssetLoadingUI(this.assets.getProgress());

        this.assets.onProgress((progress) => {
            this.updateAssetLoadingUI(progress);
        });

        const result = await this.assets.preload({ onlyFailed });

        if (!result.ok) {
            const failed = result.failed || [];
            const names = failed.map((f) => f.url.split('/').pop()).join(', ');
            this.updateAssetLoadingUI(result.progress, {
                error: `Could not load: ${names || 'some media files'}. Check your connection and tap Retry.`
            });
            return;
        }

        this.updateAssetLoadingUI({ ...result.progress, percent: 100 });
        if (typeof this.assets.applyToDom === 'function') {
            this.assets.applyToDom(document);
        }
        // Decode-warm guide + stick first-frame poster so it is ready before any 360 switch
        if (this.viewer) {
            if (typeof this.viewer.preloadSceneAvatarVideo === 'function') {
                this.viewer.preloadSceneAvatarVideo('assets/video/guide_character.mp4?v=10');
            }
            // Prime static poster image into memory (keyed on first stick)
            const posterUrl = (this.assets && typeof this.assets.getUrl === 'function')
                ? this.assets.getUrl('assets/video/guide_character_poster.png?v=3')
                : 'assets/video/guide_character_poster.png?v=3';
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                const map = this.viewer._avatarPosterImages || (this.viewer._avatarPosterImages = new Map());
                map.set(posterUrl, img);
                map.set('assets/video/guide_character_poster.png?v=3', img);
                map.set('assets/video/guide_character_poster.png', img);
            };
            img.src = posterUrl;
        }
        this.hideAssetLoadingScreen();

        // First screen only after everything is ready
        if (!this.currentSceneId) {
            this.goToScene('welcome');
        }
    }

    /** Warm stuck-360 video guides in parallel with environment loads. */
    _warmSceneGuideAvatars(scene) {
        if (!this.viewer) return Promise.resolve();
        const jobs = [];
        if (typeof this.viewer.preloadSceneAvatarVideo === 'function') {
            jobs.push(this.viewer.preloadSceneAvatarVideo('assets/video/guide_character.mp4?v=10'));
        }
        if (typeof this.viewer.preloadSceneAvatarsFromHotspots === 'function') {
            const list = scene
                ? this._buildHotspotList(scene)
                : ((this.hotspots && this.hotspots.hotspots) || []);
            jobs.push(this.viewer.preloadSceneAvatarsFromHotspots(list));
        }
        return jobs.length ? Promise.all(jobs) : Promise.resolve();
    }

    /**
     * After 360 apply + hotspot mount: wait for guide first frame, then drop freeze
     * so avatar and environment appear together.
     */
    _finishPairedAvatarReveal(holdGen) {
        if (!this.viewer) return Promise.resolve();
        const ready = typeof this.viewer.whenSceneVideoAvatarsReady === 'function'
            ? this.viewer.whenSceneVideoAvatarsReady(900)
            : Promise.resolve();
        return ready.then(() => {
            if (typeof this.viewer.endPairedRevealHold === 'function') {
                this.viewer.endPairedRevealHold(holdGen);
            } else if (typeof this.viewer.revealSceneVideoAvatars === 'function') {
                this.viewer.revealSceneVideoAvatars();
            }
        });
    }

    resolveMediaUrl(url) {
        if (this.assets) return this.assets.getUrl(url);
        return url;
    }

    playTone(freq = 440, type = 'sine', duration = 0.15) {
        if (this.isAudioMuted) return;
        try {
            if (!this.audioCtx) {
                this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume();
            }
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
            gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration);
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start();
            osc.stop(this.audioCtx.currentTime + duration);
        } catch (e) {
            // Audio context restricted until first user interaction
        }
    }

    /** True when the experience should emit no audible output. */
    wantsAudio() {
        return !this.isAudioMuted;
    }

    toggleAudioMuted() {
        this.setAudioMuted(!this.isAudioMuted);
    }

    _loadAudioMutedPreference() {
        try {
            return window.localStorage.getItem('tabuk-audio-muted') === '1';
        } catch (_) {
            return false;
        }
    }

    _saveAudioMutedPreference(muted) {
        try {
            window.localStorage.setItem('tabuk-audio-muted', muted ? '1' : '0');
        } catch (_) { /* ignore quota / private mode */ }
    }

    setAudioMuted(muted) {
        this.isAudioMuted = !!muted;
        this._saveAudioMutedPreference(this.isAudioMuted);
        this._syncAudioMuteUi();
        this._applyGlobalAudioMute(this.isAudioMuted);
    }

    _syncAudioMuteUi() {
        const muted = !!this.isAudioMuted;
        const fab = document.getElementById('btn-mute-audio');
        if (fab) {
            fab.classList.toggle('is-muted', muted);
            fab.setAttribute('aria-pressed', muted ? 'true' : 'false');
            fab.title = muted ? 'Unmute audio' : 'Mute audio';
            fab.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
            const onIcon = fab.querySelector('.audio-mute-fab-on');
            const offIcon = fab.querySelector('.audio-mute-fab-off');
            if (onIcon) onIcon.hidden = muted;
            if (offIcon) offIcon.hidden = !muted;
        }
        const drawerBtn = document.getElementById('btn-toggle-audio');
        if (drawerBtn) {
            drawerBtn.classList.toggle('muted', muted);
            drawerBtn.innerHTML = muted ? '🔇 Audio Off' : '🔊 Audio On';
        }
    }

    /** Silence or restore every active experience audio source. */
    _applyGlobalAudioMute(muted) {
        if (muted && typeof this._stopCinematicSpeech === 'function') {
            this._stopCinematicSpeech();
        }

        [this._welcomeEnterAudio, this._ceoIntroAudio, this._chroIntroAudio].forEach((audio) => {
            if (!audio) return;
            try { audio.muted = !!muted; } catch (_) { /* ignore */ }
        });

        const tipVideo = document.getElementById('reception-tip-avatar-video');
        if (tipVideo) {
            tipVideo.muted = !!muted || !this._tipAvatarKeying;
            if (!muted && this._tipAvatarKeying) tipVideo.muted = false;
        }

        const l2Video = document.getElementById('level2-guide-hud-video');
        if (l2Video) {
            l2Video.muted = !!muted || !!this._level2GuideSilent || !this._level2GuideKeying;
        }

        if (this.viewer && typeof this.viewer._syncVideoAvatarAudio === 'function') {
            this.viewer._syncVideoAvatarAudio();
        }

        if (window.modalManager && typeof window.modalManager.applyGlobalMute === 'function') {
            window.modalManager.applyGlobalMute(!!muted);
        }
    }

    bindUI() {
        // Center Navigate FAB → full-flow jump drawer
        const menuBtn = document.getElementById('menu-toggle-btn');
        const drawer = document.getElementById('quick-menu-drawer');
        const drawerClose = document.getElementById('menu-drawer-close');

        if (menuBtn) {
            // pointerup (not click) — WebGL look-drag often cancels click on overlapping UI
            menuBtn.addEventListener('pointerdown', (e) => {
                if (e.button != null && e.button !== 0) return;
                this._navFabArmed = true;
                this._navFabX = e.clientX;
                this._navFabY = e.clientY;
            });
            menuBtn.addEventListener('pointermove', (e) => {
                if (!this._navFabArmed) return;
                if (Math.abs(e.clientX - this._navFabX) > 12 || Math.abs(e.clientY - this._navFabY) > 12) {
                    this._navFabArmed = false;
                }
            });
            menuBtn.addEventListener('pointerup', (e) => {
                if (!this._navFabArmed) return;
                this._navFabArmed = false;
                e.preventDefault();
                e.stopPropagation();
                this.playTone(520, 'sine', 0.1);
                this.toggleFlowNavigator();
            });
            menuBtn.addEventListener('pointercancel', () => { this._navFabArmed = false; });
            menuBtn.addEventListener('click', (e) => {
                // Swallow leftover click so it doesn't double-toggle
                e.preventDefault();
                e.stopPropagation();
            });
            this._bindNavFabAutoHide(menuBtn);
        }
        if (drawer) {
            if (drawerClose) {
                drawerClose.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeFlowNavigator();
                });
            }
            drawer.addEventListener('click', (e) => {
                const levelBtn = e.target && e.target.closest
                    ? e.target.closest('.flow-nav-level-btn')
                    : null;
                if (levelBtn && drawer.contains(levelBtn)) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (levelBtn.disabled) return;
                    const level = parseInt(levelBtn.getAttribute('data-nav-level'), 10);
                    // Level tabs only filter the card rail — teleport happens on card click
                    if (!Number.isNaN(level)) this.setFlowNavLevel(level, { jump: false });
                    return;
                }
                const btn = e.target && e.target.closest ? e.target.closest('[data-flow-step]') : null;
                if (!btn || !drawer.contains(btn)) return;
                if (this._flowNavDidDrag) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                const step = btn.getAttribute('data-flow-step');
                if (step) this.jumpToFlowStep(step);
            });
            this._bindFlowNavDragScroll();
            this._applyFlowNavLevelFilter();
        }

        // Gyroscope toggle
        const gyroBtn = document.getElementById('btn-toggle-gyro');
        if (gyroBtn) {
            gyroBtn.addEventListener('click', () => {
                const active = this.viewer.toggleGyroscope();
                gyroBtn.classList.toggle('active', active);
                this.playTone(600, 'sine', 0.1);
            });
        }

        const timelineClose = document.getElementById('timeline-cinematic-close');
        if (timelineClose) {
            timelineClose.addEventListener('click', () => this.closeWhoWeAreCinematic());
        }
        const level2WhoClose = document.getElementById('level2-who-close');
        if (level2WhoClose) {
            level2WhoClose.addEventListener('click', () => this.closeLevel2WhoWeArePopup());
        }
        const level2ProductClose = document.getElementById('level2-product-close');
        if (level2ProductClose) {
            level2ProductClose.addEventListener('click', () => this.closeLevel2ProductAreasPopup());
        }
        const level2TherapeuticClose = document.getElementById('level2-therapeutic-close');
        if (level2TherapeuticClose) {
            level2TherapeuticClose.addEventListener('click', () => this.closeLevel2TherapeuticPanel());
        }

        // Popup images — block native drag + absorb pointer so 360 look never steals the gesture
        this._bindPopupMediaPointerLock();

        const valuesEntry = document.getElementById('values-entry-arrow');
        if (valuesEntry) {
            valuesEntry.addEventListener('click', () => this.openValuesExperienceFromPoster());
        }
        const posterHotspot = document.getElementById('vmv-poster-hotspot');
        if (posterHotspot) {
            posterHotspot.addEventListener('click', () => this.openValuesExperienceFromPoster());
        }

        // Fullscreen toggle — fixed FAB stays on every screen (including popups)
        const fsBtn = document.getElementById('btn-toggle-fullscreen');
        if (fsBtn) {
            const syncFullscreenUi = () => {
                const active = !!(
                    document.fullscreenElement
                    || document.webkitFullscreenElement
                    || document.msFullscreenElement
                );
                fsBtn.classList.toggle('is-fullscreen', active);
                fsBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
                fsBtn.title = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
                fsBtn.setAttribute('aria-label', active ? 'Exit Fullscreen' : 'Enter Fullscreen');
                const enterIcon = fsBtn.querySelector('.fullscreen-fab-enter');
                const exitIcon = fsBtn.querySelector('.fullscreen-fab-exit');
                if (enterIcon) enterIcon.hidden = active;
                if (exitIcon) exitIcon.hidden = !active;
            };

            fsBtn.addEventListener('click', () => {
                const active = !!(
                    document.fullscreenElement
                    || document.webkitFullscreenElement
                    || document.msFullscreenElement
                );
                const root = document.documentElement;
                if (!active) {
                    const req = root.requestFullscreen
                        || root.webkitRequestFullscreen
                        || root.msRequestFullscreen;
                    if (typeof req === 'function') {
                        Promise.resolve(req.call(root)).catch(() => {});
                    }
                } else {
                    const exit = document.exitFullscreen
                        || document.webkitExitFullscreen
                        || document.msExitFullscreen;
                    if (typeof exit === 'function') {
                        Promise.resolve(exit.call(document)).catch(() => {});
                    }
                }
            });

            document.addEventListener('fullscreenchange', syncFullscreenUi);
            document.addEventListener('webkitfullscreenchange', syncFullscreenUi);
            document.addEventListener('MSFullscreenChange', syncFullscreenUi);
            syncFullscreenUi();
        }

        // Audio mute — corner FAB + navigator drawer share one state
        const muteFab = document.getElementById('btn-mute-audio');
        if (muteFab) {
            muteFab.addEventListener('click', () => this.toggleAudioMuted());
        }
        const audioBtn = document.getElementById('btn-toggle-audio');
        if (audioBtn) {
            audioBtn.addEventListener('click', () => this.toggleAudioMuted());
        }
        this._syncAudioMuteUi();

        // SCORM Diagnostic drawer toggle (hidden while SCORM is disabled)
        const scormLogBtn = document.getElementById('btn-toggle-scorm-logs');
        const scormPanel = document.getElementById('scorm-diagnostics-panel');
        if (!window.SCORM_ENABLED) {
            if (scormLogBtn) scormLogBtn.style.display = 'none';
            if (scormPanel) {
                scormPanel.classList.remove('active');
                scormPanel.style.display = 'none';
            }
        } else if (scormLogBtn && scormPanel) {
            scormLogBtn.addEventListener('click', () => {
                scormPanel.classList.toggle('active');
            });
            const scormClose = document.getElementById('scorm-panel-close');
            if (scormClose) {
                scormClose.addEventListener('click', () => scormPanel.classList.remove('active'));
            }
        }

        // DEV ONLY — 360 orientation sliders
        this.bindDevOrientationPanel();

        // WebXR VR Session button
        const xrBtn = document.getElementById('btn-enter-xr');
        if (xrBtn) {
            if (navigator.xr) {
                navigator.xr.isSessionSupported('immersive-vr').then((supported) => {
                    if (supported) {
                        xrBtn.style.display = 'inline-flex';
                        xrBtn.addEventListener('click', () => this.enterVR());
                    }
                });
            }
        }
    }

    bindDevOrientationPanel() {
        this.devPanelOpen = false;
        this.tipPlacement = {
            left: 20,
            bottom: 29,
            width: 348,
            height: 440,
            tipWidth: 392,
            gap: -1,
            // Half-body bottom curve cut % (04 Reception 360 guide)
            curveCut: 38,
            curveSoft: 55,
            curveRadius: 50
        };
        this.level2GuidePlacement = {
            left: 0,
            bottom: 0,
            width: 220,
            height: 320,
            scale: 100,
            bottomCut: 0,
            cutRadius: 0
        };
        // Re-apply after defaults — applyDevSavedSettings() runs earlier in init()
        const savedDev = window.TABUK_DEV_SAVED;
        if (savedDev && savedDev.tipPlacement && typeof savedDev.tipPlacement === 'object') {
            this.tipPlacement = { ...this.tipPlacement, ...savedDev.tipPlacement };
        }
        if (savedDev && savedDev.level2GuidePlacement && typeof savedDev.level2GuidePlacement === 'object') {
            this.level2GuidePlacement = { ...this.level2GuidePlacement, ...savedDev.level2GuidePlacement };
        }
        this._tipAvatarMode = 'full';
        this._level2GuideKeying = false;
        this._level2GuideIdleLoop = false;
        this._level2GuideSeeking = false;
        this._level2GuideRaf = null;
        this._level2GuideLoopTimer = null;
        const panel = document.getElementById('dev-orientation-panel');
        const sphereYaw = document.getElementById('dev-sphere-yaw');
        const camPitch = document.getElementById('dev-cam-pitch');
        const camYaw = document.getElementById('dev-cam-yaw');
        const camZoom = document.getElementById('dev-cam-zoom');
        const hotSelect = document.getElementById('dev-hotspot-select');
        const hotPitch = document.getElementById('dev-hot-pitch');
        const hotYaw = document.getElementById('dev-hot-yaw');
        const placeBtn = document.getElementById('dev-place-at-view');
        const copyBtn = document.getElementById('dev-copy-orientation');
        const tipLeft = document.getElementById('dev-tip-left');
        const tipBottom = document.getElementById('dev-tip-bottom');
        const tipWidth = document.getElementById('dev-tip-width');
        const tipHeight = document.getElementById('dev-tip-height');
        const tipBoxWidth = document.getElementById('dev-tip-box-width');
        const tipGap = document.getElementById('dev-tip-gap');
        const guideCurve = document.getElementById('dev-guide-curve');
        const guideCurveSoft = document.getElementById('dev-guide-curve-soft');
        const guideCurveRadius = document.getElementById('dev-guide-curve-radius');
        const tipShowBtn = document.getElementById('dev-tip-show');
        const tipShowFullBtn = document.getElementById('dev-tip-show-full');
        const tipResetBtn = document.getElementById('dev-tip-reset');
        const l2GuideLeft = document.getElementById('dev-l2guide-left');
        const l2GuideBottom = document.getElementById('dev-l2guide-bottom');
        const l2GuideWidth = document.getElementById('dev-l2guide-width');
        const l2GuideHeight = document.getElementById('dev-l2guide-height');
        const l2GuideCut = document.getElementById('dev-l2guide-cut');
        const l2GuideRadius = document.getElementById('dev-l2guide-radius');
        const l2GuideScale = document.getElementById('dev-l2guide-scale');
        const l2GuideShowBtn = document.getElementById('dev-l2guide-show');
        const l2GuideHideBtn = document.getElementById('dev-l2guide-hide');
        const l2GuideResetBtn = document.getElementById('dev-l2guide-reset');
        const avatarHeight = document.getElementById('dev-avatar-height');
        const avatarWidth = document.getElementById('dev-avatar-width');
        const avatarRadius = document.getElementById('dev-avatar-radius');
        const avatarOffsetX = document.getElementById('dev-avatar-offset-x');
        const avatarOffsetY = document.getElementById('dev-avatar-offset-y');
        const avatarRot = document.getElementById('dev-avatar-rot');
        const avatarRotX = document.getElementById('dev-avatar-rot-x');
        const avatarRotZ = document.getElementById('dev-avatar-rot-z');
        const avatarScale = document.getElementById('dev-avatar-scale');
        const modelPitch = document.getElementById('dev-model-pitch');
        const modelYaw = document.getElementById('dev-model-yaw');
        const modelSelect = document.getElementById('dev-model-select');
        const modelPlaceModeBtn = document.getElementById('dev-model-place-mode');
        const modelPlaceViewBtn = document.getElementById('dev-model-place-view');
        const modelLookBtn = document.getElementById('dev-model-look');
        const modelReloadBtn = document.getElementById('dev-model-reload');
        const modelCopyBtn = document.getElementById('dev-model-copy');
        const namePitch = document.getElementById('dev-name-pitch');
        const nameYaw = document.getElementById('dev-name-yaw');
        const nameRot = document.getElementById('dev-name-rot');
        const placeNameBtn = document.getElementById('dev-place-name-at-view');
        const screenSelect = document.getElementById('dev-screen-select');
        const screenPosPitch = document.getElementById('dev-screen-pos-pitch');
        const screenPosYaw = document.getElementById('dev-screen-pos-yaw');
        const screenCorner = document.getElementById('dev-screen-corner');
        const screenPitch = document.getElementById('dev-screen-pitch');
        const screenYaw = document.getElementById('dev-screen-yaw');
        const screenRadius = document.getElementById('dev-screen-radius');
        const screenRot = document.getElementById('dev-screen-rot');
        const screenTiltTop = document.getElementById('dev-screen-tilt-top');
        const screenTiltBottom = document.getElementById('dev-screen-tilt-bottom');
        const placeScreenCornerBtn = document.getElementById('dev-place-screen-corner');
        const toggleCornerDragBtn = document.getElementById('dev-toggle-corner-drag');
        const labelY = document.getElementById('dev-label-y');
        const labelX = document.getElementById('dev-label-x');
        const playY = document.getElementById('dev-play-y');
        const promptWidthEl = document.getElementById('dev-prompt-width');
        const promptGap = document.getElementById('dev-prompt-gap');
        const arrowScaleEl = document.getElementById('dev-arrow-scale');
        const mapPlayScaleEl = document.getElementById('dev-map-play-scale');
        const hrScaleEl = document.getElementById('dev-hr-scale');
        const hrRadiusEl = document.getElementById('dev-hr-radius');
        const hrSpacingEl = document.getElementById('dev-hr-spacing');
        const hrLinkSpacingEl = document.getElementById('dev-hr-link-spacing');
        const hrPivotEl = document.getElementById('dev-hr-pivot');
        const hrRotXEl = document.getElementById('dev-hr-rotx');
        const hrRotYEl = document.getElementById('dev-hr-roty');
        const hrRotZEl = document.getElementById('dev-hr-rotz');
        const kioskPromptX = document.getElementById('dev-kiosk-prompt-x');
        const kioskPromptY = document.getElementById('dev-kiosk-prompt-y');
        if (!panel || !sphereYaw || !camPitch || !camYaw) return;

        const applyOrientation = () => {
            // Don't fight mouse look-drag — panel syncs from the camera instead
            if (this.viewer && this.viewer.isUserInteracting) {
                this.updateDevOrientationReadout();
                return;
            }
            const yaw = ((Number(camYaw.value) % 360) + 360) % 360;
            this.viewer.setSphereRotationY(Number(sphereYaw.value));
            this.viewer.setLookAt(Number(camPitch.value), yaw);
            // Write into the current slide's look/reveal target so Navigate / reload keep it
            // (same owner as DEV Save → courseData / devSavedSettings)
            if (typeof this._persistLiveOrientationToCourseData === 'function') {
                this._persistLiveOrientationToCourseData();
            }
            this.updateDevOrientationReadout();
        };

        const applyZoom = () => {
            if (!camZoom || !this.viewer) return;
            this.viewer.setFov(Number(camZoom.value), true);
            this.updateDevOrientationReadout();
        };

        const applyHotspot = () => {
            if (!hotSelect || !hotSelect.value) return;
            const pitch = Number(hotPitch.value);
            let yaw = Number(hotYaw.value);
            yaw = ((yaw % 360) + 360) % 360;
            const id = hotSelect.value;
            this.hotspots.setHotspotCoords(id, pitch, yaw);
            this.persistHotspotCoords(id, pitch, yaw);
            // Keep 3D avatar mesh in sync when Welcome Guide is selected
            const h = this.hotspots.getHotspotById(id);
            if (h && (h.type === 'avatar' || h.glue) && this.viewer) {
                if (!this.viewer.getSceneAvatarSettings(id)) {
                    this.viewer.addSceneAvatar(h);
                } else {
                    this.viewer.setSceneAvatarCoords(id, pitch, yaw);
                }
            }
            document.getElementById('dev-hot-pitch-val').textContent = `${Math.round(pitch)}°`;
            document.getElementById('dev-hot-yaw-val').textContent = `${Math.round(yaw)}°`;
            this.updateDevOrientationReadout();
        };

        const applySceneAvatarImage = () => {
            const id = this.getSelectedModelHotspotId();
            if (!id || !avatarRadius || !this.hotspots) return;
            const h = this.hotspots.getHotspotById(id);
            if (!h || (h.type !== 'avatar' && !h.glue)) return;

            const pitch = modelPitch ? Number(modelPitch.value) : h.pitch;
            let yaw = modelYaw ? Number(modelYaw.value) : h.yaw;
            yaw = ((yaw % 360) + 360) % 360;
            const worldHeight = avatarHeight ? Number(avatarHeight.value) : undefined;
            const worldWidth = avatarWidth ? Number(avatarWidth.value) : undefined;
            const radius = Number(avatarRadius.value);
            const offsetX = avatarOffsetX ? Number(avatarOffsetX.value) : 0;
            const offsetY = avatarOffsetY ? Number(avatarOffsetY.value) : 0;
            const worldRot = avatarRot ? Number(avatarRot.value) : 0;
            const worldRotX = avatarRotX ? Number(avatarRotX.value) : 0;
            const worldRotZ = avatarRotZ ? Number(avatarRotZ.value) : 0;
            const modelScale = avatarScale ? Number(avatarScale.value) / 100 : 1;

            this.hotspots.setHotspotCoords(id, pitch, yaw);
            if (!this.viewer.getSceneAvatarSettings(id)) {
                this.viewer.addSceneAvatar({ ...h, pitch, yaw });
            }
            this.viewer.setSceneAvatarTransform(id, {
                pitch, yaw, worldHeight, worldWidth, radius,
                worldRot, worldRotX, worldRotZ, modelScale, offsetX, offsetY
            });
            this.persistAvatarImageSettings(id, {
                pitch, yaw, worldHeight, worldWidth, radius,
                worldRot, worldRotX, worldRotZ, modelScale, offsetX, offsetY
            });

            const setTxt = (elId, text) => {
                const el = document.getElementById(elId);
                if (el) el.textContent = text;
            };
            setTxt('dev-model-pitch-val', `${Math.round(pitch * 10) / 10}°`);
            setTxt('dev-model-yaw-val', `${Math.round(yaw * 10) / 10}°`);
            setTxt('dev-avatar-radius-val', String(Math.round(radius)));
            setTxt('dev-avatar-offset-x-val', String(Math.round(offsetX)));
            setTxt('dev-avatar-offset-y-val', String(Math.round(offsetY)));
            setTxt('dev-avatar-rot-val', `${Math.round(worldRot)}°`);
            setTxt('dev-avatar-rot-x-val', `${Math.round(worldRotX)}°`);
            setTxt('dev-avatar-rot-z-val', `${Math.round(worldRotZ)}°`);
            setTxt('dev-avatar-scale-val', `${Math.round(modelScale * 100)}%`);
            if (typeof worldHeight === 'number') setTxt('dev-avatar-height-val', String(Math.round(worldHeight)));
            if (typeof worldWidth === 'number') setTxt('dev-avatar-width-val', String(Math.round(worldWidth)));
            this.updateDevModelExport();
            this.updateDevOrientationReadout();
        };

        this._applySceneAvatarImage = applySceneAvatarImage;

        const applyNameTag = () => {
            const id = this.getNameTagHotspotId();
            if (!id || !namePitch || !nameYaw) return;
            const pitch = Number(namePitch.value);
            let yaw = Number(nameYaw.value);
            yaw = ((yaw % 360) + 360) % 360;
            const rot = nameRot ? Number(nameRot.value) : 0;
            this.hotspots.setHotspotCoords(id, pitch, yaw);
            this.hotspots.setNametagRot(id, rot);
            this.persistAvatarNameTagSettings(id, { pitch, yaw, rot });
            const pVal = document.getElementById('dev-name-pitch-val');
            const yVal = document.getElementById('dev-name-yaw-val');
            const rVal = document.getElementById('dev-name-rot-val');
            if (pVal) pVal.textContent = `${Math.round(pitch)}°`;
            if (yVal) yVal.textContent = `${Math.round(yaw)}°`;
            if (rVal) rVal.textContent = `${Math.round(rot)}°`;
            this.updateDevOrientationReadout();
        };

        const applyScreenOverlayPosition = () => {
            if (!screenSelect || !screenSelect.value || !screenPosPitch || !screenPosYaw) return;
            const id = screenSelect.value;
            const pitch = this._round1(Number(screenPosPitch.value));
            let yaw = this._round1(Number(screenPosYaw.value));
            yaw = this._round1(((yaw % 360) + 360) % 360);
            this.viewer.setScreenOverlayCenter(id, pitch, yaw);
            this.persistScreenOverlaySettings(id);
            if (id === 'who_we_are_tv' || id === 'who_we_are_tv_57d') {
                this._refreshWhoWeAreHtmlConfig(id);
            }
            if (id === 'vmv_board_tv' || id === 'vmv_board_tv_corridor' || id === 'vmv_board_tv_57d') {
                this._refreshVmvHtmlConfig(id);
            }
            const center = this.viewer.getScreenOverlayCenter(id);
            const ppVal = document.getElementById('dev-screen-pos-pitch-val');
            const pyVal = document.getElementById('dev-screen-pos-yaw-val');
            if (center) {
                if (ppVal) ppVal.textContent = `${center.pitch.toFixed(1)}°`;
                if (pyVal) pyVal.textContent = `${center.yaw.toFixed(1)}°`;
            }
            // Keep active single-corner sliders synced with the shifted quad
            const live = this.viewer.getScreenOverlaySettings(id);
            if (live && screenCorner && screenPitch && screenYaw) {
                const c = live.corners[screenCorner.value || 'tl'];
                if (c) {
                    const cp = this._round1(c.pitch);
                    const cy = this._round1(((c.yaw % 360) + 360) % 360);
                    screenPitch.value = String(cp);
                    screenYaw.value = String(cy);
                    const pVal = document.getElementById('dev-screen-pitch-val');
                    const yVal = document.getElementById('dev-screen-yaw-val');
                    if (pVal) pVal.textContent = `${cp.toFixed(1)}°`;
                    if (yVal) yVal.textContent = `${cy.toFixed(1)}°`;
                }
            }
            this.updateDevOrientationReadout();
        };

        const applyScreenOverlay = () => {
            if (!screenSelect || !screenSelect.value || !screenCorner || !screenPitch || !screenYaw) return;
            const id = screenSelect.value;
            const corner = screenCorner.value;
            const pitch = this._round1(Number(screenPitch.value));
            let yaw = this._round1(Number(screenYaw.value));
            yaw = this._round1(((yaw % 360) + 360) % 360);
            const radius = this._round1(screenRadius ? Number(screenRadius.value) : 480);
            const rot = this._round1(screenRot ? Number(screenRot.value) : 0);
            const tiltTop = this._round1(screenTiltTop ? Number(screenTiltTop.value) : 0);
            const tiltBottom = this._round1(screenTiltBottom ? Number(screenTiltBottom.value) : 0);
            this.viewer.setScreenOverlayCorner(id, corner, pitch, yaw);
            this.viewer.setScreenOverlayRadius(id, radius);
            this.viewer.setScreenOverlayRot(id, rot);
            this.viewer.setScreenOverlayTilt(id, { tiltTop, tiltBottom });
            this.persistScreenOverlaySettings(id);
            if (id === 'who_we_are_tv' || id === 'who_we_are_tv_57d') {
                this._refreshWhoWeAreHtmlConfig(id);
            }
            if (id === 'vmv_board_tv' || id === 'vmv_board_tv_corridor' || id === 'vmv_board_tv_57d') {
                this._refreshVmvHtmlConfig(id);
            }
            const center = this.viewer.getScreenOverlayCenter(id);
            if (center) {
                if (screenPosPitch) screenPosPitch.value = String(center.pitch);
                if (screenPosYaw) screenPosYaw.value = String(center.yaw);
                const ppVal = document.getElementById('dev-screen-pos-pitch-val');
                const pyVal = document.getElementById('dev-screen-pos-yaw-val');
                if (ppVal) ppVal.textContent = `${center.pitch.toFixed(1)}°`;
                if (pyVal) pyVal.textContent = `${center.yaw.toFixed(1)}°`;
            }
            const pVal = document.getElementById('dev-screen-pitch-val');
            const yVal = document.getElementById('dev-screen-yaw-val');
            const rVal = document.getElementById('dev-screen-radius-val');
            const rotVal = document.getElementById('dev-screen-rot-val');
            const tiltTopVal = document.getElementById('dev-screen-tilt-top-val');
            const tiltBottomVal = document.getElementById('dev-screen-tilt-bottom-val');
            if (pVal) pVal.textContent = `${pitch.toFixed(1)}°`;
            if (yVal) yVal.textContent = `${yaw.toFixed(1)}°`;
            if (rVal) rVal.textContent = radius.toFixed(1);
            if (rotVal) rotVal.textContent = `${rot.toFixed(1)}°`;
            if (tiltTopVal) tiltTopVal.textContent = `${tiltTop.toFixed(1)}°`;
            if (tiltBottomVal) tiltBottomVal.textContent = `${tiltBottom.toFixed(1)}°`;
            this.updateDevOrientationReadout();
        };

        const applyTipPlacement = () => {
            if (!tipLeft || !tipBottom || !tipWidth || !tipHeight || !tipBoxWidth || !tipGap) return;
            this.tipPlacement = {
                left: Number(tipLeft.value),
                bottom: Number(tipBottom.value),
                width: Number(tipWidth.value),
                height: Number(tipHeight.value),
                tipWidth: Number(tipBoxWidth.value),
                gap: Number(tipGap.value),
                curveCut: typeof this.tipPlacement.curveCut === 'number' ? this.tipPlacement.curveCut : 38,
                curveSoft: typeof this.tipPlacement.curveSoft === 'number' ? this.tipPlacement.curveSoft : 55,
                curveRadius: typeof this.tipPlacement.curveRadius === 'number' ? this.tipPlacement.curveRadius : 50
            };
            this.applyTipPlacementStyles();
            this.updateDevOrientationReadout();
        };

        const applyGuideCurveCut = () => {
            const cut = guideCurve ? Number(guideCurve.value) : 38;
            const soft = guideCurveSoft ? Number(guideCurveSoft.value) : 55;
            const radius = guideCurveRadius ? Number(guideCurveRadius.value) : 50;
            if (!this.tipPlacement) this.tipPlacement = {};
            this.tipPlacement.curveCut = cut;
            this.tipPlacement.curveSoft = soft;
            this.tipPlacement.curveRadius = radius;
            const cutVal = document.getElementById('dev-guide-curve-val');
            const softVal = document.getElementById('dev-guide-curve-soft-val');
            const radiusVal = document.getElementById('dev-guide-curve-radius-val');
            if (cutVal) cutVal.textContent = `${Math.round(cut)}%`;
            if (softVal) softVal.textContent = `${Math.round(soft)}%`;
            if (radiusVal) radiusVal.textContent = `${Math.round(radius)}%`;
            // Live update stuck 360 guide
            if (this.viewer && typeof this.viewer.setSceneAvatarCurveCut === 'function') {
                this.viewer.setSceneAvatarCurveCut('reception_guide_360', cut, soft, radius);
            }
            const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
            const guide = scene && (scene.hotspots || []).find((h) => h.id === 'reception_guide_360');
            if (guide) {
                guide.curveCut = cut;
                guide.curveSoft = soft;
                guide.curveRadius = radius;
                guide.halfBody = true;
            }
            this.persistAvatarImageSettings('reception_guide_360', {
                curveCut: cut,
                curveSoft: soft,
                curveRadius: radius
            });
            this.updateDevOrientationReadout();
            this.updateDevModelExport();
        };

        const applyLevel2GuidePlacement = () => {
            if (!l2GuideLeft || !l2GuideBottom || !l2GuideWidth || !l2GuideHeight) return;
            const prev = this.level2GuidePlacement || {};
            this.level2GuidePlacement = {
                left: Number(l2GuideLeft.value),
                bottom: Number(l2GuideBottom.value),
                width: Number(l2GuideWidth.value),
                height: Number(l2GuideHeight.value),
                scale: l2GuideScale ? Number(l2GuideScale.value) : (typeof prev.scale === 'number' ? prev.scale : 100),
                bottomCut: l2GuideCut ? Number(l2GuideCut.value) : (typeof prev.bottomCut === 'number' ? prev.bottomCut : 0),
                cutRadius: l2GuideRadius ? Number(l2GuideRadius.value) : (typeof prev.cutRadius === 'number' ? prev.cutRadius : 0)
            };
            this.applyLevel2GuidePlacementStyles();
            this.updateDevOrientationReadout();
        };

        const applyTabletLabelOffset = () => {
            if (!hotSelect || !hotSelect.value || !labelY || !labelX) return;
            const id = hotSelect.value;
            const h = this.hotspots.getHotspotById(id);
            // Tablets / CEO TV play only — not Level 2 kiosk (glue portal image)
            if (!h || !(h.icon === 'monitor' || h.icon === 'ipad')) return;
            const labelOffsetY = Number(labelY.value);
            const labelOffsetX = Number(labelX.value);
            const playOffsetY = playY ? Number(playY.value) : -48;
            const promptWidth = promptWidthEl ? Number(promptWidthEl.value) : 160;
            this.hotspots.setLabelOffset(id, { labelOffsetY, labelOffsetX, playOffsetY, promptWidth });
            this.persistTabletLabelOffset(id, { labelOffsetY, labelOffsetX, playOffsetY, promptWidth });
            const yVal = document.getElementById('dev-label-y-val');
            const xVal = document.getElementById('dev-label-x-val');
            const pVal = document.getElementById('dev-play-y-val');
            const wVal = document.getElementById('dev-prompt-width-val');
            if (yVal) yVal.textContent = `${Math.round(labelOffsetY)}px`;
            if (xVal) xVal.textContent = `${Math.round(labelOffsetX)}px`;
            if (pVal) pVal.textContent = `${Math.round(playOffsetY)}px`;
            if (wVal) wVal.textContent = `${Math.round(promptWidth)}px`;
            this.updateDevOrientationReadout();
        };

        const applyArrowPromptGap = () => {
            if (!hotSelect || !hotSelect.value || !promptGap) return;
            const id = hotSelect.value;
            const h = this.hotspots.getHotspotById(id);
            if (!h || h.type !== 'portal' || (h.glue && h.image)) return;
            const promptOffsetY = Number(promptGap.value);
            this.hotspots.setPromptOffsetY(id, promptOffsetY);
            this.persistArrowPromptOffset(id, { promptOffsetY });
            const gVal = document.getElementById('dev-prompt-gap-val');
            if (gVal) gVal.textContent = `${Math.round(promptOffsetY)}px`;
            this.updateDevOrientationReadout();
        };

        const applyKioskPromptBox = () => {
            if (!hotSelect || !hotSelect.value || !kioskPromptX || !kioskPromptY) return;
            const id = hotSelect.value;
            const h = this.hotspots.getHotspotById(id);
            if (!h || h.type !== 'portal' || !(h.glue && h.image)) return;
            const promptOffsetX = Number(kioskPromptX.value);
            const promptOffsetY = Number(kioskPromptY.value);
            this.hotspots.setKioskPromptOffset(id, { promptOffsetX, promptOffsetY });
            this.persistArrowPromptOffset(id, { promptOffsetX, promptOffsetY });
            const xVal = document.getElementById('dev-kiosk-prompt-x-val');
            const yVal = document.getElementById('dev-kiosk-prompt-y-val');
            if (xVal) xVal.textContent = `${Math.round(promptOffsetX)}px`;
            if (yVal) yVal.textContent = `${Math.round(promptOffsetY)}px`;
            this.updateDevOrientationReadout();
        };

        const applyArrowScale = () => {
            if (!hotSelect || !hotSelect.value || !arrowScaleEl) return;
            const id = hotSelect.value;
            const h = this.hotspots.getHotspotById(id);
            if (!h || h.type !== 'portal') return;
            const arrowScale = Number(arrowScaleEl.value) / 100;
            this.hotspots.setArrowScale(id, arrowScale);
            this.persistArrowPromptOffset(id, { arrowScale });
            const sVal = document.getElementById('dev-arrow-scale-val');
            if (sVal) sVal.textContent = `${Math.round(arrowScale * 100)}%`;
            this.updateDevOrientationReadout();
        };

        const arrowYawEl = document.getElementById('dev-arrow-yaw');
        const arrowCountEl = document.getElementById('dev-arrow-count');
        const arrowCurveEl = document.getElementById('dev-arrow-curve');
        const arrowSpacingEl = document.getElementById('dev-arrow-spacing');
        const applyArrowYaw = () => {
            if (!hotSelect || !hotSelect.value || !arrowYawEl) return;
            const id = hotSelect.value;
            const h = this.hotspots.getHotspotById(id);
            if (!h || h.type !== 'portal') return;
            const arrowYaw = Number(arrowYawEl.value);
            this.hotspots.setArrowYaw(id, arrowYaw);
            this.persistArrowPromptOffset(id, { arrowYaw });
            const yVal = document.getElementById('dev-arrow-yaw-val');
            if (yVal) yVal.textContent = `${Math.round(arrowYaw)}°`;
            this.updateDevOrientationReadout();
        };
        const applyArrowCurveLayout = () => {
            if (!hotSelect || !hotSelect.value) return;
            const id = hotSelect.value;
            const h = this.hotspots.getHotspotById(id);
            if (!h || h.type !== 'portal' || h.arrowVersion !== 'v2') return;
            const arrowCount = arrowCountEl ? Number(arrowCountEl.value) : 6;
            const arrowCurve = arrowCurveEl ? Number(arrowCurveEl.value) : 100;
            const arrowSpacing = arrowSpacingEl ? Number(arrowSpacingEl.value) : 1;
            this.hotspots.setArrowCurveLayout(id, { arrowCount, arrowCurve, arrowSpacing });
            this.persistArrowPromptOffset(id, { arrowCount, arrowCurve, arrowSpacing });
            const cVal = document.getElementById('dev-arrow-count-val');
            const uVal = document.getElementById('dev-arrow-curve-val');
            const spVal = document.getElementById('dev-arrow-spacing-val');
            if (cVal) cVal.textContent = String(Math.round(arrowCount));
            if (uVal) uVal.textContent = `${Math.round(arrowCurve)}%`;
            if (spVal) spVal.textContent = Number(arrowSpacing).toFixed(2);
            this.updateDevOrientationReadout();
        };

        sphereYaw.addEventListener('input', applyOrientation);
        camPitch.addEventListener('input', applyOrientation);
        camYaw.addEventListener('input', applyOrientation);
        if (camZoom) camZoom.addEventListener('input', applyZoom);
        if (hotPitch) hotPitch.addEventListener('input', applyHotspot);
        if (hotYaw) hotYaw.addEventListener('input', applyHotspot);
        if (modelPitch) modelPitch.addEventListener('input', applySceneAvatarImage);
        if (modelYaw) modelYaw.addEventListener('input', applySceneAvatarImage);
        if (avatarHeight) avatarHeight.addEventListener('input', applySceneAvatarImage);
        if (avatarWidth) avatarWidth.addEventListener('input', applySceneAvatarImage);
        if (avatarRadius) avatarRadius.addEventListener('input', applySceneAvatarImage);
        if (avatarOffsetX) avatarOffsetX.addEventListener('input', applySceneAvatarImage);
        if (avatarOffsetY) avatarOffsetY.addEventListener('input', applySceneAvatarImage);
        if (avatarRot) avatarRot.addEventListener('input', applySceneAvatarImage);
        if (avatarRotX) avatarRotX.addEventListener('input', applySceneAvatarImage);
        if (avatarRotZ) avatarRotZ.addEventListener('input', applySceneAvatarImage);
        if (avatarScale) avatarScale.addEventListener('input', applySceneAvatarImage);
        if (modelSelect) {
            modelSelect.addEventListener('change', () => {
                this.loadAvatarImageSettingsIntoDevSliders();
                this._syncDevGuideCurveBlockVisibility();
                this.updateDevModelExport();
            });
        }
        if (modelPlaceModeBtn) {
            modelPlaceModeBtn.addEventListener('click', () => this.toggleDevModelPlaceMode());
        }
        if (modelPlaceViewBtn) {
            modelPlaceViewBtn.addEventListener('click', () => {
                if (!this.viewer || !modelPitch || !modelYaw) return;
                const pitch = Math.round(this.viewer.targetPitch * 10) / 10;
                let yaw = Math.round(this.viewer.targetYaw * 10) / 10;
                yaw = ((yaw % 360) + 360) % 360;
                modelPitch.value = String(pitch);
                modelYaw.value = String(yaw);
                applySceneAvatarImage();
                this.playTone(620, 'sine', 0.1);
            });
        }
        if (modelLookBtn) {
            modelLookBtn.addEventListener('click', () => {
                const id = this.getSelectedModelHotspotId();
                const s = id && this.viewer ? this.viewer.getSceneAvatarSettings(id) : null;
                if (!s) return;
                this.viewer.setLookAt(s.pitch, s.yaw);
                this.syncDevOrientationPanel();
            });
        }
        if (modelReloadBtn) {
            modelReloadBtn.addEventListener('click', () => this.reloadSelectedModelAvatar());
        }
        if (modelCopyBtn) {
            modelCopyBtn.addEventListener('click', async () => {
                const pre = document.getElementById('dev-model-export');
                const text = pre ? pre.textContent : '';
                try {
                    await navigator.clipboard.writeText(text);
                    modelCopyBtn.textContent = 'Copied!';
                    setTimeout(() => { modelCopyBtn.textContent = 'Copy model values'; }, 1200);
                } catch (err) {
                    prompt('Copy these values:', text);
                }
            });
        }

        const applyFrameLook = () => this.applyDevFrameLook();
        ['dev-frame-metal', 'dev-frame-rough', 'dev-frame-emissive', 'dev-frame-wrap', 'dev-poster-bright']
            .forEach((elId) => {
                const el = document.getElementById(elId);
                if (el) el.addEventListener('input', applyFrameLook);
            });

        this._onDevModelPlaceClick = (event) => {
            if (!this._devModelPlaceMode || !this.viewer) return;
            event.preventDefault();
            event.stopPropagation();
            const coords = this.viewer.screenToPitchYaw(event.clientX, event.clientY);
            if (!coords) return;
            if (modelPitch) modelPitch.value = String(coords.pitch);
            if (modelYaw) modelYaw.value = String(coords.yaw);
            applySceneAvatarImage();
            this.setDevModelPlaceMode(false);
            this.playTone(720, 'sine', 0.12);
        };
        this._onDevModelPlaceKey = (event) => {
            if (event.key === 'Escape' && this._devModelPlaceMode) {
                this.setDevModelPlaceMode(false);
            }
        };
        if (namePitch) namePitch.addEventListener('input', applyNameTag);
        if (nameYaw) nameYaw.addEventListener('input', applyNameTag);
        if (nameRot) nameRot.addEventListener('input', applyNameTag);
        if (screenPosPitch) screenPosPitch.addEventListener('input', applyScreenOverlayPosition);
        if (screenPosYaw) screenPosYaw.addEventListener('input', applyScreenOverlayPosition);
        if (screenPitch) screenPitch.addEventListener('input', applyScreenOverlay);
        if (screenYaw) screenYaw.addEventListener('input', applyScreenOverlay);
        if (screenRadius) screenRadius.addEventListener('input', applyScreenOverlay);
        if (screenRot) screenRot.addEventListener('input', applyScreenOverlay);
        if (screenTiltTop) screenTiltTop.addEventListener('input', applyScreenOverlay);
        if (screenTiltBottom) screenTiltBottom.addEventListener('input', applyScreenOverlay);
        if (screenSelect) {
            screenSelect.addEventListener('change', () => this.loadScreenOverlayIntoDevSliders());
        }
        if (screenCorner) {
            screenCorner.addEventListener('change', () => {
                this.loadScreenOverlayIntoDevSliders();
                this._updateCornerDragHandles();
            });
        }
        if (toggleCornerDragBtn) {
            toggleCornerDragBtn.addEventListener('click', () => {
                this.setCornerDragMode(!this._cornerDragActive);
            });
        }
        if (tipLeft) tipLeft.addEventListener('input', applyTipPlacement);
        if (tipBottom) tipBottom.addEventListener('input', applyTipPlacement);
        if (tipWidth) tipWidth.addEventListener('input', applyTipPlacement);
        if (tipHeight) tipHeight.addEventListener('input', applyTipPlacement);
        if (guideCurve) guideCurve.addEventListener('input', applyGuideCurveCut);
        if (guideCurveSoft) guideCurveSoft.addEventListener('input', applyGuideCurveCut);
        if (guideCurveRadius) guideCurveRadius.addEventListener('input', applyGuideCurveCut);
        if (l2GuideLeft) l2GuideLeft.addEventListener('input', applyLevel2GuidePlacement);
        if (l2GuideBottom) l2GuideBottom.addEventListener('input', applyLevel2GuidePlacement);
        if (l2GuideWidth) l2GuideWidth.addEventListener('input', applyLevel2GuidePlacement);
        if (l2GuideHeight) l2GuideHeight.addEventListener('input', applyLevel2GuidePlacement);
        if (l2GuideCut) l2GuideCut.addEventListener('input', applyLevel2GuidePlacement);
        if (l2GuideRadius) l2GuideRadius.addEventListener('input', applyLevel2GuidePlacement);
        if (l2GuideScale) l2GuideScale.addEventListener('input', applyLevel2GuidePlacement);
        if (tipBoxWidth) tipBoxWidth.addEventListener('input', applyTipPlacement);
        if (tipGap) tipGap.addEventListener('input', applyTipPlacement);
        if (labelY) labelY.addEventListener('input', applyTabletLabelOffset);
        if (labelX) labelX.addEventListener('input', applyTabletLabelOffset);
        if (playY) playY.addEventListener('input', applyTabletLabelOffset);
        if (promptWidthEl) promptWidthEl.addEventListener('input', applyTabletLabelOffset);
        if (promptGap) promptGap.addEventListener('input', applyArrowPromptGap);
        if (kioskPromptX) kioskPromptX.addEventListener('input', applyKioskPromptBox);
        if (kioskPromptY) kioskPromptY.addEventListener('input', applyKioskPromptBox);
        if (arrowScaleEl) arrowScaleEl.addEventListener('input', applyArrowScale);
        const applyMapPlayScale = () => {
            if (!mapPlayScaleEl || !this.hotspots) return;
            const scale = Number(mapPlayScaleEl.value) / 100;
            this.hotspots.setMapPlayScale(scale);
            this.persistMapPlayScale(scale);
            const sVal = document.getElementById('dev-map-play-scale-val');
            if (sVal) sVal.textContent = `${Math.round(scale * 100)}%`;
        };
        if (mapPlayScaleEl) mapPlayScaleEl.addEventListener('input', applyMapPlayScale);
        if (arrowYawEl) arrowYawEl.addEventListener('input', applyArrowYaw);
        if (arrowCountEl) arrowCountEl.addEventListener('input', applyArrowCurveLayout);
        if (arrowCurveEl) arrowCurveEl.addEventListener('input', applyArrowCurveLayout);
        if (arrowSpacingEl) arrowSpacingEl.addEventListener('input', applyArrowCurveLayout);

        const applyHrCard = () => {
            const id = 'level3_hr_services';
            if (!this.hotspots) return;
            const h = this.hotspots.getHotspotById(id);
            if (!h || h.icon !== 'hrPill') return;
            if (hrScaleEl) {
                const scale = Number(hrScaleEl.value) / 100;
                this.hotspots.setHrScale(id, scale);
                const sVal = document.getElementById('dev-hr-scale-val');
                if (sVal) sVal.textContent = `${Math.round(scale * 100)}%`;
            }
            if (hrRadiusEl) {
                const radius = Number(hrRadiusEl.value);
                this.hotspots.setHrRadius(id, radius);
                const rVal = document.getElementById('dev-hr-radius-val');
                if (rVal) rVal.textContent = String(Math.round(radius));
            }
            const pivot = hrPivotEl && hrPivotEl.value === 'top' ? 'top' : 'center';
            const rotX = hrRotXEl ? Number(hrRotXEl.value) : 0;
            const rotY = hrRotYEl ? Number(hrRotYEl.value) : 0;
            const rotZ = hrRotZEl ? Number(hrRotZEl.value) : 0;
            const hrSpacing = hrSpacingEl ? Number(hrSpacingEl.value) : 10;
            const hrLinkSpacing = hrLinkSpacingEl ? Number(hrLinkSpacingEl.value) : 6;
            this.hotspots.setHrPivot(id, {
                hrPivot: pivot, rotX, rotY, rotZ, hrSpacing, hrLinkSpacing
            });
            const scale = hrScaleEl ? Number(hrScaleEl.value) / 100 : undefined;
            const radius = hrRadiusEl ? Number(hrRadiusEl.value) : undefined;
            this.persistHrPivot(id, {
                hrPivot: pivot, rotX, rotY, rotZ, scale, radius, hrSpacing, hrLinkSpacing
            });
            const setRotLabel = (elId, n) => {
                const el = document.getElementById(elId);
                if (el) el.textContent = `${Math.round(n * 10) / 10}°`;
            };
            setRotLabel('dev-hr-rotx-val', rotX);
            setRotLabel('dev-hr-roty-val', rotY);
            setRotLabel('dev-hr-rotz-val', rotZ);
            const spVal = document.getElementById('dev-hr-spacing-val');
            const lspVal = document.getElementById('dev-hr-link-spacing-val');
            if (spVal) spVal.textContent = `${Math.round(hrSpacing)}px`;
            if (lspVal) lspVal.textContent = `${Math.round(hrLinkSpacing)}px`;
            this.updateDevOrientationReadout();
        };
        if (hrScaleEl) hrScaleEl.addEventListener('input', applyHrCard);
        if (hrRadiusEl) hrRadiusEl.addEventListener('input', applyHrCard);
        if (hrSpacingEl) hrSpacingEl.addEventListener('input', applyHrCard);
        if (hrLinkSpacingEl) hrLinkSpacingEl.addEventListener('input', applyHrCard);
        if (hrPivotEl) hrPivotEl.addEventListener('change', applyHrCard);
        if (hrRotXEl) hrRotXEl.addEventListener('input', applyHrCard);
        if (hrRotYEl) hrRotYEl.addEventListener('input', applyHrCard);
        if (hrRotZEl) hrRotZEl.addEventListener('input', applyHrCard);

        if (hotSelect) {
            hotSelect.addEventListener('change', () => {
                this.loadSelectedHotspotIntoDevSliders();
                this.loadAvatarImageSettingsIntoDevSliders();
                this.loadNameTagSettingsIntoDevSliders();
                this.loadTabletLabelOffsetIntoDevSliders();
                this.loadArrowPromptGapIntoDevSliders();
                this.loadKioskPromptBoxIntoDevSliders();
                this.loadHrPivotIntoDevSliders();
                // Force the selected hotspot into view while editing (even if normally gated)
                if (this.devPanelOpen && hotSelect.value && this.hotspots
                    && typeof this.hotspots.setHotspotHidden === 'function') {
                    this.hotspots.setHotspotHidden(hotSelect.value, false);
                    this.refreshDevHotspotList();
                }
            });
        }

        if (placeBtn) {
            placeBtn.addEventListener('click', () => {
                if (!hotSelect || !hotSelect.value) return;
                const pitch = Math.round(this.viewer.targetPitch);
                let yaw = Math.round(this.viewer.targetYaw);
                yaw = ((yaw % 360) + 360) % 360;
                hotPitch.value = String(pitch);
                hotYaw.value = String(yaw);
                this.hotspots.setHotspotCoords(hotSelect.value, pitch, yaw);
                this.persistHotspotCoords(hotSelect.value, pitch, yaw);
                this.loadSelectedHotspotIntoDevSliders();
                this.updateDevOrientationReadout();
            });
        }

        if (placeNameBtn) {
            placeNameBtn.addEventListener('click', () => {
                const id = this.getNameTagHotspotId();
                if (!id || !namePitch || !nameYaw) return;
                const pitch = Math.round(this.viewer.targetPitch);
                let yaw = Math.round(this.viewer.targetYaw);
                yaw = ((yaw % 360) + 360) % 360;
                const rot = nameRot ? Number(nameRot.value) : 0;
                namePitch.value = String(pitch);
                nameYaw.value = String(yaw);
                this.hotspots.setHotspotCoords(id, pitch, yaw);
                this.hotspots.setNametagRot(id, rot);
                this.persistAvatarNameTagSettings(id, { pitch, yaw, rot });
                this.loadNameTagSettingsIntoDevSliders();
                this.updateDevOrientationReadout();
            });
        }

        if (placeScreenCornerBtn) {
            placeScreenCornerBtn.addEventListener('click', () => {
                if (!screenSelect || !screenSelect.value || !screenCorner || !screenPitch || !screenYaw) return;
                const pitch = this._round1(this.viewer.targetPitch);
                let yaw = this._round1(this.viewer.targetYaw);
                yaw = this._round1(((yaw % 360) + 360) % 360);
                screenPitch.value = String(pitch);
                screenYaw.value = String(yaw);
                this.viewer.setScreenOverlayCorner(screenSelect.value, screenCorner.value, pitch, yaw);
                this.persistScreenOverlaySettings(screenSelect.value);
                if (screenSelect.value === 'who_we_are_tv' || screenSelect.value === 'who_we_are_tv_57d') {
                    this._refreshWhoWeAreHtmlConfig(screenSelect.value);
                }
                if (screenSelect.value === 'vmv_board_tv'
                    || screenSelect.value === 'vmv_board_tv_corridor'
                    || screenSelect.value === 'vmv_board_tv_57d') {
                    this._refreshVmvHtmlConfig(screenSelect.value);
                }
                this.loadScreenOverlayIntoDevSliders();
                this.updateDevOrientationReadout();
            });
        }

        if (tipShowBtn) {
            tipShowBtn.addEventListener('click', () => {
                this.showReceptionTip(
                    'And now, a personal welcome from our CHRO.',
                    { animate: false, showAvatar: false }
                );
                this.applyTipPlacementStyles();
            });
        }
        if (tipShowFullBtn) {
            tipShowFullBtn.addEventListener('click', () => {
                this.showReceptionTip(
                    'And now, a personal welcome from our CHRO.',
                    { animate: false, showAvatar: false }
                );
                this.applyTipPlacementStyles();
            });
        }

        const guide04Select = document.getElementById('dev-guide-04-select');
        const guide04Look = document.getElementById('dev-guide-04-look');
        const guide05Select = document.getElementById('dev-guide-05-select');
        const guide05Look = document.getElementById('dev-guide-05-look');
        const guide06Select = document.getElementById('dev-guide-06-select');
        const guide06Look = document.getElementById('dev-guide-06-look');
        const guide07Select = document.getElementById('dev-guide-07-select');
        const guide07Look = document.getElementById('dev-guide-07-look');
        const guide13Select = document.getElementById('dev-guide-13-select');
        const guide13Look = document.getElementById('dev-guide-13-look');
        const guide24Select = document.getElementById('dev-guide-24-select');
        const guide24Look = document.getElementById('dev-guide-24-look');
        if (guide04Select) {
            guide04Select.addEventListener('click', () => this._selectDevGuideAvatar('reception_guide_360'));
        }
        if (guide04Look) {
            guide04Look.addEventListener('click', () => this._lookAtDevGuideAvatar('reception_guide_360'));
        }
        if (guide05Select) {
            guide05Select.addEventListener('click', () => this._selectDevGuideAvatar('ceo_guide_360'));
        }
        if (guide05Look) {
            guide05Look.addEventListener('click', () => this._lookAtDevGuideAvatar('ceo_guide_360'));
        }
        if (guide06Select) {
            guide06Select.addEventListener('click', () => this._selectDevGuideAvatar('chro_guide_360'));
        }
        if (guide06Look) {
            guide06Look.addEventListener('click', () => this._lookAtDevGuideAvatar('chro_guide_360'));
        }
        if (guide07Select) {
            guide07Select.addEventListener('click', () => this._selectDevGuideAvatar('who_guide_360'));
        }
        if (guide07Look) {
            guide07Look.addEventListener('click', () => this._lookAtDevGuideAvatar('who_guide_360'));
        }
        if (guide13Select) {
            guide13Select.addEventListener('click', () => this._selectDevGuideAvatar('corridor_guide_360'));
        }
        if (guide13Look) {
            guide13Look.addEventListener('click', () => this._lookAtDevGuideAvatar('corridor_guide_360'));
        }
        if (guide24Select) {
            guide24Select.addEventListener('click', () => this._selectDevGuideAvatar('map_select_guide_360'));
        }
        if (guide24Look) {
            guide24Look.addEventListener('click', () => this._lookAtDevGuideAvatar('map_select_guide_360'));
        }

        if (tipResetBtn) {
            tipResetBtn.addEventListener('click', () => {
                this.tipPlacement = {
                    left: 20,
                    bottom: 29,
                    width: 348,
                    height: 440,
                    tipWidth: 392,
                    gap: -1,
                    curveCut: 38,
                    curveSoft: 55,
                    curveRadius: 50
                };
                this.syncDevTipPlacementSliders();
                this.syncDevGuideCurveSliders();
                this.applyTipPlacementStyles();
                this.updateDevOrientationReadout();
            });
        }
        if (l2GuideShowBtn) {
            l2GuideShowBtn.addEventListener('click', () => {
                this.startLevel2GuideHud({ force: true });
                this.applyLevel2GuidePlacementStyles();
            });
        }
        if (l2GuideHideBtn) {
            l2GuideHideBtn.addEventListener('click', () => this.stopLevel2GuideHud());
        }
        if (l2GuideResetBtn) {
            l2GuideResetBtn.addEventListener('click', () => {
                this.level2GuidePlacement = {
                    left: 0,
                    bottom: 0,
                    width: 220,
                    height: 320,
                    scale: 100,
                    bottomCut: 0,
                    cutRadius: 0
                };
                this.syncDevLevel2GuideSliders();
                this.applyLevel2GuidePlacementStyles();
                this.updateDevOrientationReadout();
            });
        }

        // Type 0080 to open DEV; Space / Esc to hide; ← → change slides when open
        window.addEventListener('keydown', (e) => {
            const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
            if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) {
                return;
            }
            if (this.devPanelOpen && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
                e.preventDefault();
                if (e.key === 'ArrowLeft') this.devSlidePrev();
                else this.devSlideNext();
                return;
            }
            if (this.devPanelOpen && (e.code === 'Space' || e.key === ' ' || e.key === 'Escape')) {
                e.preventDefault();
                this._devUnlockBuffer = '';
                this.toggleDevOrientationPanel(false);
                return;
            }
            // Unlock code — digits only (keep last N keys)
            if (!this.devPanelOpen && /^[0-9]$/.test(e.key)) {
                this._devUnlockBuffer = (this._devUnlockBuffer + e.key).slice(-this._devUnlockCode.length);
                if (this._devUnlockBuffer === this._devUnlockCode) {
                    e.preventDefault();
                    this._devUnlockBuffer = '';
                    this.toggleDevOrientationPanel(true);
                }
                return;
            }
            if (!/^[0-9]$/.test(e.key)) this._devUnlockBuffer = '';
        });

        this.viewer.onSceneRendered = () => {
            if (this.devPanelOpen) {
                this.syncDevOrientationPanel(true);
            }
            if (this.hotspots) this.hotspots.updatePositions();
            if (this.whoWeAreStandee) this.whoWeAreStandee.update();
            if (this.vmvPosterPanel) this.vmvPosterPanel.update();
        };

        if (copyBtn) {
            copyBtn.addEventListener('click', async () => {
                const values = document.getElementById('dev-orientation-values');
                const text = values ? values.textContent : '';
                try {
                    await navigator.clipboard.writeText(text);
                    copyBtn.textContent = 'Copied!';
                    setTimeout(() => { copyBtn.textContent = 'Copy values'; }, 1200);
                } catch (err) {
                    prompt('Copy these values:', text);
                }
            });
        }

        this.syncDevTipPlacementSliders();
        this.applyTipPlacementStyles();
        this.syncDevLevel2GuideSliders();
        this.applyLevel2GuidePlacementStyles();
        this.bindDevSlideNav();
        this.bindDevFootprintPins();
        this.bindWhoWeAreBackdropDev();
        this.bindProductAnatomyOpacityDev();
        this.bindTherapeuticCardOpacityDev();
        this.bindTherapeuticCardBlurDev();
        this.bindTherapeuticCardGlassColorDev();
        this.bindTherapeuticCardFrameDev();
        this.bindTherapeuticCardCopyDev();
        this.bindTherapeuticCard360MediaDev();
        this.bindProductAnatomyHits();
        this.bindDevSaveToFiles();
    }

    /** DEV: wire per-section Save + Save all → local save server */
    bindDevSaveToFiles() {
        const buttons = document.querySelectorAll('[data-dev-save]');
        buttons.forEach((btn) => {
            if (btn.dataset.bound === '1') return;
            btn.dataset.bound = '1';
            btn.addEventListener('click', () => {
                const section = btn.getAttribute('data-dev-save') || 'all';
                this.saveDevSettingsToFiles(section, btn).catch((err) => {
                    console.warn('[DEV Save]', err);
                    this._setDevSaveStatus(`Save failed: ${err && err.message ? err.message : err}`, true);
                });
            });
        });
        const captureBtn = document.getElementById('dev-capture-nav-thumb');
        if (captureBtn && captureBtn.dataset.bound !== '1') {
            captureBtn.dataset.bound = '1';
            captureBtn.addEventListener('click', () => {
                this.captureCurrentNavThumb().catch((err) => {
                    console.warn('[DEV Capture]', err);
                    this._setDevSaveStatus(`Capture failed: ${err && err.message ? err.message : err}`, true);
                });
            });
        }
        const captureL3 = document.getElementById('dev-capture-level3-thumbs');
        if (captureL3 && captureL3.dataset.bound !== '1') {
            captureL3.dataset.bound = '1';
            captureL3.addEventListener('click', () => {
                this.captureLevel3NavThumbs().catch((err) => {
                    console.warn('[DEV Capture L3]', err);
                    this._setDevSaveStatus(`Level 3 capture failed: ${err && err.message ? err.message : err}`, true);
                });
            });
        }
        const captureAll = document.getElementById('dev-capture-all-thumbs');
        if (captureAll && captureAll.dataset.bound !== '1') {
            captureAll.dataset.bound = '1';
            captureAll.addEventListener('click', () => {
                this.captureAllNavThumbs().catch((err) => {
                    console.warn('[DEV Capture All]', err);
                    this._setDevSaveStatus(`All-level capture failed: ${err && err.message ? err.message : err}`, true);
                });
            });
        }
        this._pingDevSaveServer().then((ok) => {
            if (ok) {
                const port = (this._devSaveBaseUrl || '').split(':').pop() || '8787';
                this._setDevSaveStatus(`Save server ready on :${port} — Save / Capture nav thumbs available.`);
            }
        }).catch(() => { /* ignore */ });
    }

    /** Snapshot the live WebGL view as a 720×405 JPEG data URL. */
    captureViewerThumbDataUrl() {
        if (!this.viewer || !this.viewer.renderer) {
            throw new Error('Viewer not ready');
        }
        this.viewer.renderer.render(this.viewer.scene, this.viewer.camera);
        const src = this.viewer.renderer.domElement;
        const outW = 720;
        const outH = 405;
        const out = document.createElement('canvas');
        out.width = outW;
        out.height = outH;
        const ctx = out.getContext('2d');
        const sw = src.width;
        const sh = src.height;
        const target = outW / outH;
        const ratio = sw / sh;
        let sx = 0;
        let sy = 0;
        let cw = sw;
        let ch = sh;
        if (ratio > target) {
            cw = sh * target;
            sx = (sw - cw) / 2;
        } else {
            ch = sw / target;
            sy = (sh - ch) / 2;
        }
        ctx.drawImage(src, sx, sy, cw, ch, 0, 0, outW, outH);
        return out.toDataURL('image/jpeg', 0.78);
    }

    _navThumbFilenameForCurrent() {
        if (this.currentSceneId === 'level3') {
            const step = typeof this.level3Step === 'number' ? this.level3Step : 1;
            if (step === 1) return 'level3_step1.jpg';
            return `level3_step${step}.jpg`;
        }
        if (this.currentSceneId === 'reception' && this.receptionLevel2Active) {
            const step = typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0;
            if (step >= 18 && step <= 25) return `level2_screen${step}.jpg`;
        }
        const id = this.currentSceneId || 'scene';
        return `${id}.jpg`;
    }

    /**
     * Snap the live viewer to COURSE_DATA orientation for the current scene/step
     * (not the drifted camera). Used before nav-thumb capture.
     */
    _snapViewerToSavedSceneOrientation() {
        if (!this.viewer) return null;
        const sceneId = this.currentSceneId;

        if (sceneId === 'level3' && typeof this._level3MediaForStep === 'function') {
            const l3 = this._level3MediaForStep(this.level3Step || 1);
            if (l3) {
                if (typeof this.viewer.setSphereRotationY === 'function') {
                    this.viewer.setSphereRotationY(l3.sphereYaw);
                }
                if (typeof this.viewer.setLookAt === 'function') {
                    this.viewer.setLookAt(l3.lookPitch, l3.lookYaw);
                }
                this.syncDevOrientationPanel();
                return l3;
            }
        }

        if (sceneId === 'welcome') {
            this._syncIntroSceneOrientation(sceneId);
            return this._readLiveOrientation();
        }

        if (sceneId === 'reception') {
            const gates = this._receptionGatesSnapshot();
            const resolved = this._resolveReceptionFlowMedia(gates);
            if (resolved) {
                this._applyReceptionFlowOrientation(
                    resolved.sphereYaw,
                    resolved.lookPitch,
                    resolved.lookYaw
                );
                return resolved;
            }
        }

        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes
            ? window.COURSE_DATA.scenes[sceneId]
            : null;
        if (scene && typeof this._sceneOrientation === 'function') {
            const o = this._sceneOrientation(scene);
            if (typeof this.viewer.setSphereRotationY === 'function') {
                this.viewer.setSphereRotationY(o.sphereYaw);
            }
            if (typeof this.viewer.setLookAt === 'function') {
                this.viewer.setLookAt(o.pitch, o.yaw);
            }
            this.syncDevOrientationPanel();
            return { lookPitch: o.pitch, lookYaw: o.yaw, sphereYaw: o.sphereYaw };
        }
        return null;
    }

    async captureCurrentNavThumb(filename) {
        const name = filename || this._navThumbFilenameForCurrent();
        this._setDevSaveStatus(`Capturing ${name}…`);
        const orient = this._snapViewerToSavedSceneOrientation();
        // Let setLookAt settle into the render loop before reading pixels
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const dataUrl = this.captureViewerThumbDataUrl();
        const res = await this._devSaveFetch('/dev/save-thumb', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: name, dataUrl })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
            throw new Error((data && data.error) || `HTTP ${res.status}`);
        }
        const look = orient
            ? ` · look ${orient.lookPitch ?? orient.pitch ?? '?'}° / ${orient.lookYaw ?? orient.yaw ?? '?'}°`
            : '';
        this._setDevSaveStatus(`Captured → ${data.wrote} (${data.bytes} bytes)${look}`);
        this.playTone(700, 'sine', 0.08);
        return { ...data, orient };
    }

    async captureNavThumbsForSteps(stepIds) {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const named = {
            welcome: 'welcome.jpg',
            welcome_portal: 'welcome.jpg',
            reception_left_arrow: 'reception_left_arrow.jpg',
            reception_ceo: 'reception_ceo.jpg',
            reception_chro_arrow: 'reception_chro_arrow.jpg',
            reception_chro: 'reception_chro.jpg',
            reception_who_play: 'reception_who_play.jpg',
            reception_guides: 'reception_guides.jpg',
            reception_guides_corridor: 'reception_guides_corridor.jpg',
            reception_lift_vmv: 'reception_lift_vmv.jpg',
            vault: 'vault.jpg',
            reception_return_back: 'reception_return_back.jpg',
            reception_entrance_right: 'reception_entrance_right.jpg',
            reception_level2: 'reception_level2.jpg',
            level2_screen18: 'level2_screen18.jpg',
            level2_screen19: 'level2_screen19.jpg',
            level2_screen21: 'level2_screen21.jpg',
            level2_screen22: 'level2_screen22.jpg',
            level2_screen23: 'level2_screen23.jpg',
            level2_screen24: 'level2_screen24.jpg',
            level2_screen25: 'level2_screen25.jpg'
        };
        const results = [];
        for (const stepId of stepIds) {
            if (typeof this.jumpToFlowStep === 'function') {
                this.jumpToFlowStep(stepId);
            }
            await wait(1300);
            // Close overlays so the live 360 is what we capture
            if (typeof this._devCloseExperiences === 'function') {
                this._devCloseExperiences();
            }
            this.hideReceptionTip();
            this._snapViewerToSavedSceneOrientation();
            await wait(200);
            const file = named[stepId] || this._navThumbFilenameForCurrent();
            results.push(await this.captureCurrentNavThumb(file));
            await wait(200);
        }
        return results;
    }

    async captureLevel1NavThumbs() {
        const steps = [
            'welcome',
            'welcome_portal',
            'reception_left_arrow',
            'reception_ceo',
            'reception_chro_arrow',
            'reception_chro',
            'reception_who_play',
            'reception_guides',
            'reception_guides_corridor',
            'reception_lift_vmv',
            'reception_return_back',
            'reception_entrance_right',
            'reception_level2'
        ];
        this._setDevSaveStatus('Capturing Level 1 thumbs from saved scene orientation…');
        const results = await this.captureNavThumbsForSteps(steps);
        await this._refreshNavThumbsInDom();
        this._setDevSaveStatus(`Level 1 nav thumbs captured (${results.length}).`);
        return results;
    }

    async captureLevel2NavThumbs() {
        const steps = [
            'level2_screen18',
            'level2_screen19',
            'level2_screen21',
            'level2_screen22',
            'level2_screen23',
            'level2_screen24',
            'level2_screen25'
        ];
        this._setDevSaveStatus('Capturing Level 2 thumbs from saved scene orientation…');
        const results = await this.captureNavThumbsForSteps(steps);
        await this._refreshNavThumbsInDom();
        this._setDevSaveStatus(`Level 2 nav thumbs captured (${results.length}).`);
        return results;
    }

    async captureLevel3NavThumbs() {
        const map = [
            { step: 1, file: 'level3_step1.jpg', also: 'level3_lobby.jpg' },
            { step: 2, file: 'level3_step2.jpg' },
            { step: 3, file: 'level3_step3.jpg' },
            { step: 4, file: 'level3_step4.jpg' }
        ];
        this._setDevSaveStatus('Capturing Level 3 thumbs from saved scene orientation…');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        for (const item of map) {
            const slideId = item.step === 1 ? 'level3_lobby' : `level3_step${item.step}`;
            if (typeof this.jumpToFlowStep === 'function') {
                this.jumpToFlowStep(slideId);
            }
            await wait(1200);
            if (typeof this._devCloseExperiences === 'function') {
                this._devCloseExperiences();
            }
            this._snapViewerToSavedSceneOrientation();
            await wait(150);
            await this.captureCurrentNavThumb(item.file);
            if (item.also) await this.captureCurrentNavThumb(item.also);
            await wait(200);
        }
        await this._refreshNavThumbsInDom();
        this._setDevSaveStatus('Level 3 nav thumbs captured from scene orientation.');
    }

    async captureAllNavThumbs() {
        this._setDevSaveStatus('Capturing nav thumbs for all levels from saved orientations…');
        const l1 = await this.captureLevel1NavThumbs();
        const l2 = await this.captureLevel2NavThumbs();
        await this.captureLevel3NavThumbs();
        const total = (l1 ? l1.length : 0) + (l2 ? l2.length : 0) + 4;
        await this._refreshNavThumbsInDom();
        this._setDevSaveStatus(`All-level nav thumbs captured (~${total} files) from saved 360 orientations.`);
        return { l1, l2 };
    }

    /**
     * After writing new nav-thumb JPEGs, drop stale Cache Storage / blob URLs
     * and point cards at freshly re-fetched blobs (CSS ?v= bumps are ignored
     * once AssetLoader has rewritten --thumb to blob:).
     */
    async _refreshNavThumbsInDom() {
        const stamp = Date.now();
        const stepFile = {
            welcome: 'welcome.jpg',
            welcome_portal: 'welcome.jpg',
            reception_left_arrow: 'reception_left_arrow.jpg',
            reception_ceo: 'reception_ceo.jpg',
            reception_chro_arrow: 'reception_chro_arrow.jpg',
            reception_chro: 'reception_chro.jpg',
            reception_who_play: 'reception_who_play.jpg',
            timeline: 'timeline.jpg',
            people: 'people.jpg',
            footprint: 'footprint.jpg',
            scale: 'scale.jpg',
            reception_guides: 'reception_guides.jpg',
            reception_guides_corridor: 'reception_guides_corridor.jpg',
            reception_lift_vmv: 'reception_lift_vmv.jpg',
            vision: 'reception_lift_vmv.jpg',
            mission: 'reception_lift_vmv.jpg',
            values: 'vault.jpg',
            vault: 'vault.jpg',
            reception_level2: 'reception_level2.jpg',
            level2_screen18: 'level2_screen18.jpg',
            level2_screen19: 'level2_screen19.jpg',
            level2_screen21: 'level2_screen21.jpg',
            level2_screen22: 'level2_screen22.jpg',
            level2_screen23: 'level2_screen23.jpg',
            level2_screen24: 'level2_screen24.jpg',
            level2_screen25: 'level2_screen25.jpg',
            level3_lobby: 'level3_step1.jpg',
            level3_step2: 'level3_step2.jpg',
            level3_step3: 'level3_step3.jpg',
            level3_step4: 'level3_step4.jpg'
        };
        document.querySelectorAll('.scene-nav-item').forEach((btn) => {
            const step = btn.getAttribute('data-flow-step') || '';
            const file = stepFile[step];
            if (!file) return;
            btn.style.setProperty('--thumb', `url("/assets/images/nav-thumbs/${file}?v=${stamp}")`);
        });
        if (this.assets && typeof this.assets.reloadMatching === 'function') {
            await this.assets.reloadMatching((url) => /nav-thumbs\//.test(String(url || '')));
        }
    }

    _setDevSaveStatus(msg, isError) {
        const el = document.getElementById('dev-save-status');
        if (!el) return;
        el.textContent = msg;
        el.style.color = isError ? '#f87171' : '';
        el.style.opacity = '0.95';
    }

    _devSavePorts() {
        return [8787, 8788];
    }

    _isTabukDevSaveHealth(data) {
        return !!(data && data.ok && data.savedSettings);
    }

    async _probeDevSavePort(port, timeoutMs = 600) {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
        try {
            const res = await fetch(`http://127.0.0.1:${port}/health`, {
                method: 'GET',
                signal: ctrl ? ctrl.signal : undefined
            });
            if (!res || !res.ok) return false;
            const data = await res.json().catch(() => null);
            return this._isTabukDevSaveHealth(data);
        } catch (_) {
            return false;
        } finally {
            if (timer) clearTimeout(timer);
        }
    }

    async _resolveDevSaveBase() {
        if (this._devSaveBaseUrl) {
            const cachedPort = Number(String(this._devSaveBaseUrl).split(':').pop());
            if (await this._probeDevSavePort(cachedPort, 400)) return this._devSaveBaseUrl;
            this._devSaveBaseUrl = null;
        }
        for (const port of this._devSavePorts()) {
            if (await this._probeDevSavePort(port)) {
                this._devSaveBaseUrl = `http://127.0.0.1:${port}`;
                return this._devSaveBaseUrl;
            }
        }
        throw new Error('Save server not running — start: python3 scripts/dev_save_server.py');
    }

    async _devSaveFetch(path, options) {
        const base = await this._resolveDevSaveBase();
        return fetch(`${base}${path}`, options);
    }

    async _pingDevSaveServer() {
        try {
            await this._resolveDevSaveBase();
            return true;
        } catch (_) {
            return false;
        }
    }

    _roundDevNum(n, places = 2) {
        const x = Number(n);
        if (!Number.isFinite(x)) return 0;
        const m = 10 ** places;
        return Math.round(x * m) / m;
    }

    /** Live 360 orientation from DEV sliders (preferred) or viewer. */
    _readLiveOrientation() {
        const sphereEl = document.getElementById('dev-sphere-yaw');
        const pitchEl = document.getElementById('dev-cam-pitch');
        const yawEl = document.getElementById('dev-cam-yaw');
        const fromSlider = (el, fallback) => {
            if (!el) return fallback;
            const n = Number(el.value);
            return Number.isFinite(n) ? n : fallback;
        };
        const sphereYaw = fromSlider(
            sphereEl,
            this.viewer && typeof this.viewer.sphereRotationY === 'number'
                ? this.viewer.sphereRotationY : 0
        );
        const pitch = fromSlider(
            pitchEl,
            this.viewer && typeof this.viewer.targetPitch === 'number'
                ? this.viewer.targetPitch : 0
        );
        let yaw = fromSlider(
            yawEl,
            this.viewer && typeof this.viewer.targetYaw === 'number'
                ? this.viewer.targetYaw : 0
        );
        yaw = ((yaw % 360) + 360) % 360;
        const zoomEl = document.getElementById('dev-cam-zoom');
        const fovFallback = this.viewer && typeof this.viewer.targetFov === 'number'
            ? this.viewer.targetFov
            : (this.viewer && typeof this.viewer.fov === 'number' ? this.viewer.fov : 95);
        const lookFov = fromSlider(zoomEl, fovFallback);
        return {
            sphereYaw: this._roundDevNum(sphereYaw, 1),
            lookPitch: this._roundDevNum(pitch, 1),
            lookYaw: this._roundDevNum(yaw, 1),
            lookFov: this._roundDevNum(lookFov, 1)
        };
    }

    /**
     * Where 360 orientation should persist for the CURRENT view:
     * - Level 3 step 1 / normal scenes → scene root initialPitch/Yaw + sphereYaw
     * - Level 3 step ≥2 → portal with arriveLevel3Step === step (lookPitch/Yaw + sphereYaw)
     * - Reception flow beats (entrance / return / guides / lift / Level 2) → their portal
     *   Never write 26/27 look into reception scene root (that owns card 04 defaults).
     */
    _orientationSaveTarget() {
        const sceneId = this.currentSceneId || 'reception';
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes
            ? window.COURSE_DATA.scenes[sceneId]
            : null;
        if (!scene) return { kind: 'scene', sceneId, scene: null, hotspot: null, step: 0 };
        const find = (id) => (scene.hotspots || []).find((h) => h.id === id) || null;

        if (sceneId === 'level3') {
            const step = typeof this.level3Step === 'number' ? this.level3Step : 1;
            if (step > 1) {
                const hotspot = (scene.hotspots || []).find((h) => h.arriveLevel3Step === step) || null;
                return { kind: 'portal', sceneId, scene, hotspot, step };
            }
            return { kind: 'scene', sceneId, scene, hotspot: null, step };
        }

        if (sceneId === 'reception') {
            if (this.receptionLevel2Active) {
                const step = typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0;
                if (step > 0) {
                    // Look is owned by the on-screen FAH portal (not kiosk, which only supplies step-18 media)
                    const level2LookByStep = {
                        18: 'level2_follow_19',
                        19: 'level2_follow_20',
                        21: 'level2_follow_22',
                        22: 'level2_follow_23',
                        23: 'level2_follow_24',
                        24: 'level2_follow_25',
                        25: 'level2_product_areas'
                    };
                    const hotspot = find(level2LookByStep[step])
                        || (scene.hotspots || []).find((h) => h.arriveLevel2Step === step && h.id !== 'level2_kiosk')
                        || null;
                    if (hotspot) return { kind: 'portal', sceneId, scene, hotspot, step };
                }
                // Screen 27 — DEV save writes 26→27 arrival look on the Main entrance portal.
                // Kiosk revealPitch/Yaw stays the Navigate / thumb front view (map CTA).
                const portal = find('follow_to_level2_reception');
                if (portal) return { kind: 'portal', sceneId, scene, hotspot: portal, step: 0 };
                const kiosk = find('level2_kiosk');
                if (kiosk) return { kind: 'reveal', sceneId, scene, hotspot: kiosk, step: 0 };
            }
            if (this.receptionEntranceRightArrived) {
                // Screen 26 Navigate / thumbs face Main entrance CTA (reveal*), not arrival look*
                const hotspot = find('follow_to_level2_reception') || find('follow_to_reception_right');
                if (hotspot) {
                    return {
                        kind: hotspot.id === 'follow_to_level2_reception' ? 'reveal' : 'portal',
                        sceneId,
                        scene,
                        hotspot,
                        step: 26
                    };
                }
            }
            if (this.receptionReturnFromVmv) {
                const hotspot = find('follow_arrow_level2');
                if (hotspot) return { kind: 'portal', sceneId, scene, hotspot, step: 25 };
            }
            if (this.receptionLiftAreaArrived && !this.receptionLevel2Active) {
                const hotspot = find('near_lift_for_vmv') || find('discover_what_guides');
                if (hotspot) return { kind: 'portal', sceneId, scene, hotspot, step: 15 };
            }
            if (this.receptionGuidesCorridorArrived && !this.receptionLiftAreaArrived) {
                const hotspot = find('discover_what_guides');
                if (hotspot) return { kind: 'portal', sceneId, scene, hotspot, step: 14 };
            }
            // Screen 13 — Discover guides arrow still on 60_D (reveal*), before corridor
            if (
                this.receptionVmvEntryUnlocked
                && !this.receptionGuidesCorridorArrived
                && !this.receptionLiftAreaArrived
                && !this.receptionEntranceRightArrived
                && !this.receptionReturnFromVmv
                && !this.receptionLevel2Active
            ) {
                const hotspot = find('discover_what_guides');
                if (hotspot) return { kind: 'reveal', sceneId, scene, hotspot, step: 13 };
            }
            // Screens 05–08 — must match _resolveReceptionFlowMedia (never scene.initial*)
            if (this.receptionChroArrived) {
                // Screen 08 Who We Are play, or screen 07 CHRO TV
                if (this.receptionRightArrived || this.receptionRightUnlocked) {
                    const hotspot = find('reception_right_video');
                    if (hotspot) return { kind: 'portal', sceneId, scene, hotspot, step: 8 };
                }
                const hotspot = find('video_chro');
                if (hotspot) return { kind: 'portal', sceneId, scene, hotspot, step: 7 };
            }
            if (this.receptionLeftArrived) {
                // Screen 06 CHRO Follow arrow (reveal on left 65_D)
                if (this.receptionChroUnlocked && !this.receptionChroArrived) {
                    const hotspot = find('video_chro_welcome');
                    if (hotspot) return { kind: 'reveal', sceneId, scene, hotspot, step: 6 };
                }
                // Screen 05 CEO TV
                const hotspot = find('video_welcome');
                if (hotspot) return { kind: 'portal', sceneId, scene, hotspot, step: 5 };
            }
        }

        return { kind: 'scene', sceneId, scene, hotspot: null, step: 0 };
    }

    /** Write live orientation into COURSE_DATA for the current scene/step. */
    _persistLiveOrientationToCourseData() {
        const orient = this._readLiveOrientation();
        const target = this._orientationSaveTarget();
        if (!target.scene) return { ...orient, target };

        if ((target.kind === 'portal' || target.kind === 'reveal') && target.hotspot) {
            if (target.kind === 'reveal') {
                // Reveal view sits on the PREVIOUS sphere — never overwrite the
                // destination portal's sphereYaw (e.g. CEO 65_D vs CHRO 0088_D).
                target.hotspot.revealPitch = orient.lookPitch;
                target.hotspot.revealYaw = orient.lookYaw;
            } else {
                target.hotspot.lookPitch = orient.lookPitch;
                target.hotspot.lookYaw = orient.lookYaw;
                target.hotspot.sphereYaw = orient.sphereYaw;
                if (typeof orient.lookFov === 'number') target.hotspot.lookFov = orient.lookFov;
            }
            const live = this.hotspots ? this.hotspots.getHotspotById(target.hotspot.id) : null;
            if (live) {
                if (target.kind === 'reveal') {
                    live.revealPitch = orient.lookPitch;
                    live.revealYaw = orient.lookYaw;
                } else {
                    live.lookPitch = orient.lookPitch;
                    live.lookYaw = orient.lookYaw;
                    live.sphereYaw = orient.sphereYaw;
                    if (typeof orient.lookFov === 'number') live.lookFov = orient.lookFov;
                }
            }
        } else {
            target.scene.initialPitch = orient.lookPitch;
            target.scene.initialYaw = orient.lookYaw;
            target.scene.sphereYaw = orient.sphereYaw;
            if (typeof orient.lookFov === 'number') target.scene.initialFov = orient.lookFov;
        }
        return { ...orient, target };
    }

    collectDevSavePayload() {
        const sceneId = this.currentSceneId || 'reception';
        const liveScene = window.COURSE_DATA && window.COURSE_DATA.scenes
            ? window.COURSE_DATA.scenes[sceneId]
            : null;

        // Persist 360 orientation into the CURRENT scene/step target before snapshot
        const orientWrite = this._persistLiveOrientationToCourseData();

        const hotspots = (liveScene && Array.isArray(liveScene.hotspots))
            ? liveScene.hotspots.map((h) => {
                const live = this.hotspots ? this.hotspots.getHotspotById(h.id) : null;
                const src = live || h;
                const out = { id: h.id, type: h.type };
                [
                    'pitch', 'yaw', 'radius', 'scale', 'worldHeight', 'worldWidth',
                    'worldRot', 'worldRotX', 'worldRotZ', 'modelScale',
                    'offsetX', 'offsetY', 'labelOffsetY', 'labelOffsetX',
                    'playOffsetY', 'promptWidth', 'promptOffsetX', 'promptOffsetY',
                    'arrowScale', 'arrowYaw', 'arrowCount', 'arrowCurve', 'arrowSpacing',
                    'rot', 'rotX', 'rotY', 'rotZ',
                    'hrSpacing', 'hrLinkSpacing',
                    'lookPitch', 'lookYaw', 'lookFov', 'sphereYaw', 'revealPitch', 'revealYaw',
                    'curveCut', 'curveSoft', 'curveRadius'
                ].forEach((key) => {
                    if (typeof src[key] === 'number') out[key] = this._roundDevNum(src[key], 3);
                });
                if (src.hrPivot === 'top' || src.hrPivot === 'center') {
                    out.hrPivot = src.hrPivot;
                }
                // Prefer live tipPlacement / viewer curve for 04 reception guide
                if (h.id === 'reception_guide_360') {
                    const tipP = this.tipPlacement || {};
                    const liveCurve = this.viewer
                        ? this.viewer.getSceneAvatarSettings('reception_guide_360')
                        : null;
                    const pickCurve = (key, fallback) => {
                        if (typeof tipP[key] === 'number') return tipP[key];
                        if (liveCurve && typeof liveCurve[key] === 'number') return liveCurve[key];
                        if (typeof out[key] === 'number') return out[key];
                        return fallback;
                    };
                    out.curveCut = this._roundDevNum(pickCurve('curveCut', 38), 1);
                    out.curveSoft = this._roundDevNum(pickCurve('curveSoft', 55), 1);
                    out.curveRadius = this._roundDevNum(pickCurve('curveRadius', 50), 1);
                }
                return out;
            })
            : [];

        const blurEl = document.getElementById('dev-who-blur');
        const dimEl = document.getElementById('dev-who-dim');
        const anatomyOrder = ['cns', 'cardiovascular', 'musculoskeletal', 'infectious', 'respiratory', 'gi'];
        const anatomyHits = {};
        anatomyOrder.forEach((id) => {
            const hotspot = document.querySelector(`.level2-anatomy-hotspot[data-anatomy="${id}"]`);
            if (!hotspot) return;
            const num = (prop, fallback) => {
                const n = parseFloat(String(hotspot.style.getPropertyValue(prop) || '').replace('%', ''));
                return Number.isFinite(n) ? this._roundDevNum(n, 1) : fallback;
            };
            anatomyHits[id] = {
                left: num('--ax', 0),
                top: num('--ay', 0),
                height: num('--ah', 9),
                pinLeft: num('--px', 50),
                pinTop: num('--py', 50)
            };
        });

        const orientationTarget = orientWrite.target || this._orientationSaveTarget();
        const sceneOrientation = {
            initialPitch: liveScene && typeof liveScene.initialPitch === 'number'
                ? liveScene.initialPitch : orientWrite.lookPitch,
            initialYaw: liveScene && typeof liveScene.initialYaw === 'number'
                ? liveScene.initialYaw : orientWrite.lookYaw,
            sphereYaw: liveScene && typeof liveScene.sphereYaw === 'number'
                ? liveScene.sphereYaw : orientWrite.sphereYaw,
            initialFov: liveScene && typeof liveScene.initialFov === 'number'
                ? liveScene.initialFov : orientWrite.lookFov
        };

        // Ensure portal / reveal look fields are present in hotspot snapshot for file patch
        if ((orientationTarget.kind === 'portal' || orientationTarget.kind === 'reveal')
            && orientationTarget.hotspot) {
            const hid = orientationTarget.hotspot.id;
            const row = hotspots.find((h) => h.id === hid);
            const patch = orientationTarget.kind === 'reveal'
                ? {
                    revealPitch: orientWrite.lookPitch,
                    revealYaw: orientWrite.lookYaw,
                    sphereYaw: orientWrite.sphereYaw
                }
                : {
                    lookPitch: orientWrite.lookPitch,
                    lookYaw: orientWrite.lookYaw,
                    sphereYaw: orientWrite.sphereYaw
                };
            if (row) Object.assign(row, patch);
            else hotspots.push({ id: hid, ...patch });
        }

        return {
            savedAt: new Date().toISOString(),
            section: 'all',
            sceneId,
            level3Step: sceneId === 'level3'
                ? (typeof this.level3Step === 'number' ? this.level3Step : 1)
                : undefined,
            level2Step: sceneId === 'reception' && this.receptionLevel2Active
                ? (typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0)
                : undefined,
            orientationTarget: {
                kind: orientationTarget.kind,
                hotspotId: orientationTarget.hotspot ? orientationTarget.hotspot.id : null,
                step: orientationTarget.step || 0
            },
            scene: {
                ...sceneOrientation,
                hotspots,
                screenOverlays: liveScene && Array.isArray(liveScene.screenOverlays)
                    ? JSON.parse(JSON.stringify(liveScene.screenOverlays))
                    : []
            },
            tipPlacement: { ...(this.tipPlacement || {}) },
            level2GuidePlacement: { ...(this.level2GuidePlacement || {}) },
            whoBackdrop: {
                blur: blurEl ? Number(blurEl.value) : 4,
                dim: dimEl ? Number(dimEl.value) : 36
            },
            productAnatomyOpacity: typeof this._productAnatomyOpacity === 'number'
                ? this._productAnatomyOpacity : 25,
            therapeuticCard: {
                bgOpacity: typeof this._therapeuticCardBgOpacity === 'number'
                    ? this._therapeuticCardBgOpacity : 25,
                blurPx: typeof this._therapeuticCardBlur === 'number'
                    ? this._therapeuticCardBlur : 3,
                glassColor: this._therapeuticCardGlassColor || '#0c284e',
                frameColor: this._therapeuticCardFrameColor || '#a39e9e'
            },
            therapeuticMediaMap: typeof this._ensureTherapeuticMediaMap === 'function'
                ? { ...this._ensureTherapeuticMediaMap() }
                : {},
            footprintPins: this.footprintPins
                ? JSON.parse(JSON.stringify(this.footprintPins))
                : null,
            anatomyHits,
            anatomyHitAnchor: this._devSavedAnatomyHitAnchor === 'tip'
                || (document.getElementById('level2-product-stage')
                    && document.getElementById('level2-product-stage').classList.contains('is-anatomy-tip-anchored'))
                ? 'tip'
                : 'inset'
        };
    }

    /** Slice full snapshot down to one DEV section for partial file writes. */
    sliceDevSavePayload(section) {
        const full = this.collectDevSavePayload();
        const key = section || 'all';
        if (key === 'all') return full;

        const pickHotspotKeys = (keys) => (full.scene.hotspots || []).map((h) => {
            const out = { id: h.id };
            if (h.type) out.type = h.type;
            keys.forEach((k) => {
                if (typeof h[k] === 'number') out[k] = h[k];
                else if (typeof h[k] === 'string' && k === 'hrPivot'
                    && (h[k] === 'top' || h[k] === 'center')) {
                    out[k] = h[k];
                }
            });
            return out;
        });

        const base = {
            savedAt: full.savedAt,
            section: key,
            sceneId: full.sceneId
        };

        switch (key) {
            case 'orientation': {
                const target = full.orientationTarget || { kind: 'scene' };
                if ((target.kind === 'portal' || target.kind === 'reveal') && target.hotspotId) {
                    const portal = (full.scene.hotspots || []).find((h) => h.id === target.hotspotId);
                    const hotspotRow = portal
                        ? (target.kind === 'reveal'
                            ? {
                                id: portal.id,
                                revealPitch: portal.revealPitch,
                                revealYaw: portal.revealYaw,
                                sphereYaw: portal.sphereYaw
                            }
                            : {
                                id: portal.id,
                                lookPitch: portal.lookPitch,
                                lookYaw: portal.lookYaw,
                                lookFov: portal.lookFov,
                                sphereYaw: portal.sphereYaw
                            })
                        : null;
                    return {
                        ...base,
                        level3Step: full.level3Step,
                        level2Step: full.level2Step,
                        orientationTarget: target,
                        scene: { hotspots: hotspotRow ? [hotspotRow] : [] }
                    };
                }
                return {
                    ...base,
                    level3Step: full.level3Step,
                    level2Step: full.level2Step,
                    orientationTarget: target,
                    scene: {
                        initialPitch: full.scene.initialPitch,
                        initialYaw: full.scene.initialYaw,
                        initialFov: full.scene.initialFov,
                        sphereYaw: full.scene.sphereYaw,
                        hotspots: []
                    }
                };
            }
            case 'hotspot':
                return {
                    ...base,
                    scene: { hotspots: pickHotspotKeys(['pitch', 'yaw']) }
                };
            case 'hr':
                return {
                    ...base,
                    scene: {
                        hotspots: pickHotspotKeys([
                            'pitch', 'yaw', 'hrPivot',
                            'rotX', 'rotY', 'rotZ', 'rot',
                            'scale', 'radius', 'hrSpacing', 'hrLinkSpacing'
                        ])
                    }
                };
            case 'arrow':
                return {
                    ...base,
                    scene: {
                        hotspots: pickHotspotKeys([
                            'promptOffsetX', 'promptOffsetY', 'arrowScale', 'arrowYaw',
                            'arrowCount', 'arrowCurve', 'arrowSpacing'
                        ])
                    }
                };
            case 'kiosk':
                return {
                    ...base,
                    scene: { hotspots: pickHotspotKeys(['promptOffsetX', 'promptOffsetY']) }
                };
            case 'play':
                return {
                    ...base,
                    scene: {
                        hotspots: pickHotspotKeys([
                            'playOffsetY', 'promptWidth', 'labelOffsetY', 'labelOffsetX'
                        ])
                    }
                };
            case 'model':
                return {
                    ...base,
                    tipPlacement: full.tipPlacement
                        ? {
                            curveCut: full.tipPlacement.curveCut,
                            curveSoft: full.tipPlacement.curveSoft,
                            curveRadius: full.tipPlacement.curveRadius
                        }
                        : undefined,
                    scene: {
                        hotspots: pickHotspotKeys([
                            'pitch', 'yaw', 'radius', 'worldHeight', 'worldWidth',
                            'worldRot', 'worldRotX', 'worldRotZ', 'modelScale',
                            'offsetX', 'offsetY',
                            'curveCut', 'curveSoft', 'curveRadius'
                        ])
                    }
                };
            case 'frame':
                return {
                    ...base,
                    scene: {
                        hotspots: pickHotspotKeys([
                            'pitch', 'yaw', 'worldRot', 'worldRotX', 'worldRotZ',
                            'lookPitch', 'lookYaw', 'sphereYaw'
                        ])
                    }
                };
            case 'nametag':
                return {
                    ...base,
                    scene: { hotspots: pickHotspotKeys(['pitch', 'yaw', 'rot']) }
                };
            case 'screen':
                return {
                    ...base,
                    scene: { screenOverlays: full.scene.screenOverlays || [] }
                };
            case 'tip':
                return {
                    ...base,
                    tipPlacement: full.tipPlacement,
                    level2GuidePlacement: full.level2GuidePlacement
                };
            case 'who':
                return { ...base, whoBackdrop: full.whoBackdrop };
            case 'product':
                return { ...base, productAnatomyOpacity: full.productAnatomyOpacity };
            case 'card':
                return { ...base, therapeuticCard: full.therapeuticCard };
            case 'card360':
                return { ...base, therapeuticMediaMap: full.therapeuticMediaMap };
            case 'anatomy':
                return {
                    ...base,
                    anatomyHits: full.anatomyHits,
                    anatomyHitAnchor: full.anatomyHitAnchor || 'tip'
                };
            case 'footprint':
                return { ...base, footprintPins: full.footprintPins };
            default:
                return full;
        }
    }

    async saveDevSettingsToFiles(section = 'all', btnEl = null) {
        const btn = btnEl || document.querySelector(`[data-dev-save="${section}"]`)
            || document.getElementById('dev-save-to-files');
        const payload = this.sliceDevSavePayload(section);
        const label = section === 'all' ? 'all settings' : section;
        this._setDevSaveStatus(`Saving ${label} (${payload.sceneId})…`);
        if (btn) btn.disabled = true;
        try {
            const res = await this._devSaveFetch('/dev/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) {
                throw new Error((data && data.error) || `HTTP ${res.status}`);
            }
            if (data.merged) window.TABUK_DEV_SAVED = data.merged;
            else window.TABUK_DEV_SAVED = payload;
            const courseNote = data.courseData && data.courseData.patched
                ? ` · courseData patched`
                : '';
            const ot = payload.orientationTarget;
            const where = (section === 'orientation' || section === 'all') && ot
                ? ((ot.kind === 'portal' || ot.kind === 'reveal') && ot.hotspotId
                    ? ` → ${ot.hotspotId} (${ot.kind}${ot.step ? ` step ${ot.step}` : ''})`
                    : ` → ${payload.sceneId} scene root`)
                : '';
            this._setDevSaveStatus(`Saved ${label}${where} → js/devSavedSettings.js${courseNote}`);
            this.playTone(640, 'sine', 0.09);
            if (btn) {
                const prev = btn.textContent;
                btn.classList.add('is-saved');
                btn.textContent = 'Saved';
                setTimeout(() => {
                    btn.textContent = prev || (section === 'all' ? 'Save all' : 'Save');
                    btn.classList.remove('is-saved');
                }, 1400);
            }
            return data;
        } catch (err) {
            const msg = (err && err.name === 'TypeError')
                ? 'Save server not running — start: python3 scripts/dev_save_server.py'
                : (err && err.message ? err.message : String(err));
            this._devSaveBaseUrl = null;
            this._setDevSaveStatus(msg, true);
            throw err;
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    /** Merge TABUK_DEV_SAVED into COURSE_DATA (+ remember UI prefs for later binds). */
    applyDevSavedSettings() {
        const saved = window.TABUK_DEV_SAVED;
        if (!saved || typeof saved !== 'object') return;
        const scenes = window.COURSE_DATA && window.COURSE_DATA.scenes;
        if (scenes && saved.sceneId && saved.scene && scenes[saved.sceneId]) {
            const target = scenes[saved.sceneId];
            ['initialPitch', 'initialYaw', 'initialFov', 'sphereYaw'].forEach((key) => {
                if (typeof saved.scene[key] === 'number') target[key] = saved.scene[key];
            });
            if (Array.isArray(saved.scene.hotspots) && Array.isArray(target.hotspots)) {
                saved.scene.hotspots.forEach((patch) => {
                    const hs = target.hotspots.find((h) => h.id === patch.id);
                    if (!hs) return;
                    Object.keys(patch).forEach((key) => {
                        if (key === 'id' || key === 'type') return;
                        if (typeof patch[key] === 'number') hs[key] = patch[key];
                        else if (key === 'hrPivot'
                            && (patch[key] === 'top' || patch[key] === 'center')) {
                            hs[key] = patch[key];
                        }
                    });
                });
            }
            if (Array.isArray(saved.scene.screenOverlays) && saved.scene.screenOverlays.length) {
                // Merge by id — never drop overlays that only exist in courseData
                const byId = new Map();
                (target.screenOverlays || []).forEach((o) => {
                    if (o && o.id) byId.set(o.id, o);
                });
                saved.scene.screenOverlays.forEach((o) => {
                    if (!o || !o.id) return;
                    const cur = byId.get(o.id);
                    const merged = cur ? { ...cur, ...o, corners: o.corners || cur.corners } : { ...o };
                    // Prefer real image art over a solidColor pin plate when both exist
                    if (merged.image && typeof merged.solidColor === 'number') {
                        delete merged.solidColor;
                    }
                    byId.set(o.id, merged);
                });
                target.screenOverlays = Array.from(byId.values());
            }
        }
        if (saved.tipPlacement) {
            this.tipPlacement = { ...(this.tipPlacement || {}), ...saved.tipPlacement };
        }
        if (saved.level2GuidePlacement && typeof saved.level2GuidePlacement === 'object') {
            this.level2GuidePlacement = {
                ...(this.level2GuidePlacement || {
                    left: 0, bottom: 0, width: 220, height: 320, scale: 100, bottomCut: 0, cutRadius: 0
                }),
                ...saved.level2GuidePlacement
            };
        }
        // Apply tip / L2 HUD placement after DEV prefs load
        if (typeof this.applyTipPlacementStyles === 'function') {
            this.applyTipPlacementStyles();
        }
        if (typeof this.applyLevel2GuidePlacementStyles === 'function') {
            this.applyLevel2GuidePlacementStyles();
        }
        if (saved.footprintPins) this.footprintPins = saved.footprintPins;
        if (saved.whoBackdrop) this._devSavedWhoBackdrop = saved.whoBackdrop;
        if (typeof saved.productAnatomyOpacity === 'number') {
            this._productAnatomyOpacity = saved.productAnatomyOpacity;
        }
        if (saved.therapeuticCard) {
            if (typeof saved.therapeuticCard.bgOpacity === 'number') {
                this._therapeuticCardBgOpacity = saved.therapeuticCard.bgOpacity;
            }
            if (typeof saved.therapeuticCard.blurPx === 'number') {
                this._therapeuticCardBlur = saved.therapeuticCard.blurPx;
            }
            if (saved.therapeuticCard.glassColor) {
                this._therapeuticCardGlassColor = saved.therapeuticCard.glassColor;
            }
            if (saved.therapeuticCard.frameColor) {
                this._therapeuticCardFrameColor = saved.therapeuticCard.frameColor;
            }
        }
        if (saved.therapeuticMediaMap) this._therapeuticMediaMap = { ...saved.therapeuticMediaMap };
        if (saved.anatomyHits) this._devSavedAnatomyHits = saved.anatomyHits;
        if (saved.anatomyHitAnchor === 'tip' || saved.anatomyHitAnchor === 'inset') {
            this._devSavedAnatomyHitAnchor = saved.anatomyHitAnchor;
        }
        console.log('%c[DEV Save] Applied js/devSavedSettings.js', 'color:#22c55e');
    }

    /** DEV: live-tune Who We Are popup backdrop blur / dim over the 360. */
    bindWhoWeAreBackdropDev() {
        const blurEl = document.getElementById('dev-who-blur');
        const dimEl = document.getElementById('dev-who-dim');
        const blurVal = document.getElementById('dev-who-blur-val');
        const dimVal = document.getElementById('dev-who-dim-val');
        const overlay = document.getElementById('timeline-cinematic-overlay');
        if (!overlay) return;

        const apply = () => {
            const blur = blurEl ? Number(blurEl.value) : 0;
            const dimPct = dimEl ? Number(dimEl.value) : 0;
            overlay.style.setProperty('--who-backdrop-blur', `${blur}px`);
            overlay.style.setProperty('--who-backdrop-dim', String(dimPct / 100));
            if (blurVal) blurVal.textContent = `${blur}px`;
            if (dimVal) dimVal.textContent = `${dimPct}%`;
        };

        if (this._devSavedWhoBackdrop) {
            if (blurEl && typeof this._devSavedWhoBackdrop.blur === 'number') {
                blurEl.value = String(this._devSavedWhoBackdrop.blur);
            }
            if (dimEl && typeof this._devSavedWhoBackdrop.dim === 'number') {
                dimEl.value = String(this._devSavedWhoBackdrop.dim);
            }
        }

        if (blurEl) blurEl.addEventListener('input', apply);
        if (dimEl) dimEl.addEventListener('input', apply);
        apply();
    }

    /** DEV: opacity / transparency for Product & Therapeutic Areas anatomy image. */
    bindProductAnatomyOpacityDev() {
        const opacityEl = document.getElementById('dev-product-opacity');
        const transparencyEl = document.getElementById('dev-product-transparency');
        const opacityVal = document.getElementById('dev-product-opacity-val');
        const transparencyVal = document.getElementById('dev-product-transparency-val');
        const resetBtn = document.getElementById('dev-product-opacity-reset');
        if (!opacityEl && !transparencyEl) return;

        /* Opacity/transparency now control the panel BG — image stays fully opaque */
        this._productAnatomyOpacity = 25;
        let syncing = false;

        const apply = (opacityPct) => {
            const pct = Math.max(0, Math.min(100, Math.round(Number(opacityPct) || 0)));
            this._productAnatomyOpacity = pct;
            const transparencyPct = 100 - pct;
            document.documentElement.style.setProperty('--level2-product-bg-opacity', String(pct / 100));

            const img = document.querySelector('.level2-product-anatomy');
            if (img) img.style.opacity = '1';

            if (opacityVal) opacityVal.textContent = `${pct}%`;
            if (transparencyVal) transparencyVal.textContent = `${transparencyPct}%`;

            syncing = true;
            if (opacityEl && Number(opacityEl.value) !== pct) opacityEl.value = String(pct);
            if (transparencyEl && Number(transparencyEl.value) !== transparencyPct) {
                transparencyEl.value = String(transparencyPct);
            }
            syncing = false;
        };

        if (opacityEl) {
            opacityEl.addEventListener('input', () => {
                if (syncing) return;
                apply(opacityEl.value);
            });
        }
        if (transparencyEl) {
            transparencyEl.addEventListener('input', () => {
                if (syncing) return;
                apply(100 - Number(transparencyEl.value));
            });
        }
        if (resetBtn) {
            resetBtn.addEventListener('click', () => apply(25));
        }
        apply(25);
    }

    /** DEV: translucent white glass behind left therapeutic Card image. */
    bindTherapeuticCardOpacityDev() {
        const opacityEl = document.getElementById('dev-card-opacity');
        const transparencyEl = document.getElementById('dev-card-transparency');
        const opacityVal = document.getElementById('dev-card-opacity-val');
        const transparencyVal = document.getElementById('dev-card-transparency-val');
        const resetBtn = document.getElementById('dev-card-opacity-reset');
        if (!opacityEl && !transparencyEl) return;

        /* Slider 0–100 maps to glass alpha 0–0.55 so 360 never fully disappears */
        const GLASS_MAX = 0.55;
        const DEFAULT_PCT = 25;
        this._therapeuticCardBgOpacity = DEFAULT_PCT;
        let syncing = false;

        const apply = (opacityPct) => {
            const pct = Math.max(0, Math.min(100, Math.round(Number(opacityPct) || 0)));
            this._therapeuticCardBgOpacity = pct;
            const transparencyPct = 100 - pct;
            const alphaNum = (pct / 100) * GLASS_MAX;
            const alpha = String(alphaNum);
            document.documentElement.style.setProperty('--level2-card-bg-opacity', alpha);
            document.querySelectorAll('.level2-therapeutic-visual-glass').forEach((el) => {
                el.style.setProperty('--level2-card-bg-opacity', alpha);
                el.style.setProperty('--glass-a', alpha);
                // 0% opacity = fully clear (no tint / no frost wash)
                if (pct <= 0) {
                    el.style.background = 'transparent';
                    el.style.webkitBackdropFilter = 'none';
                    el.style.backdropFilter = 'none';
                    el.style.boxShadow = 'none';
                } else {
                    el.style.background = '';
                    el.style.webkitBackdropFilter = '';
                    el.style.backdropFilter = '';
                    el.style.boxShadow = '';
                    const blurPx = typeof this._therapeuticCardBlur === 'number' ? this._therapeuticCardBlur : 3;
                    el.style.setProperty('--level2-card-blur', `${blurPx}px`);
                }
            });

            const img = document.getElementById('level2-therapeutic-card-img');
            if (img) img.style.opacity = '1';

            if (opacityVal) opacityVal.textContent = `${pct}%`;
            if (transparencyVal) transparencyVal.textContent = `${transparencyPct}%`;

            syncing = true;
            if (opacityEl && Number(opacityEl.value) !== pct) opacityEl.value = String(pct);
            if (transparencyEl && Number(transparencyEl.value) !== transparencyPct) {
                transparencyEl.value = String(transparencyPct);
            }
            syncing = false;
        };

        if (opacityEl) {
            opacityEl.addEventListener('input', () => {
                if (syncing) return;
                apply(opacityEl.value);
            });
        }
        if (transparencyEl) {
            transparencyEl.addEventListener('input', () => {
                if (syncing) return;
                apply(100 - Number(transparencyEl.value));
            });
        }
        if (resetBtn) {
            resetBtn.addEventListener('click', () => apply(DEFAULT_PCT));
        }
        apply(DEFAULT_PCT);
    }

    /** DEV: backdrop blur intensity for left card glass. */
    bindTherapeuticCardBlurDev() {
        const blurEl = document.getElementById('dev-card-blur');
        const blurVal = document.getElementById('dev-card-blur-val');
        if (!blurEl) return;

        const DEFAULT = 3;
        this._therapeuticCardBlur = DEFAULT;

        const apply = (px) => {
            const n = Math.max(0, Math.min(40, Math.round(Number(px) || 0)));
            this._therapeuticCardBlur = n;
            const value = `${n}px`;
            document.documentElement.style.setProperty('--level2-card-blur', value);
            document.querySelectorAll('.level2-therapeutic-visual-glass').forEach((el) => {
                el.style.setProperty('--level2-card-blur', value);
                // Re-apply frost only when glass opacity is active
                if ((this._therapeuticCardBgOpacity || 0) > 0) {
                    el.style.webkitBackdropFilter = '';
                    el.style.backdropFilter = '';
                }
            });
            if (blurVal) blurVal.textContent = value;
            if (Number(blurEl.value) !== n) blurEl.value = String(n);
        };

        blurEl.addEventListener('input', () => apply(blurEl.value));
        apply(DEFAULT);
    }

    /** DEV: blue/tint color for left card inner glass. */
    bindTherapeuticCardGlassColorDev() {
        const colorEl = document.getElementById('dev-card-glass-color');
        const resetBtn = document.getElementById('dev-card-glass-color-reset');
        if (!colorEl) return;

        const DEFAULT = '#0c284e';
        this._therapeuticCardGlassColor = DEFAULT;

        const apply = (hex) => {
            const value = (hex && /^#[0-9a-fA-F]{6}$/.test(hex)) ? hex : DEFAULT;
            this._therapeuticCardGlassColor = value;
            document.documentElement.style.setProperty('--level2-card-glass-color', value);
            document.querySelectorAll('.level2-therapeutic-visual-glass').forEach((el) => {
                el.style.setProperty('--level2-card-glass-color', value);
            });
            if (colorEl.value !== value) colorEl.value = value;
        };

        colorEl.addEventListener('input', () => apply(colorEl.value));
        colorEl.addEventListener('change', () => apply(colorEl.value));
        if (resetBtn) resetBtn.addEventListener('click', () => apply(DEFAULT));
        apply(DEFAULT);
    }

    /** DEV: solid frame color for left therapeutic card. */
    bindTherapeuticCardFrameDev() {
        const colorEl = document.getElementById('dev-card-frame-color');
        const resetBtn = document.getElementById('dev-card-frame-reset');
        if (!colorEl) return;

        const DEFAULT = '#a39e9e';
        this._therapeuticCardFrameColor = DEFAULT;

        const apply = (hex) => {
            const value = (hex && /^#[0-9a-fA-F]{6}$/.test(hex)) ? hex : DEFAULT;
            this._therapeuticCardFrameColor = value;
            document.documentElement.style.setProperty('--level2-card-frame-color', value);
            document.querySelectorAll('.level2-therapeutic-visual').forEach((el) => {
                el.style.setProperty('--level2-card-frame-color', value);
                el.style.setProperty('--frame', value);
            });
            if (colorEl.value !== value) colorEl.value = value;
        };

        colorEl.addEventListener('input', () => apply(colorEl.value));
        colorEl.addEventListener('change', () => apply(colorEl.value));
        if (resetBtn) resetBtn.addEventListener('click', () => apply(DEFAULT));
        apply(DEFAULT);
    }

    /** DEV: copy current therapeutic card + product BG slider values as JSON. */
    bindTherapeuticCardCopyDev() {
        const copyBtn = document.getElementById('dev-card-copy-json');
        if (!copyBtn) return;

        const hexToRgb = (hex) => {
            const h = String(hex || '').replace('#', '');
            if (h.length !== 6) return null;
            return {
                r: parseInt(h.slice(0, 2), 16),
                g: parseInt(h.slice(2, 4), 16),
                b: parseInt(h.slice(4, 6), 16)
            };
        };

        copyBtn.addEventListener('click', async () => {
            const opacityPct = typeof this._therapeuticCardBgOpacity === 'number' ? this._therapeuticCardBgOpacity : 25;
            const blurPx = typeof this._therapeuticCardBlur === 'number' ? this._therapeuticCardBlur : 3;
            const glassHex = this._therapeuticCardGlassColor || '#0c284e';
            const frameHex = this._therapeuticCardFrameColor || '#a39e9e';
            const productBgPct = typeof this._productAnatomyOpacity === 'number' ? this._productAnatomyOpacity : 25;
            const glassRgb = hexToRgb(glassHex);
            const frameRgb = hexToRgb(frameHex);
            const mediaMap = this._ensureTherapeuticMediaMap();
            const library = this._getCard360MediaLibrary();

            const payload = {
                productPanel: {
                    bgOpacity: productBgPct,
                    bgTransparency: 100 - productBgPct
                },
                therapeuticCard: {
                    bgOpacity: opacityPct,
                    bgTransparency: 100 - opacityPct,
                    glassAlphaMaxScaled: Math.round((opacityPct / 100) * 0.55 * 1000) / 1000,
                    blurPx,
                    glassColor: glassHex,
                    glassColorRgb: glassRgb,
                    frameColor: frameHex,
                    frameColorRgb: frameRgb
                },
                therapeuticCard360: {
                    mediaMap,
                    mediaByArea: Object.fromEntries(
                        Object.entries(mediaMap).map(([areaId, mediaId]) => {
                            const entry = library.find((m) => m.id === mediaId);
                            return [areaId, entry ? { id: entry.id, type: entry.type, url: entry.url } : mediaId];
                        })
                    )
                }
            };

            const text = JSON.stringify(payload, null, 2);
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                }
            } catch (_) { /* ignore */ }
            console.info('[Card DEV JSON]\n' + text);
            this.playTone(520, 'sine', 0.08);
            copyBtn.textContent = 'Copied JSON';
            window.setTimeout(() => {
                copyBtn.textContent = 'Copy card DEV JSON';
            }, 1200);
        });
    }

    /** Card 360 Content library (2 stills + 4 videos) for therapeutic hotspots. */
    _getCard360MediaLibrary() {
        const base = 'assets/images/Scene 2/Card 360 Content/';
        return [
            // Web-safe 8192px stills (source Osmo JPGs are ~15k and fail many GPUs)
            { id: 'img_0041', label: 'IMG · 0041_D', type: 'image', url: `${base}CAM_20261110105902_0041_D_web.jpg` },
            { id: 'img_0049', label: 'IMG · 0049_D', type: 'image', url: `${base}CAM_20261110112012_0049_D_web.jpg` },
            { id: 'vid_23', label: 'VID · 23_D', type: 'video', url: `${base}23_D.mp4` },
            { id: 'vid_32', label: 'VID · 32_D', type: 'video', url: `${base}32_D.mp4` },
            { id: 'vid_35', label: 'VID · 35_D', type: 'video', url: `${base}35_D.mp4` },
            { id: 'vid_43', label: 'VID · 43_D', type: 'video', url: `${base}43_D.mp4` }
        ];
    }

    _getDefaultTherapeuticMediaMap() {
        return {
            cardiovascular: 'img_0041',
            cns: 'img_0049',
            musculoskeletal: 'vid_23',
            infectious: 'vid_32',
            respiratory: 'vid_35',
            gi: 'vid_43'
        };
    }

    _ensureTherapeuticMediaMap() {
        if (!this._therapeuticMediaMap || typeof this._therapeuticMediaMap !== 'object') {
            this._therapeuticMediaMap = { ...this._getDefaultTherapeuticMediaMap() };
        }
        return this._therapeuticMediaMap;
    }

    _resolveTherapeuticCard360(areaId) {
        const map = this._ensureTherapeuticMediaMap();
        const mediaId = map[areaId];
        const library = this._getCard360MediaLibrary();
        return library.find((m) => m.id === mediaId) || library[0] || null;
    }

    _captureTherapeuticMediaRestore() {
        if (this._therapeuticMediaRestore || !this.viewer) return;
        const gates = this._receptionGatesSnapshot();
        const resolved = this._resolveReceptionFlowMedia(gates) || {};
        this._therapeuticMediaRestore = {
            mediaType: resolved.mediaType || 'image',
            mediaUrl: resolved.mediaUrl || null,
            sphereYaw: typeof this.viewer.sphereRotationY === 'number'
                ? this.viewer.sphereRotationY
                : (resolved.sphereYaw || 0),
            lookPitch: typeof this.viewer.targetPitch === 'number'
                ? this.viewer.targetPitch
                : (resolved.lookPitch || 0),
            lookYaw: typeof this.viewer.targetYaw === 'number'
                ? this.viewer.targetYaw
                : (resolved.lookYaw || 0)
        };
    }

    _loadSphereMedia(mediaType, mediaUrl, opts = {}) {
        if (!this.viewer || !mediaUrl) return;
        let resolved = (this.assets && typeof this.assets.getUrl === 'function')
            ? this.assets.getUrl(mediaUrl)
            : mediaUrl;
        // Encode spaces in file paths when not already a blob: URL
        if (resolved && !/^blob:|^data:/i.test(resolved) && /\s/.test(resolved)) {
            try { resolved = encodeURI(resolved); } catch (_) { /* keep raw */ }
        }
        const sphereYaw = typeof opts.sphereYaw === 'number' ? opts.sphereYaw : this.viewer.sphereRotationY;
        const targetPitch = typeof opts.targetPitch === 'number' ? opts.targetPitch : this.viewer.targetPitch;
        const targetYaw = typeof opts.targetYaw === 'number' ? opts.targetYaw : this.viewer.targetYaw;
        const mediaOpts = {
            sphereYaw,
            targetPitch,
            targetYaw,
            targetFov: this.viewer.maxFov,
            loop: opts.loop !== false,
            keepLookDuringFade: true,
            // Crossfade between Level 2 / card 360 swaps (safe dissolve with opacity restore)
            hardCut: opts.hardCut === true,
            dissolveDuration: typeof opts.dissolveDuration === 'number' ? opts.dissolveDuration : 750
        };
        // Invalidate reception flow cache so later sync can restore Level 2 still
        this._flowMediaKey = null;
        this._flowMediaSig = null;
        // Don't let a stuck transition block the therapeutic 360 swap
        this.viewer._transitioning = false;

        const onReady = (media) => {
            // Belt-and-suspenders: never leave the sphere invisible after a card swap
            if (this.viewer && typeof this.viewer._finishSphereOpaque === 'function') {
                this.viewer._finishSphereOpaque();
            }
            if (typeof opts.onReady === 'function') opts.onReady(media);
            if (mediaType === 'video' && this.viewer && this.viewer.activeVideo) {
                const v = this.viewer.activeVideo;
                v.loop = opts.loop !== false;
                v.muted = true;
                const playPromise = v.play();
                if (playPromise && typeof playPromise.catch === 'function') {
                    playPromise.catch((err) => console.warn('[Therapeutic 360] video play failed:', err));
                }
            }
        };

        console.info('[Therapeutic 360] load', mediaType, resolved);
        if (mediaType === 'video' && typeof this.viewer.loadVideo === 'function') {
            this.viewer.loadVideo(resolved, onReady, mediaOpts);
        } else if (typeof this.viewer.loadTexture === 'function') {
            this.viewer.loadTexture(resolved, onReady, mediaOpts);
        }
    }

    /** Swap 360 sphere to the media mapped for this therapeutic hotspot. */
    _applyTherapeuticCard360(areaId, { captureRestore = true } = {}) {
        const entry = this._resolveTherapeuticCard360(areaId);
        if (!entry || !this.viewer) return;
        if (captureRestore) this._captureTherapeuticMediaRestore();
        this._loadSphereMedia(entry.type, entry.url, {
            sphereYaw: this.viewer.sphereRotationY,
            targetPitch: this.viewer.targetPitch,
            targetYaw: this.viewer.targetYaw,
            loop: true
        });
    }

    /** Restore Level 2 / reception 360 after closing a therapeutic card. */
    _restoreTherapeuticCard360() {
        const saved = this._therapeuticMediaRestore;
        this._therapeuticMediaRestore = null;
        if (!saved || !saved.mediaUrl || !this.viewer) return;
        this._loadSphereMedia(saved.mediaType || 'image', saved.mediaUrl, {
            sphereYaw: typeof saved.sphereYaw === 'number' ? saved.sphereYaw : this.viewer.sphereRotationY,
            targetPitch: typeof this.viewer.targetPitch === 'number' ? this.viewer.targetPitch : saved.lookPitch,
            targetYaw: typeof this.viewer.targetYaw === 'number' ? this.viewer.targetYaw : saved.lookYaw
        });
    }

    /** DEV: assign any Card 360 Content still/video to a therapeutic hotspot. */
    bindTherapeuticCard360MediaDev() {
        const areaEl = document.getElementById('dev-card-360-area');
        const mediaEl = document.getElementById('dev-card-360-media');
        const applyBtn = document.getElementById('dev-card-360-apply');
        const previewBtn = document.getElementById('dev-card-360-preview');
        const resetBtn = document.getElementById('dev-card-360-reset');
        if (!areaEl || !mediaEl) return;

        const syncMediaSelectFromArea = () => {
            const map = this._ensureTherapeuticMediaMap();
            const mediaId = map[areaEl.value];
            if (mediaId && [...mediaEl.options].some((o) => o.value === mediaId)) {
                mediaEl.value = mediaId;
            }
        };

        areaEl.addEventListener('change', syncMediaSelectFromArea);
        syncMediaSelectFromArea();

        if (applyBtn) {
            applyBtn.addEventListener('click', () => {
                const map = this._ensureTherapeuticMediaMap();
                map[areaEl.value] = mediaEl.value;
                this.playTone(520, 'sine', 0.08);
                if (this._activeTherapeuticArea === areaEl.value) {
                    this._applyTherapeuticCard360(areaEl.value, { captureRestore: false });
                }
                applyBtn.textContent = 'Applied';
                window.setTimeout(() => {
                    applyBtn.textContent = 'Apply media to hotspot';
                }, 900);
            });
        }

        if (previewBtn) {
            previewBtn.addEventListener('click', () => {
                const library = this._getCard360MediaLibrary();
                const entry = library.find((m) => m.id === mediaEl.value);
                if (!entry) return;
                if (this._activeTherapeuticArea) {
                    this._captureTherapeuticMediaRestore();
                }
                this._loadSphereMedia(entry.type, entry.url, {
                    sphereYaw: this.viewer ? this.viewer.sphereRotationY : 0,
                    targetPitch: this.viewer ? this.viewer.targetPitch : 0,
                    targetYaw: this.viewer ? this.viewer.targetYaw : 0,
                    loop: true
                });
                this.playTone(440, 'sine', 0.07);
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this._therapeuticMediaMap = { ...this._getDefaultTherapeuticMediaMap() };
                syncMediaSelectFromArea();
                if (this._activeTherapeuticArea) {
                    this._applyTherapeuticCard360(this._activeTherapeuticArea, { captureRestore: false });
                }
                this.playTone(380, 'sine', 0.07);
            });
        }
    }

    /** Interactive anatomy pills + connector pins on Product TV popup. */
    bindProductAnatomyHits() {
        const stage = document.getElementById('level2-product-stage');
        if (!stage || stage.dataset.hitsBound === '1') return;
        stage.dataset.hitsBound = '1';

        this._anatomyAreaLabels = {
            cns: 'Central Nervous System',
            cardiovascular: 'Cardiovascular',
            musculoskeletal: 'Musculoskeletal',
            infectious: 'Infectious Diseases',
            respiratory: 'Respiratory',
            gi: 'GI & Diabetes'
        };

        stage.addEventListener('click', (e) => {
            const hit = e.target && e.target.closest ? e.target.closest('.level2-anatomy-hit') : null;
            if (!hit || !stage.contains(hit)) return;
            const hotspot = hit.closest('.level2-anatomy-hotspot');
            const areaId = hotspot && hotspot.getAttribute('data-anatomy');
            if (!areaId) return;
            e.preventDefault();
            e.stopPropagation();
            this.selectProductAnatomyArea(areaId);
        });

        this._layoutAnatomyConnectors = () => {
            this.syncProductAnatomyStageScale();
            this.layoutAnatomyConnectors();
        };
        window.addEventListener('resize', this._layoutAnatomyConnectors);
        if (typeof ResizeObserver !== 'undefined') {
            if (this._anatomyStageResizeObs) {
                try { this._anatomyStageResizeObs.disconnect(); } catch (_) { /* ignore */ }
            }
            this._anatomyStageResizeObs = new ResizeObserver(() => this._layoutAnatomyConnectors());
            const slot = document.getElementById('level2-product-stage-slot');
            const body = stage.closest('.level2-product-popup-body');
            if (body) this._anatomyStageResizeObs.observe(body);
            else if (slot) this._anatomyStageResizeObs.observe(slot);
            else this._anatomyStageResizeObs.observe(stage);
        }
        const img = stage.querySelector('.level2-product-anatomy');
        if (img) {
            if (img.complete) this._layoutAnatomyConnectors();
            else img.addEventListener('load', () => this._layoutAnatomyConnectors(), { once: true });
        } else {
            this._layoutAnatomyConnectors();
        }

        this.bindProductAnatomyHitsDev();
    }

    /**
     * Keep human figure + pins in one locked coordinate space.
     * Scale the whole stage uniformly to fit the popup width — never resize
     * the image independently (that would drift pin landmarks).
     */
    syncProductAnatomyStageScale() {
        const stage = document.getElementById('level2-product-stage');
        const slot = document.getElementById('level2-product-stage-slot');
        if (!stage || !slot) return;
        const body = stage.closest('.level2-product-popup-body');
        if (!body) return;

        // Measure natural (unscaled) stage size
        stage.style.transform = 'none';
        slot.style.width = '';
        slot.style.height = '';

        const naturalW = stage.offsetWidth;
        const naturalH = stage.offsetHeight;
        if (!naturalW || !naturalH) return;

        const availW = Math.max(0, body.clientWidth - 4);
        const availH = Math.max(0, body.clientHeight - 4);
        let scale = 1;
        if (availW > 0) scale = Math.min(scale, availW / naturalW);
        if (availH > 0) scale = Math.min(scale, availH / naturalH);
        if (!Number.isFinite(scale) || scale <= 0) scale = 1;
        scale = Math.min(1, scale);

        if (scale >= 0.999) {
            stage.style.transform = 'none';
            slot.style.width = `${naturalW}px`;
            slot.style.height = `${naturalH}px`;
            return;
        }

        stage.style.transform = `scale(${scale})`;
        stage.style.transformOrigin = 'top left';
        slot.style.width = `${naturalW * scale}px`;
        slot.style.height = `${naturalH * scale}px`;
    }

    /**
     * Convert outer-edge insets (--ax) into tip-X anchors (% from stage left)
     * so pill tips stay fixed when browser width / font size changes.
     */
    _migrateAnatomyButtonTipsToAnchor() {
        const stage = document.getElementById('level2-product-stage');
        if (!stage || stage.classList.contains('is-anatomy-tip-anchored')) return false;
        const stageRect = stage.getBoundingClientRect();
        if (!stageRect.width || !stageRect.height) return false;

        stage.querySelectorAll('.level2-anatomy-hotspot').forEach((hotspot) => {
            const side = hotspot.getAttribute('data-side') || 'left';
            const btn = hotspot.querySelector('.level2-anatomy-hit');
            if (!btn) return;
            const btnRect = btn.getBoundingClientRect();
            const tipX = side === 'right' ? btnRect.left : btnRect.right;
            const tipPct = ((tipX - stageRect.left) / stageRect.width) * 100;
            if (!Number.isFinite(tipPct)) return;
            hotspot.style.setProperty('--ax', `${Math.round(tipPct * 10) / 10}%`);
        });

        stage.classList.add('is-anatomy-tip-anchored');
        this._devSavedAnatomyHitAnchor = 'tip';
        this.layoutAnatomyConnectors();
        return true;
    }

    _ensureAnatomyTipAnchor() {
        const stage = document.getElementById('level2-product-stage');
        if (!stage) return;
        if (this._devSavedAnatomyHitAnchor === 'tip'
            || stage.classList.contains('is-anatomy-tip-anchored')) {
            stage.classList.add('is-anatomy-tip-anchored');
            this.syncProductAnatomyStageScale();
            this.layoutAnatomyConnectors();
            return;
        }
        // Measure tips in unscaled space, then lock scale + connectors
        this.syncProductAnatomyStageScale();
        // Temporarily unscale for accurate tip conversion from legacy insets
        const prev = stage.style.transform;
        stage.style.transform = 'none';
        requestAnimationFrame(() => {
            this._migrateAnatomyButtonTipsToAnchor();
            stage.style.transform = prev || 'none';
            this.syncProductAnatomyStageScale();
            this.layoutAnatomyConnectors();
            if (typeof this._syncDevAnatomyHitSliders === 'function') {
                this._syncDevAnatomyHitSliders();
            }
        });
    }

    layoutAnatomyConnectors() {
        const stage = document.getElementById('level2-product-stage');
        if (!stage) return;
        const stageRect = stage.getBoundingClientRect();
        if (!stageRect.width || !stageRect.height) return;

        const num = (el, prop, fallback) => {
            if (!el) return fallback;
            const n = parseFloat(String(el.style.getPropertyValue(prop) || '').replace('%', ''));
            return Number.isFinite(n) ? n : fallback;
        };

        const tipAnchored = stage.classList.contains('is-anatomy-tip-anchored');

        stage.querySelectorAll('.level2-anatomy-hotspot').forEach((hotspot) => {
            const id = hotspot.getAttribute('data-anatomy');
            const side = hotspot.getAttribute('data-side') || 'left';
            const line = stage.querySelector(`.level2-anatomy-line[data-anatomy="${id}"]`);
            const btn = hotspot.querySelector('.level2-anatomy-hit');
            if (!line || !btn) return;

            const btnRect = btn.getBoundingClientRect();
            const pinLeft = num(hotspot, '--px', 50);
            const pinTop = num(hotspot, '--py', 50);

            // Tip = inner edge facing the body (stable when tip-anchored)
            let x1;
            if (tipAnchored) {
                x1 = num(hotspot, '--ax', side === 'right' ? 60 : 40);
            } else {
                x1 = side === 'right'
                    ? ((btnRect.left - stageRect.left) / stageRect.width) * 100
                    : ((btnRect.right - stageRect.left) / stageRect.width) * 100;
            }
            const y1 = ((btnRect.top + btnRect.height / 2 - stageRect.top) / stageRect.height) * 100;

            line.setAttribute('x1', String(x1));
            line.setAttribute('y1', String(y1));
            line.setAttribute('x2', String(pinLeft));
            line.setAttribute('y2', String(pinTop));
        });
    }

    selectProductAnatomyArea(areaId) {
        if (!areaId) return;
        const stage = document.getElementById('level2-product-stage');
        if (stage) {
            stage.classList.add('has-anatomy-selection');
            stage.querySelectorAll('.level2-anatomy-hotspot').forEach((el) => {
                el.classList.toggle('is-active', el.getAttribute('data-anatomy') === areaId);
            });
            stage.querySelectorAll('.level2-anatomy-line').forEach((line) => {
                line.classList.toggle('is-active', line.getAttribute('data-anatomy') === areaId);
            });
        }
        this._selectedAnatomyArea = areaId;
        this.playTone(620, 'sine', 0.1);
        if (this.devPanelOpen) {
            const sel = document.getElementById('dev-anatomy-hit');
            if (sel) sel.value = areaId;
            if (typeof this._syncDevAnatomyHitSliders === 'function') this._syncDevAnatomyHitSliders();
        }
        this.showLevel2TherapeuticPanel(areaId);
    }

    _getTherapeuticAreaData() {
        const base = 'assets/images/Scene 2/Human/';
        return {
            cardiovascular: {
                order: 1,
                title: 'Cardiovascular',
                subtitle: 'Heart health, blood pressure & cholesterol',
                body: 'A rich generic portfolio for blockbuster products in hypertension, hypercholesterolaemia, atherosclerosis and angina.',
                tags: 'Hypertension · Cholesterol · Atherosclerosis · Angina',
                card: `${base}Card 1.png`
            },
            cns: {
                order: 2,
                title: 'Central Nervous System',
                subtitle: 'Epilepsy, psychosis & depression',
                body: 'A broad portfolio of leading products across neurology and psychiatry, supporting patients with chronic CNS conditions.',
                tags: 'Epilepsy · Psychosis · Depression · Neurology',
                card: `${base}Card 2.png`
            },
            musculoskeletal: {
                order: 3,
                title: 'Musculoskeletal',
                subtitle: 'Muscle relaxants, NSAIDs & osteoporosis',
                body: 'An effective portfolio of generic and under-license muscle relaxants, NSAIDs and anti-osteoporosis treatments.',
                tags: 'Muscle relaxants · NSAIDs · Anti-osteoporosis',
                card: `${base}Card 3.png`
            },
            infectious: {
                order: 4,
                title: 'Infectious Diseases',
                subtitle: 'Mild, moderate & severe infections',
                body: 'A diverse generic and under-license portfolio to treat mild, moderate and severe infections across patient groups.',
                tags: 'Antibiotics · Antivirals · Antifungals',
                card: `${base}Card 4.png`
            },
            respiratory: {
                order: 5,
                title: 'Respiratory',
                subtitle: 'Asthma & allergy',
                body: 'High-quality treatments in asthma and allergy, supporting respiratory health across the region.',
                tags: 'Asthma · Allergy · Inhalation',
                card: `${base}Card 5.png`
            },
            gi: {
                order: 6,
                title: 'GI & Diabetes',
                subtitle: 'Gastrointestinal disorders & diabetes',
                body: 'A strong generic portfolio across gastrointestinal disorders and diabetes — two of the region\'s fastest-growing therapy needs.',
                tags: 'GI disorders · Diabetes · Metabolic',
                card: `${base}Card 6.png`
            }
        };
    }

    /**
     * Popup media (CHRO/CEO, VMV iceberg, office/plant/lab, maps, logos):
     * no native image-drag, and pointerdown on the image never reaches the 360 look-drag.
     */
    _bindPopupMediaPointerLock() {
        const rootSelectors = [
            '#level2-therapeutic-overlay',
            '#level2-product-overlay',
            '#level2-who-overlay',
            '#timeline-cinematic-overlay',
            '#level3-leadership-overlay',
            '#level3-onboarding-overlay',
            '#level3-growing-overlay',
            '#level3-peopletech-overlay',
            '#level3-next-steps-overlay',
            '#values-experience',
            '#modal-overlay',
            '#welcome-modal-overlay',
            '#assessment-modal-overlay',
            '#completion-modal-overlay'
        ];

        const lockMedia = (el) => {
            if (!el || el.dataset.dragLocked === '1') return;
            el.dataset.dragLocked = '1';
            el.setAttribute('draggable', 'false');
            el.addEventListener('dragstart', (e) => e.preventDefault());
        };

        const lockRootImages = (root) => {
            if (!root) return;
            root.querySelectorAll('img, video').forEach(lockMedia);
        };

        const blockDrag = (e) => {
            const media = e.target && e.target.closest ? e.target.closest('img, video') : null;
            if (!media) return;
            if (!media.closest(rootSelectors.join(','))) return;
            e.preventDefault();
        };

        const absorbLook = (e) => {
            const media = e.target && e.target.closest
                ? e.target.closest(
                    [
                        '.level2-therapeutic-visual',
                        '.level2-therapeutic-card-img',
                        '.level2-product-anatomy',
                        '.level2-who-map',
                        '.footprint-map-wrap img',
                        '.timeline-cinematic-popup img',
                        '.vmv-iceberg img',
                        '.vmv-support-slot img',
                        '.vmv-poster-frame img',
                        '.people-purpose-photo',
                        '.deck-video-visual',
                        '.deck-bubble-img',
                        '.iceberg-board-img',
                        '.values-experience img',
                        '.modal-overlay img'
                    ].join(', ')
                )
                : null;
            if (!media) return;
            // Interactive controls still work; scenario drag cards keep their own handlers
            if (
                e.target.closest
                && e.target.closest(
                    '.level2-anatomy-hit, button, a, input, select, textarea, .footprint-handle, .footprint-edge, [data-drag-card]'
                )
            ) {
                return;
            }
            e.preventDefault();
            e.stopPropagation();
        };

        // Document capture so dynamically injected popup images (VMV / CHRO) stay locked
        if (!document.documentElement.dataset.popupMediaLockBound) {
            document.documentElement.dataset.popupMediaLockBound = '1';
            document.addEventListener('dragstart', blockDrag, true);
            document.addEventListener('pointerdown', absorbLook, true);
        }

        rootSelectors.forEach((sel) => {
            const root = document.querySelector(sel);
            if (!root) return;
            lockRootImages(root);
            if (root.dataset.mediaLockBound === '1') return;
            root.dataset.mediaLockBound = '1';
            // Re-lock images when popups inject new media (VMV stages, video modals)
            if (typeof MutationObserver === 'function') {
                const mo = new MutationObserver(() => lockRootImages(root));
                mo.observe(root, { childList: true, subtree: true });
            }
        });
    }

    /** 360 HUD: left image card + right therapeutic detail for a hotspot area. */
    showLevel2TherapeuticPanel(areaId) {
        const dataMap = this._getTherapeuticAreaData();
        const data = dataMap[areaId];
        if (!data) return;

        const overlay = document.getElementById('level2-therapeutic-overlay');
        if (!overlay) return;

        this.closeLevel2ProductAreasPopup({ restoreScene: false });

        const img = document.getElementById('level2-therapeutic-card-img');
        const titleEl = document.getElementById('level2-therapeutic-title');
        const subtitleEl = document.getElementById('level2-therapeutic-subtitle');
        const bodyEl = document.getElementById('level2-therapeutic-body');
        const tagsEl = document.getElementById('level2-therapeutic-tags');

        if (img) {
            img.src = data.card;
            img.alt = data.title;
        }
        if (titleEl) titleEl.textContent = data.title;
        if (subtitleEl) subtitleEl.textContent = data.subtitle;
        if (bodyEl) bodyEl.textContent = data.body;
        if (tagsEl) tagsEl.textContent = data.tags;

        this._activeTherapeuticArea = areaId;
        document.body.classList.add('is-level2-anatomy-open');
        // Drop Product Areas + Follow FAH from the swapped card 360
        const sceneForHide = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        if (sceneForHide && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(sceneForHide));
        }
        const cardBgPct = typeof this._therapeuticCardBgOpacity === 'number' ? this._therapeuticCardBgOpacity : 25;
        const glassAlpha = String((cardBgPct / 100) * 0.55);
        document.documentElement.style.setProperty('--level2-card-bg-opacity', glassAlpha);
        const glassColor = this._therapeuticCardGlassColor || '#0c284e';
        document.documentElement.style.setProperty('--level2-card-glass-color', glassColor);
        const blurPx = typeof this._therapeuticCardBlur === 'number' ? this._therapeuticCardBlur : 3;
        document.documentElement.style.setProperty('--level2-card-blur', `${blurPx}px`);
        document.querySelectorAll('.level2-therapeutic-visual-glass').forEach((el) => {
            el.style.setProperty('--level2-card-bg-opacity', glassAlpha);
            el.style.setProperty('--glass-a', glassAlpha);
            el.style.setProperty('--level2-card-glass-color', glassColor);
            el.style.setProperty('--level2-card-blur', `${blurPx}px`);
            if (cardBgPct <= 0) {
                el.style.background = 'transparent';
                el.style.webkitBackdropFilter = 'none';
                el.style.backdropFilter = 'none';
                el.style.boxShadow = 'none';
            } else {
                el.style.background = '';
                el.style.webkitBackdropFilter = '';
                el.style.backdropFilter = '';
                el.style.boxShadow = '';
            }
        });
        const frameColor = this._therapeuticCardFrameColor || '#a39e9e';
        document.documentElement.style.setProperty('--level2-card-frame-color', frameColor);
        if (img) img.style.opacity = '1';
        // Swap 360 background to this hotspot's Card 360 Content still/video
        this._applyTherapeuticCard360(areaId, { captureRestore: true });
        // Keep DEV media picker in sync with the open card
        const areaEl = document.getElementById('dev-card-360-area');
        const mediaEl = document.getElementById('dev-card-360-media');
        if (areaEl) {
            areaEl.value = areaId;
            const map = this._ensureTherapeuticMediaMap();
            if (mediaEl && map[areaId]) mediaEl.value = map[areaId];
        }
        document.body.classList.add('is-who-we-are-open');
        overlay.hidden = false;
        requestAnimationFrame(() => overlay.classList.add('is-open'));
    }

    closeLevel2TherapeuticPanel(options = {}) {
        const returnToAnatomy = options.returnToAnatomy !== false;
        const overlay = document.getElementById('level2-therapeutic-overlay');
        if (overlay) {
            overlay.classList.remove('is-open');
            overlay.hidden = true;
        }
        this._activeTherapeuticArea = null;
        this._restoreTherapeuticCard360();

        if (returnToAnatomy) {
            this.showLevel2ProductAreasPopup();
            return;
        }

        document.body.classList.remove('is-who-we-are-open');
        document.body.classList.remove('is-level2-anatomy-open');
        const hotspotsLayer = document.getElementById('hotspots-layer');
        const hud = document.getElementById('hud-layer');
        if (hotspotsLayer) hotspotsLayer.style.visibility = '';
        if (hud) hud.style.visibility = '';
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
            }
        }
    }

    bindProductAnatomyHitsDev() {
        const select = document.getElementById('dev-anatomy-hit');
        const leftEl = document.getElementById('dev-anatomy-left');
        const topEl = document.getElementById('dev-anatomy-top');
        const hEl = document.getElementById('dev-anatomy-h');
        const pinLeftEl = document.getElementById('dev-anatomy-pin-left');
        const pinTopEl = document.getElementById('dev-anatomy-pin-top');
        const leftVal = document.getElementById('dev-anatomy-left-val');
        const topVal = document.getElementById('dev-anatomy-top-val');
        const hVal = document.getElementById('dev-anatomy-h-val');
        const pinLeftVal = document.getElementById('dev-anatomy-pin-left-val');
        const pinTopVal = document.getElementById('dev-anatomy-pin-top-val');
        const copyBtn = document.getElementById('dev-anatomy-copy');
        if (!select) return;

        const readHit = (id) => {
            const hotspot = document.querySelector(`.level2-anatomy-hotspot[data-anatomy="${id}"]`);
            if (!hotspot) return null;
            const num = (prop, fallback) => {
                const n = parseFloat(String(hotspot.style.getPropertyValue(prop) || '').replace('%', ''));
                return Number.isFinite(n) ? n : fallback;
            };
            return {
                left: num('--ax', 0),
                top: num('--ay', 0),
                h: num('--ah', 9),
                pinLeft: num('--px', 50),
                pinTop: num('--py', 50)
            };
        };

        const applyHit = (id, box) => {
            const hotspot = document.querySelector(`.level2-anatomy-hotspot[data-anatomy="${id}"]`);
            if (!hotspot || !box) return;
            hotspot.style.setProperty('--ax', `${box.left}%`);
            hotspot.style.setProperty('--ay', `${box.top}%`);
            hotspot.style.setProperty('--ah', `${box.h}%`);
            hotspot.style.setProperty('--px', `${box.pinLeft}%`);
            hotspot.style.setProperty('--py', `${box.pinTop}%`);
            this.layoutAnatomyConnectors();
        };

        const fmtPct = (n) => {
            const v = Math.round(Number(n) * 10) / 10;
            return Number.isInteger(v) ? String(v) : v.toFixed(1);
        };

        this._syncDevAnatomyHitSliders = () => {
            const id = select.value;
            const box = readHit(id);
            if (!box) return;
            if (leftEl) leftEl.value = String(box.left);
            if (topEl) topEl.value = String(box.top);
            if (hEl) hEl.value = String(box.h);
            if (pinLeftEl) pinLeftEl.value = String(box.pinLeft);
            if (pinTopEl) pinTopEl.value = String(box.pinTop);
            if (leftVal) leftVal.textContent = `${fmtPct(box.left)}%`;
            if (topVal) topVal.textContent = `${fmtPct(box.top)}%`;
            if (hVal) hVal.textContent = `${fmtPct(box.h)}%`;
            if (pinLeftVal) pinLeftVal.textContent = `${fmtPct(box.pinLeft)}%`;
            if (pinTopVal) pinTopVal.textContent = `${fmtPct(box.pinTop)}%`;
        };

        const onSlider = () => {
            const id = select.value;
            const box = {
                left: leftEl ? Number(leftEl.value) : 0,
                top: topEl ? Number(topEl.value) : 0,
                h: hEl ? Number(hEl.value) : 9,
                pinLeft: pinLeftEl ? Number(pinLeftEl.value) : 50,
                pinTop: pinTopEl ? Number(pinTopEl.value) : 50
            };
            applyHit(id, box);
            this._syncDevAnatomyHitSliders();
        };

        select.addEventListener('change', () => this._syncDevAnatomyHitSliders());
        [leftEl, topEl, hEl, pinLeftEl, pinTopEl].forEach((el) => {
            if (el) el.addEventListener('input', onSlider);
        });
        if (copyBtn) {
            copyBtn.addEventListener('click', async () => {
                const payload = {};
                const order = ['cns', 'cardiovascular', 'musculoskeletal', 'infectious', 'respiratory', 'gi'];
                order.forEach((id) => {
                    const box = readHit(id);
                    if (!box) return;
                    payload[id] = {
                        left: Math.round(box.left * 10) / 10,
                        top: Math.round(box.top * 10) / 10,
                        height: Math.round(box.h * 10) / 10,
                        pinLeft: Math.round(box.pinLeft * 10) / 10,
                        pinTop: Math.round(box.pinTop * 10) / 10
                    };
                });
                const text = JSON.stringify(payload, null, 2);
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(text);
                    }
                } catch (_) { /* ignore */ }
                console.info('[Anatomy hits JSON]\n' + text);
                this.playTone(520, 'sine', 0.08);
                copyBtn.textContent = 'Copied JSON';
                window.setTimeout(() => {
                    copyBtn.textContent = 'Copy all hit JSON';
                }, 1200);
            });
        }
        if (this._devSavedAnatomyHits) {
            Object.keys(this._devSavedAnatomyHits).forEach((id) => {
                const box = this._devSavedAnatomyHits[id];
                if (!box) return;
                applyHit(id, {
                    left: box.left,
                    top: box.top,
                    h: box.height != null ? box.height : box.h,
                    pinLeft: box.pinLeft,
                    pinTop: box.pinTop
                });
            });
        }
        // Tip-anchor pills so width resize does not move the connector tip
        this._ensureAnatomyTipAnchor();
        this._syncDevAnatomyHitSliders();
        this.layoutAnatomyConnectors();
    }

    /**
     * Smooth Navigate card rail:
     * - Touch / trackpad: native overflow scroll
     * - Mouse drag: rAF-batched 1:1 scroll with light inertia (no snap yank)
     */
    _bindFlowNavDragScroll() {
        const rail = document.getElementById('flow-nav-list');
        if (!rail || rail.dataset.dragBound === '1') return;
        rail.dataset.dragBound = '1';

        let pointerId = null;
        let dragging = false;
        let armed = false;
        let originX = 0;
        let lastX = 0;
        let lastT = 0;
        let vel = 0; // px/ms
        let pendingDX = 0;
        let raf = 0;
        let inertiaRaf = 0;

        const maxScroll = () => Math.max(0, rail.scrollWidth - rail.clientWidth);

        const stopInertia = () => {
            if (inertiaRaf) {
                cancelAnimationFrame(inertiaRaf);
                inertiaRaf = 0;
            }
        };

        const flush = () => {
            raf = 0;
            if (!pendingDX) return;
            const dx = pendingDX;
            pendingDX = 0;
            rail.scrollLeft = Math.max(0, Math.min(maxScroll(), rail.scrollLeft - dx));
        };

        const queueMove = (dx) => {
            pendingDX += dx;
            if (!raf) raf = requestAnimationFrame(flush);
        };

        const startInertia = () => {
            stopInertia();
            let v = vel * 16.67;
            if (Math.abs(v) < 1.2) return;
            const step = () => {
                v *= 0.92;
                if (Math.abs(v) < 0.5) {
                    inertiaRaf = 0;
                    return;
                }
                const next = rail.scrollLeft - v;
                const clamped = Math.max(0, Math.min(maxScroll(), next));
                rail.scrollLeft = clamped;
                if (clamped !== next) {
                    inertiaRaf = 0;
                    return;
                }
                inertiaRaf = requestAnimationFrame(step);
            };
            inertiaRaf = requestAnimationFrame(step);
        };

        const onMove = (e) => {
            if (!armed || e.pointerId !== pointerId) return;
            const x = e.clientX;
            const now = performance.now();
            if (!dragging) {
                if (Math.abs(x - originX) < 6) return;
                dragging = true;
                this._flowNavDidDrag = true;
                rail.classList.add('is-dragging');
                try { rail.setPointerCapture(pointerId); } catch (_) { /* ignore */ }
                queueMove(x - originX);
                lastX = x;
                lastT = now;
                return;
            }
            if (e.cancelable) e.preventDefault();
            const dx = x - lastX;
            const dt = Math.max(8, now - lastT);
            vel = vel * 0.55 + (dx / dt) * 0.45;
            lastX = x;
            lastT = now;
            queueMove(dx);
        };

        const onEnd = (e) => {
            if (!armed || (e && e.pointerId != null && e.pointerId !== pointerId)) return;
            armed = false;
            if (raf) {
                cancelAnimationFrame(raf);
                flush();
            }
            rail.classList.remove('is-dragging');
            try {
                if (pointerId != null) rail.releasePointerCapture(pointerId);
            } catch (_) { /* ignore */ }
            rail.removeEventListener('pointermove', onMove);
            rail.removeEventListener('pointerup', onEnd);
            rail.removeEventListener('pointercancel', onEnd);
            if (dragging) {
                startInertia();
                window.setTimeout(() => { this._flowNavDidDrag = false; }, 180);
            } else {
                this._flowNavDidDrag = false;
            }
            dragging = false;
            pointerId = null;
            pendingDX = 0;
        };

        rail.addEventListener('pointerdown', (e) => {
            // Mouse drag only — touch/pen use native overflow (smoother)
            if (e.pointerType && e.pointerType !== 'mouse') return;
            if (e.button != null && e.button !== 0) return;
            stopInertia();
            armed = true;
            dragging = false;
            vel = 0;
            pendingDX = 0;
            this._flowNavDidDrag = false;
            pointerId = e.pointerId;
            originX = e.clientX;
            lastX = e.clientX;
            lastT = performance.now();
            rail.addEventListener('pointermove', onMove, { passive: false });
            rail.addEventListener('pointerup', onEnd);
            rail.addEventListener('pointercancel', onEnd);
        });

        // Trackpad / mouse-wheel horizontal
        rail.addEventListener('wheel', (e) => {
            const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
            if (!dx) return;
            if (maxScroll() <= 0) return;
            e.preventDefault();
            stopInertia();
            rail.scrollLeft = Math.max(0, Math.min(maxScroll(), rail.scrollLeft + dx));
        }, { passive: false });
    }

    bindDevSlideNav() {
        const prev = document.getElementById('dev-slide-prev');
        const next = document.getElementById('dev-slide-next');
        const prevFab = document.getElementById('dev-slide-prev-fab');
        const nextFab = document.getElementById('dev-slide-next-fab');
        const select = document.getElementById('dev-slide-select');
        if (prev) prev.addEventListener('click', () => this.devSlidePrev());
        if (next) next.addEventListener('click', () => this.devSlideNext());
        if (prevFab) prevFab.addEventListener('click', () => this.devSlidePrev());
        if (nextFab) nextFab.addEventListener('click', () => this.devSlideNext());
        if (select) {
            select.innerHTML = this._devSlides
                .map((s, i) => `<option value="${i}">${i + 1}. ${s.label.replace(/^\d+\s*/, '')}</option>`)
                .join('');
            select.addEventListener('change', () => {
                const idx = parseInt(select.value, 10);
                if (!Number.isNaN(idx)) this.devGotoSlide(idx);
            });
        }
        this._updateDevSlideLabel();
    }

    _updateDevSlideLabel() {
        const total = this._devSlides.length;
        const slide = this._devSlides[this._devSlideIndex];
        const text = slide
            ? `${this._devSlideIndex + 1}/${total} · ${slide.label}`
            : `—/${total} · press Next`;
        const panelLabel = document.getElementById('dev-slide-label');
        const fabLabel = document.getElementById('dev-slide-nav-label');
        const select = document.getElementById('dev-slide-select');
        if (panelLabel) panelLabel.textContent = text;
        if (fabLabel) fabLabel.textContent = text;
        if (select && this._devSlideIndex >= 0) select.value = String(this._devSlideIndex);

        const prevDisabled = this._devSlideIndex <= 0;
        const nextDisabled = this._devSlideIndex >= total - 1 && this._devSlideIndex >= 0;
        ['dev-slide-prev', 'dev-slide-prev-fab'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.disabled = prevDisabled;
        });
        ['dev-slide-next', 'dev-slide-next-fab'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.disabled = nextDisabled;
        });
    }

    _syncDevSlideNavVisibility() {
        const nav = document.getElementById('dev-slide-nav');
        if (!nav) return;
        nav.hidden = !this.devPanelOpen;
    }

    _devCloseExperiences() {
        this._clearTimelineBeats();
        this._stopCinematicSpeech();
        this._sceneTransitioning = false;
        if (this.valuesExperience && this.valuesExperience.isOpen) {
            this.valuesExperience.close({ restore: false });
        }
        this.hideTimelineCinematic({ restoreScene: false });
        this.closeLevel2WhoWeArePopup({ restoreScene: false });
        this.closeLevel2ProductAreasPopup({ restoreScene: false });
        // Level 3 popups (Your Support Team stays open if Navigate is used — close them)
        if (typeof this.closeLevel3NextStepsPopup === 'function') {
            this.closeLevel3NextStepsPopup({ restoreScene: false });
        }
        if (typeof this.closeLevel3LeadershipPopup === 'function') {
            this.closeLevel3LeadershipPopup({ restoreScene: false });
        }
        if (typeof this.closeLevel3HrContentPopups === 'function') {
            this.closeLevel3HrContentPopups({ restore: false });
        }
        document.body.classList.remove(
            'is-level3-popup-open',
            'is-level3-next-steps-open',
            'is-level3-next-steps-maximized',
            'is-level3-peopletech-maximized'
        );
        [
            'level3-leadership-overlay',
            'level3-onboarding-overlay',
            'level3-growing-overlay',
            'level3-peopletech-overlay',
            'level3-next-steps-overlay'
        ].forEach((id) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.hidden = true;
            el.className = 'timeline-cinematic level3-cinematic';
        });
        if (window.modalManager && typeof window.modalManager.close === 'function') {
            window.modalManager.close();
        }
        const welcomeOverlay = document.getElementById('welcome-modal-overlay');
        const assessmentOverlay = document.getElementById('assessment-modal-overlay');
        const completionOverlay = document.getElementById('completion-modal-overlay');
        if (welcomeOverlay) welcomeOverlay.classList.remove('active');
        if (assessmentOverlay) assessmentOverlay.classList.remove('active');
        if (completionOverlay) completionOverlay.classList.remove('active');
        this.hideReceptionTip();
        this.stopCeoIntroAudio();
        this.stopChroIntroAudio();
        this.stopWelcomeEnterAudio();
        this.stopTipAvatar();
    }

    /** Clear Level 1 reception progress (Welcome / fresh enter). */
    _resetReceptionFlowGates() {
        this.receptionChroUnlocked = false;
        this.receptionChroArrived = false;
        this.receptionRightUnlocked = false;
        this.receptionRightArrived = false;
        this.receptionLeftArrived = false;
        this.receptionVmvEntryUnlocked = false;
        this.receptionGuidesCorridorArrived = false;
        this.receptionLiftAreaArrived = false;
        this.receptionLiftUnlocked = false;
        this.receptionReturnFromVmv = false;
        this.receptionEntranceRightArrived = false;
        this.receptionLevel2Active = false;
        this.receptionLevel2Step = 0;
        this.receptionLevel2ProductDone = false;
    }

    /**
     * Apply Navigate / DEV reception gates in one shot.
     * Every flag defaults off when omitted — never leave sticky unlocks
     * (Who We Are / lift arrow) from a later step on an earlier 360.
     */
    _applyReceptionFlowGates(gates = {}) {
        this.receptionChroUnlocked = typeof gates.chro === 'boolean' ? gates.chro : false;
        this.receptionRightUnlocked = typeof gates.right === 'boolean' ? gates.right : false;
        this.receptionRightArrived = typeof gates.rightArrived === 'boolean' ? gates.rightArrived : false;
        this.receptionLeftArrived = typeof gates.leftArrived === 'boolean' ? gates.leftArrived : false;
        this.receptionChroArrived = typeof gates.chroArrived === 'boolean' ? gates.chroArrived : false;
        this.receptionVmvEntryUnlocked = typeof gates.vmv === 'boolean' ? gates.vmv : false;
        this.receptionGuidesCorridorArrived = typeof gates.guidesCorridor === 'boolean'
            ? gates.guidesCorridor
            : false;
        this.receptionLiftAreaArrived = typeof gates.liftArea === 'boolean' ? gates.liftArea : false;
        this.receptionLiftUnlocked = typeof gates.lift === 'boolean' ? gates.lift : false;
        this.receptionReturnFromVmv = typeof gates.returnFromVmv === 'boolean'
            ? gates.returnFromVmv
            : false;
        this.receptionEntranceRightArrived = typeof gates.entranceRight === 'boolean'
            ? gates.entranceRight
            : false;
        this.receptionLevel2Active = typeof gates.level2 === 'boolean' ? gates.level2 : false;
        this.receptionLevel2Step = typeof gates.level2Step === 'number' ? gates.level2Step : 0;
        this.receptionLevel2ProductDone = typeof gates.level2ProductDone === 'boolean'
            ? gates.level2ProductDone
            : false;
    }

    _devApplyGates(gates = {}, opts = {}) {
        if (typeof gates.welcomePortal === 'boolean') {
            this.welcomePortalUnlocked = gates.welcomePortal;
        }
        this._applyReceptionFlowGates(gates);
        if (typeof gates.level3Step === 'number') this.level3Step = gates.level3Step;
        if (typeof gates.level3LeadershipDone === 'boolean') {
            this.level3LeadershipDone = gates.level3LeadershipDone;
        }
        if (typeof gates.level3HrDone === 'boolean') {
            this.level3HrDone = gates.level3HrDone;
            if (gates.level3HrDone) {
                this.level3HrVisited = new Set(['onboarding', 'growing', 'peopletech']);
                this._level3HrNextStepsPanDone = true;
            } else {
                this.level3HrVisited = new Set();
                this.level3HrHubExpanded = false;
                this._level3HrNextStepsPanDone = false;
            }
        }

        const welcomeOverlay = document.getElementById('welcome-modal-overlay');
        if (welcomeOverlay && typeof gates.welcomeModal === 'boolean') {
            welcomeOverlay.classList.toggle('active', !!gates.welcomeModal);
            if (gates.welcomeModal) this.playWelcomeEnterAudio();
            else this.stopWelcomeEnterAudio();
        }

        const orientGen = this._flowOrientGen || 0;
        const applyTips = () => {
            // Level 2 / entrance / corridor beats never keep the early reception tip bar
            if (this.receptionLevel2Active
                || this.receptionEntranceRightArrived
                || this.receptionReturnFromVmv
                || this.receptionGuidesCorridorArrived
                || this.receptionLiftAreaArrived) {
                this.hideReceptionTip();
                this.stopCeoIntroAudio();
                this.stopChroIntroAudio();
                return;
            }
            if (gates.tip === 'left') {
                // 04 — 3D guide only; no tip / no on-screen avatar
                this.hideReceptionTip();
                this.stopCeoIntroAudio();
                this.stopChroIntroAudio();
            } else if (gates.tip === 'ceo') {
                // 05 — 3D guide only; no tip / no on-screen avatar
                this.stopCeoIntroAudio();
                this.hideReceptionTip();
            } else if (gates.tip === 'chro') {
                this.showReceptionTip(
                    'And now, a personal welcome from our CHRO.',
                    { animate: true, showAvatar: false }
                );
            } else if (this.currentSceneId === 'reception') {
                this.hideReceptionTip();
                this.stopCeoIntroAudio();
                this.stopChroIntroAudio();
            }
        };

        const mountWhenReady = () => {
            if (orientGen !== this._flowOrientGen) return;
            const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
            // Swap CTAs / VMV board in the same turn as the ready 360 (no empty gap)
            this._mountFlowInteractiveContent(scene);
            applyTips();
            // Manufacturing on-screen guide — audible only after 360 hard-cut is done
            if (this._shouldShowLevel2GuideHud()) {
                this._level2GuideSilent = false;
                this.startLevel2GuideHud({ force: true, silent: false });
            }
            if (typeof opts.onInteractiveReady === 'function') {
                opts.onInteractiveReady();
            }
        };

        // Leaving a Vision-board step — drop it immediately so it never
        // reprojects onto an earlier 360 while media loads.
        if (!this._destinationNeedsVmvBoard(gates)
            && !this._destinationNeedsVmvCorridorBoard(gates)) {
            this._forceHideVmvBoard();
        }

        // Prime Manufacturing HUD during the Navigate click (poster + muted decode only).
        // Audible play waits until the 360 hard-cut finishes in mountWhenReady.
        if (this._shouldShowLevel2GuideHud()) {
            this.startLevel2GuideHud({ force: true, silent: true });
        } else {
            this.stopLevel2GuideHud();
        }

        // Level 3 / non-reception — never run reception media sync (would keep sticky overlays)
        if (this.currentSceneId !== 'reception') {
            if (this.currentSceneId === 'level3') this._clearReceptionSceneOverlays();
            mountWhenReady();
            return;
        }

        // Keep prior frame until media is ready, then hard-cut + mount together.
        // Hiding first made the Vision/Mission/Values board vanish, then fade back in
        // when staying ON the lift step — only keep it when the destination still needs it.
        this._syncReceptionFlowMedia(gates, {
            ...opts,
            hardCut: true,
            deferLookUntilReady: true,
            onMediaReady: mountWhenReady
        });
    }

    /**
     * Resolve reception 360 media + look from gate flags / Navigate slide id.
     * Shared by Navigate jumps and goToScene so orientation / image / video stay in sync.
     */
    _resolveReceptionFlowMedia(gates = {}, opts = {}) {
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        if (!scene) return null;

        const hotspots = scene.hotspots || [];
        const find = (id) => hotspots.find((h) => h.id === id);
        const left = find('enter_hq');
        const chroArrow = find('video_chro_welcome');
        const guides = find('discover_what_guides');
        const nearLift = find('near_lift_for_vmv');
        const kiosk = find('level2_kiosk');
        const orient = {
            pitch: typeof scene.initialPitch === 'number' ? scene.initialPitch : -1,
            yaw: typeof scene.initialYaw === 'number' ? scene.initialYaw : 180,
            sphereYaw: typeof scene.sphereYaw === 'number' ? scene.sphereYaw : 101
        };

        const leftArrived = !!gates.leftArrived;
        const chroArrived = !!gates.chroArrived;
        const vmvUnlocked = !!gates.vmv;
        const guidesCorridor = !!gates.guidesCorridor;
        const liftArea = !!gates.liftArea;
        const entranceRight = !!gates.entranceRight;
        const returnFromVmv = !!gates.returnFromVmv;
        const level2 = !!gates.level2;
        const level2Step = typeof gates.level2Step === 'number'
            ? gates.level2Step
            : (typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0);

        const rightEntrance = find('follow_to_reception_right');
        const returnBack = find('follow_arrow_level2');
        // Still image for a Level 2 step comes from the portal that lands there
        // Manufacturing (old step 20) removed — lobby FAH jumps straight to Reception (21)
        const level2MediaByStep = {
            18: kiosk,
            19: find('level2_follow_19'),
            21: find('level2_follow_20'),
            22: find('level2_follow_22'),
            23: find('level2_follow_23'),
            24: find('level2_follow_24'),
            25: find('level2_follow_25')
        };
        // 360 look for a Level 2 step = where that step's FAH/play hotspot shows
        const level2ShowByStep = {
            18: find('level2_follow_19'),
            19: find('level2_follow_20'),
            21: find('level2_follow_22'),
            22: find('level2_follow_23'),
            23: find('level2_follow_24'),
            24: find('level2_follow_25'),
            25: find('level2_product_areas')
        };

        let mediaType = 'image';
        let mediaUrl = scene.bgImage;
        let sphereYaw = orient.sphereYaw;
        let lookPitch = orient.pitch;
        let lookYaw = orient.yaw;
        let lookFov = null;

        // Camera look = only the rotation authored on each 360 / navigation point
        // (lookPitch / lookYaw / sphereYaw / reveal*). Never aim at play/standee hotspot pitch/yaw.
        if (level2 && level2Step >= 18) {
            const mediaHs = level2MediaByStep[level2Step];
            const showHs = level2ShowByStep[level2Step];
            if (mediaHs && mediaHs.transitionImage) {
                mediaUrl = mediaHs.transitionImage;
            }
            if (showHs) {
                sphereYaw = typeof showHs.sphereYaw === 'number' ? showHs.sphereYaw : 0;
                if (typeof showHs.lookPitch === 'number') lookPitch = showHs.lookPitch;
                if (typeof showHs.lookYaw === 'number') lookYaw = showHs.lookYaw;
            }
        } else if (level2) {
            // Screen 27 — 57_D hold the authored 360 look (portal arrival).
            // Do NOT aim at level2_kiosk hotspot pitch/yaw.
            const mainEntrance = find('follow_to_level2_reception');
            mediaUrl = scene.bgImage || 'assets/images/CAM_20261123095205_0057_D.jpg?v=45';
            if (mainEntrance && typeof mainEntrance.sphereYaw === 'number') {
                sphereYaw = mainEntrance.sphereYaw;
            } else if (kiosk && typeof kiosk.sphereYaw === 'number') {
                sphereYaw = kiosk.sphereYaw;
            } else {
                sphereYaw = orient.sphereYaw;
            }
            if (mainEntrance && typeof mainEntrance.lookPitch === 'number') {
                lookPitch = mainEntrance.lookPitch;
            } else if (kiosk && typeof kiosk.revealPitch === 'number') {
                lookPitch = kiosk.revealPitch;
            }
            if (mainEntrance && typeof mainEntrance.lookYaw === 'number') {
                lookYaw = mainEntrance.lookYaw;
            } else if (kiosk && typeof kiosk.revealYaw === 'number') {
                lookYaw = kiosk.revealYaw;
            }
        } else if (entranceRight && rightEntrance) {
            // Reception right entrance 0059_D — face Main entrance CTA when present
            const mainEntrance = find('follow_to_level2_reception');
            mediaUrl = rightEntrance.transitionImage
                || 'assets/images/CAM_20261123095245_0059_D.JPG';
            sphereYaw = typeof rightEntrance.sphereYaw === 'number' ? rightEntrance.sphereYaw : 0;
            if (mainEntrance
                && (typeof mainEntrance.revealPitch === 'number'
                    || typeof mainEntrance.revealYaw === 'number')) {
                if (typeof mainEntrance.revealPitch === 'number') lookPitch = mainEntrance.revealPitch;
                if (typeof mainEntrance.revealYaw === 'number') lookYaw = mainEntrance.revealYaw;
            } else {
                if (typeof rightEntrance.lookPitch === 'number') lookPitch = rightEntrance.lookPitch;
                if (typeof rightEntrance.lookYaw === 'number') lookYaw = rightEntrance.lookYaw;
            }
        } else if (returnFromVmv && returnBack) {
            // Return-to-reception-back corridor 0062
            mediaUrl = returnBack.transitionImage
                || 'assets/images/CAM_20261123095413_0062_D.JPG';
            sphereYaw = typeof returnBack.sphereYaw === 'number' ? returnBack.sphereYaw : 101;
            if (typeof returnBack.lookPitch === 'number') lookPitch = returnBack.lookPitch;
            if (typeof returnBack.lookYaw === 'number') lookYaw = returnBack.lookYaw;
            if (typeof returnBack.lookFov === 'number') lookFov = returnBack.lookFov;
        } else if (liftArea) {
            // Near-lift 360 (0063) — navigation point rotation only
            const liftHs = nearLift || guides;
            mediaUrl = (liftHs && liftHs.transitionImage) || 'assets/images/CAM_20261123095509_0063_D.JPG';
            sphereYaw = typeof (liftHs && liftHs.sphereYaw) === 'number' ? liftHs.sphereYaw : 0;
            if (liftHs && typeof liftHs.lookPitch === 'number') lookPitch = liftHs.lookPitch;
            if (liftHs && typeof liftHs.lookYaw === 'number') lookYaw = liftHs.lookYaw;
            if (liftHs && typeof liftHs.lookFov === 'number') lookFov = liftHs.lookFov;
        } else if (guidesCorridor && guides) {
            // Guide-us corridor 360 (0062)
            mediaUrl = guides.transitionImage || mediaUrl;
            sphereYaw = typeof guides.sphereYaw === 'number' ? guides.sphereYaw : sphereYaw;
            if (typeof guides.lookPitch === 'number') lookPitch = guides.lookPitch;
            if (typeof guides.lookYaw === 'number') lookYaw = guides.lookYaw;
            if (typeof guides.lookFov === 'number') lookFov = guides.lookFov;
        } else if (chroArrived && chroArrow) {
            const whoPlay = find('reception_right_video');
            const chroTv = find('video_chro');
            const inWhoWeAre = !!(gates.rightArrived || gates.right || vmvUnlocked);
            if (inWhoWeAre) {
                // Returned from CHRO office → 60_D (Who We Are in former CHRO TV spot)
                mediaUrl = chroArrow.returnImage || 'assets/images/CAM_20261123095308_0060_D.JPG?v=10';
                sphereYaw = (whoPlay && typeof whoPlay.sphereYaw === 'number')
                    ? whoPlay.sphereYaw
                    : 155;
                if (whoPlay) {
                    if (typeof whoPlay.lookPitch === 'number') lookPitch = whoPlay.lookPitch;
                    else if (typeof whoPlay.pitch === 'number') lookPitch = whoPlay.pitch;
                    if (typeof whoPlay.lookYaw === 'number') lookYaw = whoPlay.lookYaw;
                    else if (typeof whoPlay.yaw === 'number') lookYaw = whoPlay.yaw;
                    if (typeof whoPlay.lookFov === 'number') lookFov = whoPlay.lookFov;
                }
            } else {
                // CHRO office 360 (0088_D) — wall TV on the left
                mediaUrl = chroArrow.transitionImage || mediaUrl;
                if (chroTv && typeof chroTv.sphereYaw === 'number') {
                    sphereYaw = chroTv.sphereYaw;
                } else if (typeof chroArrow.sphereYaw === 'number') {
                    sphereYaw = chroArrow.sphereYaw;
                }
                if (chroTv
                    && (gates.tip === 'chro'
                        || typeof chroTv.lookPitch === 'number'
                        || typeof chroTv.lookYaw === 'number')) {
                    if (typeof chroTv.lookPitch === 'number') lookPitch = chroTv.lookPitch;
                    else if (typeof chroTv.pitch === 'number') lookPitch = chroTv.pitch;
                    if (typeof chroTv.lookYaw === 'number') lookYaw = chroTv.lookYaw;
                    else if (typeof chroTv.yaw === 'number') lookYaw = chroTv.yaw;
                    if (typeof chroTv.lookFov === 'number') lookFov = chroTv.lookFov;
                } else {
                    if (typeof chroArrow.lookPitch === 'number') lookPitch = chroArrow.lookPitch;
                    if (typeof chroArrow.lookYaw === 'number') lookYaw = chroArrow.lookYaw;
                    if (typeof chroArrow.lookFov === 'number') lookFov = chroArrow.lookFov;
                }
            }
        } else if (leftArrived && left) {
            mediaUrl = left.transitionImage || mediaUrl;
            sphereYaw = typeof left.sphereYaw === 'number' ? left.sphereYaw : sphereYaw;
            const ceoTv = find('video_welcome');
            // CHRO follow-arrow still on left reception — face the arrow
            if (gates.chro && !chroArrived && chroArrow) {
                if (typeof chroArrow.revealPitch === 'number') lookPitch = chroArrow.revealPitch;
                else if (typeof chroArrow.pitch === 'number') lookPitch = chroArrow.pitch;
                if (typeof chroArrow.revealYaw === 'number') lookYaw = chroArrow.revealYaw;
                else if (typeof chroArrow.yaw === 'number') lookYaw = chroArrow.yaw;
            } else if (ceoTv
                && (gates.tip === 'ceo'
                    || typeof ceoTv.lookPitch === 'number'
                    || typeof ceoTv.lookYaw === 'number')) {
                // CEO TV front view on 65_D
                if (typeof ceoTv.lookPitch === 'number') lookPitch = ceoTv.lookPitch;
                else if (typeof ceoTv.pitch === 'number') lookPitch = ceoTv.pitch;
                if (typeof ceoTv.lookYaw === 'number') lookYaw = ceoTv.lookYaw;
                else if (typeof ceoTv.yaw === 'number') lookYaw = ceoTv.yaw;
                if (typeof ceoTv.lookFov === 'number') lookFov = ceoTv.lookFov;
            } else {
                if (typeof left.lookPitch === 'number') lookPitch = left.lookPitch;
                if (typeof left.lookYaw === 'number') lookYaw = left.lookYaw;
            }
        }

        // Guides arrow still on 60_D — use that step's reveal rotation only.
        // Never override arrival looks for return-from-VMV / entrance-right (screen 26).
        if (
            vmvUnlocked
            && !guidesCorridor
            && !liftArea
            && !level2
            && !entranceRight
            && !returnFromVmv
            && guides
        ) {
            if (chroArrived && chroArrow) {
                mediaUrl = chroArrow.returnImage || 'assets/images/CAM_20261123095308_0060_D.JPG?v=10';
                const whoPlay = find('reception_right_video');
                sphereYaw = (whoPlay && typeof whoPlay.sphereYaw === 'number')
                    ? whoPlay.sphereYaw
                    : 155;
            }
            if (typeof guides.revealPitch === 'number') lookPitch = guides.revealPitch;
            if (typeof guides.revealYaw === 'number') lookYaw = guides.revealYaw;
        }

        // Screen 03 — reception lobby (57_D) left arrow — default zoom FOV 66°
        if (
            !leftArrived
            && !chroArrived
            && !guidesCorridor
            && !liftArea
            && !entranceRight
            && !returnFromVmv
            && !level2
        ) {
            if (left && typeof left.lookFov === 'number') lookFov = left.lookFov;
            else if (typeof scene.initialFov === 'number') lookFov = scene.initialFov;
            else lookFov = 66;
        }

        return { mediaType, mediaUrl, sphereYaw, lookPitch, lookYaw, lookFov };
    }

    _receptionGatesSnapshot() {
        return {
            leftArrived: !!this.receptionLeftArrived,
            chroArrived: !!this.receptionChroArrived,
            chro: !!this.receptionChroUnlocked,
            right: !!this.receptionRightUnlocked,
            rightArrived: !!this.receptionRightArrived,
            vmv: !!this.receptionVmvEntryUnlocked,
            guidesCorridor: !!this.receptionGuidesCorridorArrived,
            liftArea: !!this.receptionLiftAreaArrived,
            lift: !!this.receptionLiftUnlocked,
            returnFromVmv: !!this.receptionReturnFromVmv,
            entranceRight: !!this.receptionEntranceRightArrived,
            level2: !!this.receptionLevel2Active,
            level2Step: typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0,
            level2ProductDone: !!this.receptionLevel2ProductDone
        };
    }

    /** Apply reception flow sphere + look immediately (cancels in-flight camera anims). */
    _applyReceptionFlowOrientation(sphereYaw, lookPitch, lookYaw, lookFov = null) {
        if (!this.viewer) return;
        // Always resolve FOV — never leave a prior step's zoom (e.g. lobby 76.9°) sticky,
        // or Who We Are / VMV HTML corner pins project misaligned.
        const fov = typeof lookFov === 'number'
            ? lookFov
            : (typeof this.viewer.maxFov === 'number' ? this.viewer.maxFov : 95);
        this._flowPendingOrient = { sphereYaw, lookPitch, lookYaw, lookFov: fov };
        if (typeof this.viewer.setSphereRotationY === 'function') {
            this.viewer.setSphereRotationY(sphereYaw);
        }
        if (typeof this.viewer.setLookAt === 'function') {
            this.viewer.setLookAt(lookPitch, lookYaw);
        }
        if (typeof this.viewer.setFov === 'function') {
            this.viewer.setFov(fov, true);
        }
        this.syncDevOrientationPanel();
    }

    /**
     * Force the reception 360 (still or lift video) + camera look for Navigate / DEV jumps.
     * Look/sphereYaw always apply immediately — even when media is unchanged.
     * Navigate teleports use hardCut so CTAs can mount with the visible 360 (no late pop-in).
     * @returns {boolean} true when a media reload was started
     */
    _syncReceptionFlowMedia(gates = {}, opts = {}) {
        if (this.currentSceneId !== 'reception' || !this.viewer) {
            if (typeof opts.onMediaReady === 'function') opts.onMediaReady({ reloaded: false });
            return false;
        }
        const resolvedMedia = this._resolveReceptionFlowMedia(gates, opts);
        if (!resolvedMedia || !resolvedMedia.mediaUrl) {
            if (typeof opts.onMediaReady === 'function') opts.onMediaReady({ reloaded: false });
            return false;
        }

        const { mediaType, mediaUrl, sphereYaw, lookPitch, lookYaw, lookFov } = resolvedMedia;
        const resolved = (this.assets && typeof this.assets.getUrl === 'function')
            ? this.assets.getUrl(mediaUrl)
            : mediaUrl;
        const mediaKey = `${mediaType}|${resolved}`;
        const sig = `${mediaKey}|${sphereYaw}|${lookPitch}|${lookYaw}|${lookFov ?? ''}`;
        // Capture navigate generation (bumped in _devGotoScene) — do not bump here
        const orientGen = this._flowOrientGen || 0;
        const hardCut = opts.hardCut !== false;
        const deferLook = !!opts.deferLookUntilReady && hardCut;

        const finishOrient = () => {
            if (orientGen !== this._flowOrientGen) return;
            const pending = this._flowPendingOrient;
            if (pending) {
                this._applyReceptionFlowOrientation(
                    pending.sphereYaw,
                    pending.lookPitch,
                    pending.lookYaw,
                    pending.lookFov
                );
            } else {
                this._applyReceptionFlowOrientation(sphereYaw, lookPitch, lookYaw, lookFov);
            }
            if (mediaType === 'video' && typeof lookFov !== 'number' && typeof this.viewer.setMinZoom === 'function') {
                this.viewer.setMinZoom();
            }
        };

        const notifyReady = (reloaded) => {
            if (orientGen !== this._flowOrientGen) return;
            finishOrient();
            if (typeof opts.onMediaReady === 'function') {
                opts.onMediaReady({ reloaded: !!reloaded });
            }
            // Drop freeze only after mount callback had a chance to create guides
            if (hardCut && this._flowPairedHoldGen != null) {
                const holdGen = this._flowPairedHoldGen;
                this._flowPairedHoldGen = null;
                // Double-rAF: mount runs sync in onMediaReady; then paint + reveal together
                requestAnimationFrame(() => {
                    this._finishPairedAvatarReveal(holdGen);
                });
            }
        };

        if (this._flowMediaSig === sig && !opts.force) {
            // Same view — snap look now and remount CTAs / VMV board immediately
            this._applyReceptionFlowOrientation(sphereYaw, lookPitch, lookYaw, lookFov);
            notifyReady(false);
            return false;
        }

        // Same 360 media — only orientation changed; skip reload so look isn't raced by dissolve
        if (this._flowMediaKey === mediaKey && !opts.force) {
            this._flowMediaSig = sig;
            this._applyReceptionFlowOrientation(sphereYaw, lookPitch, lookYaw, lookFov);
            notifyReady(false);
            return false;
        }

        this._flowMediaKey = mediaKey;
        this._flowMediaSig = sig;
        this._flowPendingOrient = { sphereYaw, lookPitch, lookYaw, lookFov };

        // Decode guide + stick first frame before/while 360 loads
        const receptionScene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        this._flowAvatarWarmPromise = this._warmSceneGuideAvatars(receptionScene);

        // Hold previous frame until new 360 + avatar poster are both ready, then reveal together
        if (hardCut && typeof this.viewer.beginPairedRevealHold === 'function') {
            this._flowPairedHoldGen = this.viewer.beginPairedRevealHold();
        }

        // Navigate hard-cut: hold the previous 360/look until preload finishes, then cut + mount
        if (!deferLook) {
            this._applyReceptionFlowOrientation(sphereYaw, lookPitch, lookYaw, lookFov);
        }

        // Under freeze: mount guides with first frame stuck in place before the 360 swap
        const preStickGuides = () => {
            if (orientGen !== this._flowOrientGen) return;
            if (!hardCut || !receptionScene || !this.hotspots) return;
            this.hotspots.setHotspots(this._buildHotspotList(receptionScene));
        };

        const mediaOpts = {
            sphereYaw,
            targetPitch: lookPitch,
            targetYaw: lookYaw,
            // VMV board steps use a softer FOV so type reads larger / cleaner
            targetFov: typeof lookFov === 'number' ? lookFov : this.viewer.maxFov,
            hardCut
        };
        const onReady = () => {
            const warm = this._flowAvatarWarmPromise;
            if (warm && typeof warm.then === 'function') {
                warm.then(() => notifyReady(true), () => notifyReady(true));
            } else {
                notifyReady(true);
            }
        };

        const startMediaLoad = () => {
            if (mediaType === 'video' && typeof this.viewer.loadVideo === 'function') {
                this.viewer.loadVideo(resolved, onReady, mediaOpts);
            } else if (typeof this.viewer.loadTexture === 'function') {
                this.viewer.loadTexture(resolved, onReady, mediaOpts);
            } else {
                this._applyReceptionFlowOrientation(sphereYaw, lookPitch, lookYaw, lookFov);
                notifyReady(false);
            }
        };

        // Warm → stick first frame in place → load 360 (all under freeze when hardCut)
        const warm = this._flowAvatarWarmPromise;
        if (warm && typeof warm.then === 'function') {
            warm.then(() => {
                preStickGuides();
                startMediaLoad();
            }, () => startMediaLoad());
        } else {
            startMediaLoad();
        }
        return true;
    }

    /** Snap Welcome to authored scene orientation (Navigate flow jumps). */
    _syncIntroSceneOrientation(sceneId) {
        if (!this.viewer || this.currentSceneId !== sceneId) return;
        if (sceneId !== 'welcome') return;
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[sceneId];
        if (!scene) return;
        const { pitch, yaw, sphereYaw } = this._sceneOrientation(scene);
        this._flowPendingOrient = { sphereYaw, lookPitch: pitch, lookYaw: yaw };
        if (typeof this.viewer.setSphereRotationY === 'function') {
            this.viewer.setSphereRotationY(sphereYaw);
        }
        if (typeof this.viewer.setLookAt === 'function') {
            this.viewer.setLookAt(pitch, yaw);
        }
        if (scene.bgVideo && typeof this.viewer.setMinZoom === 'function') {
            this.viewer.setMinZoom();
        }
        this.syncDevOrientationPanel();
    }

    /** Welcome Navigate gates (modal + portal hotspot). */
    _applyWelcomeFlowGates(gates = {}) {
        if (typeof gates.welcomePortal === 'boolean') {
            this.welcomePortalUnlocked = gates.welcomePortal;
        }
        const welcomeOverlay = document.getElementById('welcome-modal-overlay');
        if (welcomeOverlay && typeof gates.welcomeModal === 'boolean') {
            welcomeOverlay.classList.toggle('active', !!gates.welcomeModal);
            if (gates.welcomeModal) this.playWelcomeEnterAudio();
            else this.stopWelcomeEnterAudio();
        }
        this._mountFlowInteractiveContent(
            window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId]
        );
    }

    _devGotoScene(sceneId, gates = {}, opts = {}) {
        this._devCloseExperiences();
        this._flowMediaSig = null;
        this._flowMediaKey = null;
        // Drop stale reception look so Welcome doesn't inherit it
        this._flowPendingOrient = null;
        this._flowOrientGen = (this._flowOrientGen || 0) + 1;
        // Welcome portal/modal — always apply when present (not only with reception gates)
        if (typeof gates.welcomePortal === 'boolean') {
            this.welcomePortalUnlocked = gates.welcomePortal;
        }
        // Reception step gates only — never let welcomeModal/welcomePortal partially
        // clear arrived flags while leaving Who We Are / lift unlocks sticky.
        const hasReceptionGates = gates.chro !== undefined || gates.right !== undefined
            || gates.lift !== undefined || gates.liftArea !== undefined
            || gates.level2 !== undefined || gates.level2Step !== undefined
            || gates.leftArrived !== undefined || gates.chroArrived !== undefined
            || gates.guidesCorridor !== undefined || gates.returnFromVmv !== undefined
            || gates.entranceRight !== undefined || gates.vmv !== undefined
            || gates.rightArrived !== undefined;
        if (hasReceptionGates) {
            this._applyReceptionFlowGates(gates);
        }
        if (typeof gates.level3Step === 'number' || typeof gates.level3LeadershipDone === 'boolean'
            || typeof gates.level3HrDone === 'boolean') {
            if (typeof gates.level3Step === 'number') this.level3Step = gates.level3Step;
            if (typeof gates.level3LeadershipDone === 'boolean') {
                this.level3LeadershipDone = gates.level3LeadershipDone;
            }
            if (typeof gates.level3HrDone === 'boolean') {
                this.level3HrDone = gates.level3HrDone;
                if (gates.level3HrDone) {
                    this.level3HrVisited = new Set(['onboarding', 'growing', 'peopletech']);
                    this._level3HrNextStepsPanDone = true;
                } else {
                    this.level3HrVisited = new Set();
                    this.level3HrHubExpanded = false;
                    this._level3HrNextStepsPanDone = false;
                }
            }
        }
        const alreadyThere = this.currentSceneId === sceneId;
        if (sceneId === 'welcome') {
            // Leaving reception via Navigate — drop all Level 1 progress so
            // re-entry never keeps Who We Are / lift CTAs on the lobby 360.
            this._resetReceptionFlowGates();
            this._clearReceptionSceneOverlays();
            const applyWelcome = () => {
                this._applyWelcomeFlowGates(gates);
                this._syncIntroSceneOrientation(sceneId);
            };
            if (!alreadyThere) {
                this.goToScene(sceneId, {
                    flowJump: true,
                    slideId: opts.slideId,
                    deferInteractive: true,
                    onInteractiveReady: applyWelcome
                });
            } else {
                applyWelcome();
            }
            return;
        }

        // Level 3 (and any non-reception jump) must not keep lobby overlays from Who We Are / VMV
        if (sceneId === 'level3' || (sceneId !== 'reception' && this.currentSceneId === 'reception')) {
            this._resetReceptionFlowGates();
            this._clearReceptionSceneOverlays();
        }

        if (!alreadyThere) {
            // Scene id + HUD only — _devApplyGates loads 360 and mounts CTAs together
            this.goToScene(sceneId, {
                flowJump: true,
                slideId: opts.slideId,
                deferInteractive: true
            });
        } else if (sceneId === 'level3' && typeof gates.level3Step === 'number' && this.viewer) {
            // Already in Level 3 — hard-cut to the target step panorama
            const l3 = this._level3MediaForStep(gates.level3Step);
            if (l3) {
                const resolved = (this.assets && typeof this.assets.getUrl === 'function')
                    ? this.assets.getUrl(l3.mediaUrl)
                    : l3.mediaUrl;
                this.viewer.setSphereRotationY(l3.sphereYaw);
                this.viewer.setLookAt(l3.lookPitch, l3.lookYaw);
                this.viewer.loadTexture(resolved, () => {
                    this.viewer.setSphereRotationY(l3.sphereYaw);
                    this.viewer.setLookAt(l3.lookPitch, l3.lookYaw);
                    if (typeof l3.lookFov === 'number' && typeof this.viewer.setFov === 'function') {
                        this.viewer.setFov(l3.lookFov, true);
                    }
                    if (typeof this.revealLevel3Step === 'function') {
                        this.revealLevel3Step(gates.level3Step);
                    } else {
                        this.level3Step = gates.level3Step;
                        this._mountFlowInteractiveContent(window.COURSE_DATA.scenes.level3);
                    }
                    this.syncDevOrientationPanel();
                }, {
                    sphereYaw: l3.sphereYaw,
                    targetPitch: l3.lookPitch,
                    targetYaw: l3.lookYaw,
                    hardCut: true,
                    targetFov: typeof l3.lookFov === 'number' ? l3.lookFov : this.viewer.maxFov
                });
            }
        }
        // Hotspots / overlays mount in onMediaReady so they appear with the 360
        this._devApplyGates(gates, opts);
    }

    devSlideNext() {
        const max = this._devSlides.length - 1;
        const next = this._devSlideIndex < 0 ? 0 : Math.min(max, this._devSlideIndex + 1);
        this.devGotoSlide(next);
    }

    devSlidePrev() {
        if (this._devSlideIndex < 0) {
            this.devGotoSlide(0);
            return;
        }
        this.devGotoSlide(Math.max(0, this._devSlideIndex - 1));
    }

    devGotoSlide(index) {
        const slide = this._devSlides[index];
        if (!slide) return;
        this._devSlideIndex = index;
        this._updateDevSlideLabel();
        const slideOpts = { slideId: slide.id };

        if (slide.kind === 'scene') {
            this._devGotoScene(slide.scene, slide.gates || {}, slideOpts);
            return;
        }

        if (slide.kind === 'cinematic') {
            this._devCloseExperiences();
            // Keep Who We Are 60_D under the blurred popup
            this._devGotoScene('reception', {
                leftArrived: true,
                chro: true,
                chroArrived: true,
                right: true,
                rightArrived: true,
                vmv: false,
                liftArea: false,
                lift: false
            }, { slideId: slide.id });
            setTimeout(() => this._devShowCinematicSlide(slide.mode), 280);
            return;
        }

        if (slide.kind === 'values') {
            const openValues = () => {
                if (!this.valuesExperience) return;
                if (!this.valuesExperience.isOpen) {
                    this.valuesExperience.open({ devJump: slide.mode, instant: true });
                } else {
                    this.valuesExperience.devJump(slide.mode, { silent: true });
                }
            };
            // Already in Values on lift area — swap phase only (no close → reopen flash)
            if (this.valuesExperience && this.valuesExperience.isOpen
                && this.currentSceneId === 'reception'
                && this.receptionLiftAreaArrived
                && !this.receptionLevel2Active) {
                openValues();
                return;
            }
            this._devCloseExperiences();
            // Values open from lift area 360 — show UI with the ready panorama (no 280ms lag)
            this._devGotoScene('reception', {
                leftArrived: true,
                chro: true,
                chroArrived: true,
                right: true,
                rightArrived: true,
                vmv: true,
                guidesCorridor: true,
                liftArea: true,
                lift: false
            }, { slideId: slide.id, onInteractiveReady: openValues });
        }
    }

    toggleFlowNavigator() {
        const drawer = document.getElementById('quick-menu-drawer');
        if (!drawer) return;
        if (drawer.classList.contains('active')) this.closeFlowNavigator();
        else this.openFlowNavigator();
    }

    _bindNavFabAutoHide(menuBtn) {
        if (!menuBtn || this._navFabAutoHideBound) return;
        this._navFabAutoHideBound = true;
        const bump = () => this._revealNavFab();
        window.addEventListener('pointerdown', bump, { passive: true });
        window.addEventListener('pointermove', bump, { passive: true });
        window.addEventListener('keydown', bump, { passive: true });
        window.addEventListener('wheel', bump, { passive: true });
        this._revealNavFab();
    }

    _clearNavFabHideTimer() {
        if (this._navFabHideTimer) {
            clearTimeout(this._navFabHideTimer);
            this._navFabHideTimer = null;
        }
    }

    _revealNavFab() {
        const menuBtn = document.getElementById('menu-toggle-btn');
        if (!menuBtn) return;
        // Stay hidden while drawer / overlays own the UI (Next Steps keeps Navigate visible)
        if (menuBtn.classList.contains('is-open')
            || document.body.classList.contains('is-who-we-are-open')
            || document.body.classList.contains('is-vmv-open')) {
            this._clearNavFabHideTimer();
            return;
        }
        menuBtn.classList.remove('is-auto-hidden');
        this._clearNavFabHideTimer();
        if (document.body.classList.contains('is-level3-next-steps-open')) return;
        this._navFabHideTimer = setTimeout(() => {
            this._navFabHideTimer = null;
            if (menuBtn.classList.contains('is-open')) return;
            if (document.body.classList.contains('is-who-we-are-open')
                || document.body.classList.contains('is-vmv-open')
                || document.body.classList.contains('is-level3-next-steps-open')) return;
            menuBtn.classList.add('is-auto-hidden');
        }, this._navFabIdleMs);
    }

    openFlowNavigator() {
        const drawer = document.getElementById('quick-menu-drawer');
        const menuBtn = document.getElementById('menu-toggle-btn');
        if (!drawer) return;
        drawer.classList.add('active');
        drawer.setAttribute('aria-hidden', 'false');
        this._clearNavFabHideTimer();
        if (menuBtn) {
            menuBtn.classList.add('is-open');
            menuBtn.classList.remove('is-auto-hidden');
            menuBtn.setAttribute('aria-expanded', 'true');
        }
        this._syncFlowNavLevelFromCurrent();
        this._syncFlowNavigatorCurrent();
        // Scroll current step into view after paint
        requestAnimationFrame(() => {
            const current = drawer.querySelector('.scene-nav-item.is-current:not([hidden])');
            if (current && typeof current.scrollIntoView === 'function') {
                current.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
            }
        });
    }

    closeFlowNavigator() {
        const drawer = document.getElementById('quick-menu-drawer');
        const menuBtn = document.getElementById('menu-toggle-btn');
        if (drawer) {
            drawer.classList.remove('active');
            drawer.setAttribute('aria-hidden', 'true');
        }
        if (menuBtn) {
            menuBtn.classList.remove('is-open');
            menuBtn.setAttribute('aria-expanded', 'false');
        }
        this._revealNavFab();
    }

    _navLevelForStep(stepId) {
        if (!stepId) return 1;
        if (stepId === 'level3' || String(stepId).startsWith('level3_')) return 3;
        // 57_D “Select to move to Level 2” stays in Level 1 rail (after Main entrance)
        if (stepId === 'reception_level2') return 1;
        if (String(stepId).startsWith('level2_')) return 2;
        return 1;
    }

    _flowNavLevelStartStep(level) {
        if (level === 3) return 'level3_lobby';
        if (level === 2) return 'level2_screen18';
        return 'welcome';
    }

    setFlowNavLevel(level, opts = {}) {
        const next = level === 3 ? 3 : (level === 2 ? 2 : 1);
        const currentId = (this._devSlides[this._devSlideIndex] && this._devSlides[this._devSlideIndex].id)
            || this.currentSceneId
            || '';
        const alreadyOnLevel = this._navLevelForStep(currentId) === next;
        this._flowNavLevel = next;
        this._applyFlowNavLevelFilter();
        this._syncFlowNavLevelButtons();
        // Optional teleport (DEV); Level tabs in Navigate only filter cards
        if (opts.jump && !alreadyOnLevel) {
            this.jumpToFlowStep(this._flowNavLevelStartStep(next));
            return;
        }
        this._syncFlowNavigatorCurrent();
        // Keep panel open and show the start of that level's cards
        const drawer = document.getElementById('quick-menu-drawer');
        if (drawer && !drawer.classList.contains('active')) {
            this.openFlowNavigator();
        }
        requestAnimationFrame(() => {
            const rail = document.getElementById('flow-nav-list');
            const first = rail && rail.querySelector('.scene-nav-item:not([hidden])');
            if (first && typeof first.scrollIntoView === 'function') {
                first.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' });
            }
        });
    }

    _syncFlowNavLevelFromCurrent() {
        const currentId = (this._devSlides[this._devSlideIndex] && this._devSlides[this._devSlideIndex].id)
            || this.currentSceneId
            || '';
        this._flowNavLevel = this._navLevelForStep(currentId);
        this._applyFlowNavLevelFilter();
        this._syncFlowNavLevelButtons();
    }

    _applyFlowNavLevelFilter() {
        const rail = document.getElementById('flow-nav-list');
        if (!rail) return;
        const level = this._flowNavLevel === 3 ? 3 : (this._flowNavLevel === 2 ? 2 : 1);
        rail.querySelectorAll('.scene-nav-item').forEach((btn) => {
            const itemLevel = parseInt(btn.getAttribute('data-nav-level'), 10) || 1;
            btn.hidden = itemLevel !== level;
        });
    }

    _syncFlowNavLevelButtons() {
        const drawer = document.getElementById('quick-menu-drawer');
        if (!drawer) return;
        const level = this._flowNavLevel === 3 ? 3 : (this._flowNavLevel === 2 ? 2 : 1);
        drawer.querySelectorAll('.flow-nav-level-btn').forEach((btn) => {
            const btnLevel = parseInt(btn.getAttribute('data-nav-level'), 10);
            const active = btnLevel === level;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    }

    _syncFlowNavigatorCurrent() {
        const drawer = document.getElementById('quick-menu-drawer');
        if (!drawer) return;
        const currentId = (this._devSlides[this._devSlideIndex] && this._devSlides[this._devSlideIndex].id)
            || this.currentSceneId
            || '';
        let currentBtn = null;
        drawer.querySelectorAll('[data-flow-step]').forEach((btn) => {
            const step = btn.getAttribute('data-flow-step');
            const isCurrent = step === currentId;
            btn.classList.toggle('is-current', isCurrent);
            if (isCurrent) currentBtn = btn;
        });
        if (currentBtn && !currentBtn.hidden && typeof currentBtn.scrollIntoView === 'function') {
            requestAnimationFrame(() => {
                currentBtn.scrollIntoView({
                    behavior: 'smooth',
                    inline: 'center',
                    block: 'nearest'
                });
            });
        }
    }

    /** Jump to a full-flow step from the center Navigate menu. */
    jumpToFlowStep(stepId) {
        if (!stepId) return;
        this.closeFlowNavigator();
        // Always dismiss open popups (e.g. Your Support Team) before changing scene
        if (typeof this._devCloseExperiences === 'function') {
            this._devCloseExperiences();
        }
        this.playTone(560, 'sine', 0.1);

        const idx = (this._devSlides || []).findIndex((s) => s.id === stepId);
        if (idx >= 0) {
            this.devGotoSlide(idx);
            this._syncFlowNavigatorCurrent();
            return;
        }

        // Fallback for plain scene ids not listed as scrubber slides
        if (window.COURSE_DATA && window.COURSE_DATA.scenes && window.COURSE_DATA.scenes[stepId]) {
            this.goToScene(stepId);
        }
    }

    _devShowCinematicSlide(mode) {
        const overlay = document.getElementById('timeline-cinematic-overlay');
        if (!overlay) return;

        this._clearTimelineBeats();
        this._stopCinematicSpeech();

        const valuesEntry = document.getElementById('values-entry-arrow');
        if (valuesEntry) valuesEntry.hidden = true;
        const posterHotspot = document.getElementById('vmv-poster-hotspot');
        if (posterHotspot) posterHotspot.hidden = true;

        // Who We Are Timeline / People / Footprint / Scale → WIP (rebuild in progress)
        const wip = overlay.querySelector('.who-wip-screen');
        const stage = overlay.querySelector('.timeline-cinematic-stage');
        const people = overlay.querySelector('.people-purpose-screen');
        const footprint = overlay.querySelector('.footprint-screen');
        const scale = overlay.querySelector('.scale-impact-screen');
        const closing = overlay.querySelector('.who-closing-screen');
        [stage, people, footprint, scale, closing].forEach((el) => {
            if (!el) return;
            el.hidden = true;
            el.setAttribute('aria-hidden', 'true');
        });
        if (wip) {
            wip.hidden = false;
            wip.setAttribute('aria-hidden', 'false');
        }

        overlay.hidden = false;
        overlay.className = 'timeline-cinematic is-open is-wip';
        document.body.classList.add('is-who-we-are-open');
        this.closeFlowNavigator();
        this._syncDevFootprintClass();
    }

    syncDevTipPlacementSliders() {
        const p = this.tipPlacement || {
            left: 20, bottom: 29, width: 348, height: 440, tipWidth: 392, gap: -1, curveCut: 38, curveSoft: 55, curveRadius: 50
        };
        const tipLeft = document.getElementById('dev-tip-left');
        const tipBottom = document.getElementById('dev-tip-bottom');
        const tipWidth = document.getElementById('dev-tip-width');
        const tipHeight = document.getElementById('dev-tip-height');
        const tipBoxWidth = document.getElementById('dev-tip-box-width');
        const tipGap = document.getElementById('dev-tip-gap');
        if (tipLeft) tipLeft.value = String(p.left);
        if (tipBottom) tipBottom.value = String(p.bottom);
        if (tipWidth) tipWidth.value = String(p.width);
        if (tipHeight) tipHeight.value = String(p.height);
        if (tipBoxWidth) tipBoxWidth.value = String(p.tipWidth);
        if (tipGap) tipGap.value = String(p.gap);
        const leftVal = document.getElementById('dev-tip-left-val');
        const bottomVal = document.getElementById('dev-tip-bottom-val');
        const widthVal = document.getElementById('dev-tip-width-val');
        const heightVal = document.getElementById('dev-tip-height-val');
        const boxVal = document.getElementById('dev-tip-box-width-val');
        const gapVal = document.getElementById('dev-tip-gap-val');
        if (leftVal) leftVal.textContent = `${p.left}px`;
        if (bottomVal) bottomVal.textContent = `${p.bottom}px`;
        if (widthVal) widthVal.textContent = `${p.width}px`;
        if (heightVal) heightVal.textContent = `${p.height}px`;
        if (boxVal) boxVal.textContent = `${p.tipWidth}px`;
        if (gapVal) gapVal.textContent = `${p.gap}px`;
        this.syncDevGuideCurveSliders();
        this.syncDevLevel2GuideSliders();
    }

    syncDevGuideCurveSliders() {
        const p = this.tipPlacement || {};
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        const guide = scene && (scene.hotspots || []).find((h) => h.id === 'reception_guide_360');
        const cut = typeof p.curveCut === 'number'
            ? p.curveCut
            : (guide && typeof guide.curveCut === 'number' ? guide.curveCut : 38);
        const soft = typeof p.curveSoft === 'number'
            ? p.curveSoft
            : (guide && typeof guide.curveSoft === 'number' ? guide.curveSoft : 55);
        const radius = typeof p.curveRadius === 'number'
            ? p.curveRadius
            : (guide && typeof guide.curveRadius === 'number' ? guide.curveRadius : 50);
        const curveEl = document.getElementById('dev-guide-curve');
        const softEl = document.getElementById('dev-guide-curve-soft');
        const radiusEl = document.getElementById('dev-guide-curve-radius');
        const cutVal = document.getElementById('dev-guide-curve-val');
        const softVal = document.getElementById('dev-guide-curve-soft-val');
        const radiusVal = document.getElementById('dev-guide-curve-radius-val');
        if (curveEl) curveEl.value = String(cut);
        if (softEl) softEl.value = String(soft);
        if (radiusEl) radiusEl.value = String(radius);
        if (cutVal) cutVal.textContent = `${Math.round(cut)}%`;
        if (softVal) softVal.textContent = `${Math.round(soft)}%`;
        if (radiusVal) radiusVal.textContent = `${Math.round(radius)}%`;
    }

    syncDevLevel2GuideSliders() {
        const p = this.level2GuidePlacement || {
            left: 0, bottom: 0, width: 220, height: 320, scale: 100, bottomCut: 0, cutRadius: 0
        };
        const left = document.getElementById('dev-l2guide-left');
        const bottom = document.getElementById('dev-l2guide-bottom');
        const width = document.getElementById('dev-l2guide-width');
        const height = document.getElementById('dev-l2guide-height');
        const scale = document.getElementById('dev-l2guide-scale');
        const cut = document.getElementById('dev-l2guide-cut');
        const radius = document.getElementById('dev-l2guide-radius');
        if (left) left.value = String(p.left);
        if (bottom) bottom.value = String(p.bottom);
        if (width) width.value = String(p.width);
        if (height) height.value = String(p.height);
        if (scale) scale.value = String(typeof p.scale === 'number' ? p.scale : 100);
        if (cut) cut.value = String(typeof p.bottomCut === 'number' ? p.bottomCut : 0);
        if (radius) radius.value = String(typeof p.cutRadius === 'number' ? p.cutRadius : 0);
        const leftVal = document.getElementById('dev-l2guide-left-val');
        const bottomVal = document.getElementById('dev-l2guide-bottom-val');
        const widthVal = document.getElementById('dev-l2guide-width-val');
        const heightVal = document.getElementById('dev-l2guide-height-val');
        const scaleVal = document.getElementById('dev-l2guide-scale-val');
        const cutVal = document.getElementById('dev-l2guide-cut-val');
        const radiusVal = document.getElementById('dev-l2guide-radius-val');
        if (leftVal) leftVal.textContent = `${p.left}px`;
        if (bottomVal) bottomVal.textContent = `${p.bottom}px`;
        if (widthVal) widthVal.textContent = `${p.width}px`;
        if (heightVal) heightVal.textContent = `${p.height}px`;
        if (scaleVal) scaleVal.textContent = `${Math.round(typeof p.scale === 'number' ? p.scale : 100)}%`;
        if (cutVal) cutVal.textContent = `${Math.round(typeof p.bottomCut === 'number' ? p.bottomCut : 0)}%`;
        if (radiusVal) radiusVal.textContent = `${Math.round(typeof p.cutRadius === 'number' ? p.cutRadius : 0)}%`;
    }

    applyTipPlacementStyles() {
        const p = this.tipPlacement;
        if (!p) return;
        const stack = document.getElementById('reception-welcome-stack');
        const avatar = document.getElementById('reception-tip-avatar');
        const tip = document.getElementById('reception-welcome-tip');
        const gap = typeof p.gap === 'number' ? p.gap : 10;
        if (stack) {
            stack.style.left = `${p.left}px`;
            stack.style.bottom = `${p.bottom}px`;
            stack.style.maxWidth = `${Math.max(p.width, p.tipWidth) + 24}px`;
            // Positive = space; negative = tip overlaps up toward avatar
            stack.style.gap = `${Math.max(0, gap)}px`;
        }
        if (avatar) {
            avatar.style.width = `${p.width}px`;
            avatar.style.height = `${p.height}px`;
            const half = this._tipAvatarMode === 'half';
            avatar.classList.toggle('is-half-body', half);
            const curveCut = typeof p.curveCut === 'number' ? p.curveCut : 38;
            const curveRadius = typeof p.curveRadius === 'number' ? p.curveRadius : 50;
            avatar.style.setProperty('--guide-curve-cut', half ? `${curveCut}%` : '0%');
            // 0% = flat bottom; >0 rounds the cut corners
            avatar.style.setProperty('--guide-curve-radius', half ? `${Math.max(0, curveRadius)}%` : '0%');
        }
        if (tip) {
            tip.style.width = `${p.tipWidth}px`;
            tip.style.marginTop = gap < 0 ? `${gap}px` : '0px';
        }
        const leftVal = document.getElementById('dev-tip-left-val');
        const bottomVal = document.getElementById('dev-tip-bottom-val');
        const widthVal = document.getElementById('dev-tip-width-val');
        const heightVal = document.getElementById('dev-tip-height-val');
        const boxVal = document.getElementById('dev-tip-box-width-val');
        const gapVal = document.getElementById('dev-tip-gap-val');
        if (leftVal) leftVal.textContent = `${p.left}px`;
        if (bottomVal) bottomVal.textContent = `${p.bottom}px`;
        if (widthVal) widthVal.textContent = `${p.width}px`;
        if (heightVal) heightVal.textContent = `${p.height}px`;
        if (boxVal) boxVal.textContent = `${p.tipWidth}px`;
        if (gapVal) gapVal.textContent = `${gap}px`;
    }

    applyLevel2GuidePlacementStyles() {
        const p = this.level2GuidePlacement || {
            left: 0, bottom: 0, width: 220, height: 320, scale: 100, bottomCut: 0, cutRadius: 0
        };
        const cut = typeof p.bottomCut === 'number' ? p.bottomCut : 0;
        const radius = typeof p.cutRadius === 'number' ? p.cutRadius : 0;
        const scale = typeof p.scale === 'number' ? p.scale : 100;
        const hud = document.getElementById('level2-guide-hud');
        if (hud) {
            hud.style.left = `${p.left}px`;
            hud.style.bottom = `${p.bottom}px`;
            hud.style.width = `${p.width}px`;
            hud.style.height = `${p.height}px`;
            hud.style.margin = '0';
            hud.style.padding = '0';
            hud.style.maxWidth = 'none';
            hud.style.maxHeight = 'none';
            // Cut % — canvas translates by same amount so visible edge sits on bottom
            hud.style.setProperty('--guide-curve-cut', `${Math.max(0, cut)}%`);
            hud.style.setProperty('--guide-curve-radius', `${Math.max(0, radius)}%`);
            hud.style.setProperty('--l2-guide-scale', String(Math.max(0.2, scale / 100)));
        }
        const leftVal = document.getElementById('dev-l2guide-left-val');
        const bottomVal = document.getElementById('dev-l2guide-bottom-val');
        const widthVal = document.getElementById('dev-l2guide-width-val');
        const heightVal = document.getElementById('dev-l2guide-height-val');
        const scaleVal = document.getElementById('dev-l2guide-scale-val');
        const cutVal = document.getElementById('dev-l2guide-cut-val');
        const radiusVal = document.getElementById('dev-l2guide-radius-val');
        if (leftVal) leftVal.textContent = `${p.left}px`;
        if (bottomVal) bottomVal.textContent = `${p.bottom}px`;
        if (widthVal) widthVal.textContent = `${p.width}px`;
        if (heightVal) heightVal.textContent = `${p.height}px`;
        if (scaleVal) scaleVal.textContent = `${Math.round(scale)}%`;
        if (cutVal) cutVal.textContent = `${Math.round(cut)}%`;
        if (radiusVal) radiusVal.textContent = `${Math.round(radius)}%`;
    }

    _footprintPinDefaults() {
        return {
            ksa: { x: 76.3, y: 38.4, w: 19.6, h: 27.4, rot: 81 },
            gulf: { x: 88.6, y: 35, w: 23.2, h: 30.8, rot: 55 },
            nafrica: { x: 28.3, y: 26, w: 16.8, h: 40, rot: 0 },
            origin: { x: 76.5, y: 38.3 },
            r1: { x: 28.2, y: 26 },
            r2: { x: 84, y: 27.3 },
            r3: { x: 93, y: 46.1 }
        };
    }

    _isFootprintRoutePin(key) {
        return key === 'origin' || key === 'r1' || key === 'r2' || key === 'r3';
    }

    _isFootprintGlowPin(key) {
        return key === 'ksa' || key === 'gulf' || key === 'nafrica';
    }

    _cloneFootprintPins(source) {
        const defaults = this._footprintPinDefaults();
        const src = source || defaults;
        const out = {};
        Object.keys(defaults).forEach((key) => {
            const base = defaults[key];
            const next = src[key] || base;
            out[key] = { x: Number(next.x), y: Number(next.y) };
            if (this._isFootprintGlowPin(key)) {
                const oldCircle = (
                    (key === 'ksa' && Number(next.w) === 17 && Number(next.h) === 30) ||
                    (key === 'gulf' && Number(next.w) === 20 && Number(next.h) === 36) ||
                    (key === 'nafrica' && Number(next.w) === 18 && Number(next.h) === 30)
                );
                out[key].w = Number(oldCircle ? base.w : (next.w != null ? next.w : base.w));
                out[key].h = Number(oldCircle ? base.h : (next.h != null ? next.h : base.h));
                out[key].rot = Number(next.rot != null ? next.rot : (base.rot || 0));
            }
        });
        return out;
    }

    _loadFootprintPins() {
        try {
            const raw = window.localStorage.getItem('tabuk-footprint-pins');
            if (raw) return this._cloneFootprintPins(JSON.parse(raw));
        } catch (err) {
            /* keep defaults */
        }
        return this._cloneFootprintPins();
    }

    _saveFootprintPins() {
        try {
            window.localStorage.setItem('tabuk-footprint-pins', JSON.stringify(this.footprintPins));
        } catch (err) {
            /* ignore quota / private mode */
        }
    }

    _syncDevFootprintClass() {
        const overlay = document.getElementById('timeline-cinematic-overlay');
        if (!overlay) return;
        overlay.classList.toggle(
            'is-dev-footprint',
            !!(this.devPanelOpen && overlay.classList.contains('is-footprint'))
        );
    }

    _footprintImageBox() {
        const wrap = document.querySelector('.footprint-map-wrap');
        const map = document.querySelector('.footprint-map');
        if (!wrap || !map) return null;
        const wrapR = wrap.getBoundingClientRect();
        const mapR = map.getBoundingClientRect();
        if (mapR.width < 2 || mapR.height < 2) return null;
        return {
            left: mapR.left - wrapR.left,
            top: mapR.top - wrapR.top,
            w: mapR.width,
            h: mapR.height
        };
    }

    _fitFootprintLayer() {
        const wrap = document.querySelector('.footprint-map-wrap');
        const map = document.querySelector('.footprint-map');
        const layer = document.querySelector('.footprint-layer');
        if (!wrap || !map || !layer) return null;
        const nw = map.naturalWidth;
        const nh = map.naturalHeight;
        if (nw < 2 || nh < 2) return this._footprintImageBox();
        wrap.style.height = '';
        const maxW = wrap.clientWidth;
        const maxH = wrap.clientHeight;
        if (maxW < 2 || maxH < 2) return this._footprintImageBox();
        const scale = Math.min(maxW / nw, maxH / nh);
        const w = Math.round(nw * scale);
        const h = Math.round(nh * scale);
        map.style.width = `${w}px`;
        map.style.height = `${h}px`;
        const wrapR = wrap.getBoundingClientRect();
        const mapR = map.getBoundingClientRect();
        const left = Math.max(0, mapR.left - wrapR.left);
        const top = Math.max(0, mapR.top - wrapR.top);
        layer.style.left = `${left}px`;
        layer.style.top = `${top}px`;
        layer.style.width = `${w}px`;
        layer.style.height = `${h}px`;
        return { left, top, w, h };
    }

    _footprintMapSize() {
        const box = this._fitFootprintLayer() || this._footprintImageBox();
        if (!box) return null;
        return { w: box.w, h: box.h };
    }

    _normalizeFootprintRot(deg) {
        let rot = Number(deg) || 0;
        while (rot > 180) rot -= 360;
        while (rot < -180) rot += 360;
        return Math.round(rot * 10) / 10;
    }

    _rotateAroundPin(pin, x, y) {
        const map = this._footprintMapSize();
        const rot = Number(pin.rot) || 0;
        if (!map || !rot) return { x, y };
        const rad = rot * Math.PI / 180;
        const dx = (x - pin.x) / 100 * map.w;
        const dy = (y - pin.y) / 100 * map.h;
        return {
            x: Math.round((pin.x + (dx * Math.cos(rad) - dy * Math.sin(rad)) / map.w * 100) * 10) / 10,
            y: Math.round((pin.y + (dx * Math.sin(rad) + dy * Math.cos(rad)) / map.h * 100) * 10) / 10
        };
    }

    _setFootprintPinRotFromPoint(key, pt) {
        const pin = this.footprintPins && this.footprintPins[key];
        const map = this._footprintMapSize();
        if (!pin || !map || !this._isFootprintGlowPin(key)) return;
        const dx = pt.x / 100 * map.w - pin.x / 100 * map.w;
        const dy = pt.y / 100 * map.h - pin.y / 100 * map.h;
        pin.rot = this._normalizeFootprintRot(Math.atan2(dy, dx) * 180 / Math.PI + 90);
        this.syncDevFootprintSliders();
        this.applyFootprintPins();
    }

    _footprintImagePercent(clientX, clientY) {
        this._fitFootprintLayer();
        const layer = document.querySelector('.footprint-layer');
        if (!layer) return null;
        const rect = layer.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) return null;
        const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
        const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
        return {
            x: Math.round(x * 10) / 10,
            y: Math.round(y * 10) / 10
        };
    }

    _setFootprintPinXY(key, x, y, { persist = false } = {}) {
        if (!this.footprintPins || !this.footprintPins[key]) return;
        this.footprintPins[key].x = x;
        this.footprintPins[key].y = y;
        if (persist) this._saveFootprintPins();
        this.syncDevFootprintSliders();
        this.applyFootprintPins();
    }

    _footprintPinEdges(pin) {
        const w = Number(pin.w) || 8;
        const left = Math.round((pin.x - w / 2) * 10) / 10;
        const right = Math.round((pin.x + w / 2) * 10) / 10;
        return { left, right };
    }

    _setFootprintPinEdges(key, { left, right } = {}) {
        if (!this._isFootprintGlowPin(key)) return;
        const pin = this.footprintPins && this.footprintPins[key];
        if (!pin) return;
        const minW = 6;
        const current = this._footprintPinEdges(pin);
        let nextLeft = left != null ? Number(left) : current.left;
        let nextRight = right != null ? Number(right) : current.right;
        nextLeft = Math.max(0, Math.min(100 - minW, nextLeft));
        nextRight = Math.max(nextLeft + minW, Math.min(100, nextRight));
        pin.w = Math.round((nextRight - nextLeft) * 10) / 10;
        pin.x = Math.round((nextLeft + pin.w / 2) * 10) / 10;
        this.syncDevFootprintSliders();
        this.applyFootprintPins();
    }

    applyDevPanelSide() {
        const panel = document.getElementById('dev-orientation-panel');
        if (!panel) return;
        const side = this.devPanelSide === 'left' ? 'left' : 'right';
        this.devPanelSide = side;
        panel.classList.toggle('is-left', side === 'left');
        try {
            window.localStorage.setItem('tabuk-dev-panel-side', side);
        } catch (err) {
            /* ignore */
        }
    }

    applyFootprintPins() {
        if (!this.footprintPins) this.footprintPins = this._loadFootprintPins();
        this._fitFootprintLayer();
        const pins = this.footprintPins;
        const selected = this.footprintPinKey || 'ksa';

        ['ksa', 'gulf', 'nafrica'].forEach((key) => {
            const pin = pins[key];
            const glow = document.querySelector(`.footprint-glow[data-foot-pin="${key}"]`);
            if (!glow || !pin) return;
            glow.style.left = `${pin.x - pin.w / 2}%`;
            glow.style.top = `${pin.y - pin.h / 2}%`;
            glow.style.width = `${pin.w}%`;
            glow.style.height = `${pin.h}%`;
            glow.style.setProperty('--foot-rot', `${Number(pin.rot) || 0}deg`);
            glow.classList.toggle('is-selected-glow', selected === key);
        });

        const origin = pins.origin;
        ['r1', 'r2', 'r3'].forEach((key) => {
            const end = pins[key];
            const path = document.querySelector(`.footprint-route[data-foot-route="${key}"]`);
            if (!path || !origin || !end) return;
            path.setAttribute('d', `M${origin.x} ${origin.y} L${end.x} ${end.y}`);
        });

        document.querySelectorAll('[data-foot-handle]').forEach((handle) => {
            const key = handle.getAttribute('data-foot-handle');
            const pin = pins[key];
            if (!pin) return;
            handle.style.left = `${pin.x}%`;
            handle.style.top = `${pin.y}%`;
            handle.classList.toggle('is-selected', selected === key);
            handle.classList.toggle('is-dragging', this._footprintDragKey === key && !this._footprintDragEdge);
        });

        const selectedPin = pins[selected];
        const showEdges = this._isFootprintGlowPin(selected) && selectedPin;
        const edges = showEdges ? this._footprintPinEdges(selectedPin) : null;
        document.querySelectorAll('[data-foot-edge]').forEach((handle) => {
            const edge = handle.getAttribute('data-foot-edge');
            handle.style.visibility = showEdges ? 'visible' : 'hidden';
            if (!edges) return;
            let point = { x: selectedPin.x, y: selectedPin.y };
            if (edge === 'left') point = { x: edges.left, y: selectedPin.y };
            if (edge === 'right') point = { x: edges.right, y: selectedPin.y };
            if (edge === 'rot') point = { x: selectedPin.x, y: selectedPin.y - selectedPin.h / 2 };
            point = this._rotateAroundPin(selectedPin, point.x, point.y);
            handle.style.left = `${point.x}%`;
            handle.style.top = `${point.y}%`;
        });
    }

    syncDevFootprintSliders() {
        if (!this.footprintPins) this.footprintPins = this._loadFootprintPins();
        const key = this.footprintPinKey || 'ksa';
        const pin = this.footprintPins[key];
        if (!pin) return;
        const pinSelect = document.getElementById('dev-foot-pin');
        const leftEl = document.getElementById('dev-foot-left');
        const rightEl = document.getElementById('dev-foot-right');
        const xEl = document.getElementById('dev-foot-x');
        const yEl = document.getElementById('dev-foot-y');
        const hEl = document.getElementById('dev-foot-h');
        const rotEl = document.getElementById('dev-foot-rot');
        const leftVal = document.getElementById('dev-foot-left-val');
        const rightVal = document.getElementById('dev-foot-right-val');
        const xVal = document.getElementById('dev-foot-x-val');
        const yVal = document.getElementById('dev-foot-y-val');
        const hVal = document.getElementById('dev-foot-h-val');
        const rotVal = document.getElementById('dev-foot-rot-val');
        const isGlow = this._isFootprintGlowPin(key);
        const edges = isGlow ? this._footprintPinEdges(pin) : { left: pin.x, right: pin.x };
        if (pinSelect && pinSelect.value !== key) pinSelect.value = key;
        if (leftEl) {
            leftEl.disabled = !isGlow;
            if (isGlow) leftEl.value = String(edges.left);
        }
        if (rightEl) {
            rightEl.disabled = !isGlow;
            if (isGlow) rightEl.value = String(edges.right);
        }
        if (xEl) xEl.value = String(pin.x);
        if (yEl) yEl.value = String(pin.y);
        if (leftVal) leftVal.textContent = isGlow ? `${edges.left}%` : '—';
        if (rightVal) rightVal.textContent = isGlow ? `${edges.right}%` : '—';
        if (xVal) xVal.textContent = `${pin.x}%`;
        if (yVal) yVal.textContent = `${pin.y}%`;
        if (hEl) {
            hEl.disabled = !isGlow;
            if (isGlow) hEl.value = String(pin.h);
        }
        if (hVal) hVal.textContent = isGlow ? `${pin.h}%` : '—';
        if (rotEl) {
            rotEl.disabled = !isGlow;
            if (isGlow) rotEl.value = String(pin.rot || 0);
        }
        if (rotVal) rotVal.textContent = isGlow ? `${pin.rot || 0}°` : '—';
    }

    bindDevFootprintPins() {
        this.footprintPins = this._loadFootprintPins();
        if (!this.footprintPins[this.footprintPinKey]) this.footprintPinKey = 'ksa';
        this._footprintDragKey = null;
        this._footprintDragEdge = null;
        try {
            const savedSide = window.localStorage.getItem('tabuk-dev-panel-side');
            if (savedSide === 'left' || savedSide === 'right') this.devPanelSide = savedSide;
        } catch (err) {
            /* keep default */
        }
        this.applyDevPanelSide();

        const pinSelect = document.getElementById('dev-foot-pin');
        const leftEl = document.getElementById('dev-foot-left');
        const rightEl = document.getElementById('dev-foot-right');
        const xEl = document.getElementById('dev-foot-x');
        const yEl = document.getElementById('dev-foot-y');
        const hEl = document.getElementById('dev-foot-h');
        const rotEl = document.getElementById('dev-foot-rot');
        const resetBtn = document.getElementById('dev-foot-reset');
        const panelLeftBtn = document.getElementById('dev-panel-left');
        const panelRightBtn = document.getElementById('dev-panel-right');
        const wrap = document.querySelector('.footprint-map-wrap');
        const map = document.querySelector('.footprint-map');

        const applyFromSliders = (edge) => {
            const key = pinSelect ? pinSelect.value : this.footprintPinKey;
            this.footprintPinKey = key;
            const pin = this.footprintPins[key];
            if (!pin) return;
            if (this._isFootprintGlowPin(key) && (edge === 'left' || edge === 'right')) {
                this._setFootprintPinEdges(key, {
                    left: leftEl ? Number(leftEl.value) : undefined,
                    right: rightEl ? Number(rightEl.value) : undefined
                });
            } else {
                if (xEl) pin.x = Number(xEl.value);
                if (yEl) pin.y = Number(yEl.value);
                if (this._isFootprintGlowPin(key) && hEl) pin.h = Number(hEl.value);
                if (this._isFootprintGlowPin(key) && rotEl) pin.rot = this._normalizeFootprintRot(rotEl.value);
                this.syncDevFootprintSliders();
                this.applyFootprintPins();
            }
            this._saveFootprintPins();
            this.updateDevOrientationReadout();
        };

        if (pinSelect) {
            pinSelect.addEventListener('change', () => {
                this.footprintPinKey = pinSelect.value;
                this.syncDevFootprintSliders();
                this.applyFootprintPins();
            });
        }
        if (leftEl) leftEl.addEventListener('input', () => applyFromSliders('left'));
        if (rightEl) rightEl.addEventListener('input', () => applyFromSliders('right'));
        if (xEl) xEl.addEventListener('input', () => applyFromSliders('x'));
        if (yEl) yEl.addEventListener('input', () => applyFromSliders('y'));
        if (hEl) hEl.addEventListener('input', () => applyFromSliders('h'));
        if (rotEl) rotEl.addEventListener('input', () => applyFromSliders('rot'));
        if (panelLeftBtn) {
            panelLeftBtn.addEventListener('click', () => {
                this.devPanelSide = 'left';
                this.applyDevPanelSide();
            });
        }
        if (panelRightBtn) {
            panelRightBtn.addEventListener('click', () => {
                this.devPanelSide = 'right';
                this.applyDevPanelSide();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.footprintPins = this._cloneFootprintPins();
                this._saveFootprintPins();
                this.syncDevFootprintSliders();
                this.applyFootprintPins();
                this.updateDevOrientationReadout();
            });
        }

        if (map) {
            map.addEventListener('load', () => this.applyFootprintPins());
        }
        const wrapEl = document.querySelector('.footprint-map-wrap');
        if (wrapEl && typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(() => this.applyFootprintPins());
            ro.observe(wrapEl);
        }
        const beatsEl = document.querySelector('.timeline-beats');
        if (beatsEl && typeof ResizeObserver !== 'undefined') {
            const lineRo = new ResizeObserver(() => this._alignTimelineLineSoon());
            lineRo.observe(beatsEl);
        }
        window.addEventListener('resize', () => {
            this._alignTimelineLine();
            if (document.querySelector('.timeline-cinematic.is-footprint')) {
                this.applyFootprintPins();
            }
        });

        if (wrap) {
            wrap.addEventListener('pointerdown', (e) => {
                if (!this.devPanelOpen) return;
                const overlay = document.getElementById('timeline-cinematic-overlay');
                if (!overlay || !overlay.classList.contains('is-footprint')) return;
                const edgeHandle = e.target.closest('[data-foot-edge]');
                if (edgeHandle) {
                    this._footprintDragKey = this.footprintPinKey;
                    this._footprintDragEdge = edgeHandle.getAttribute('data-foot-edge');
                    if (edgeHandle.setPointerCapture) edgeHandle.setPointerCapture(e.pointerId);
                    e.preventDefault();
                    return;
                }
                const handle = e.target.closest('[data-foot-handle]');
                if (handle) {
                    this.footprintPinKey = handle.getAttribute('data-foot-handle');
                    if (pinSelect) pinSelect.value = this.footprintPinKey;
                    this.syncDevFootprintSliders();
                    this._footprintDragKey = this.footprintPinKey;
                    this._footprintDragEdge = null;
                    this.applyFootprintPins();
                    if (handle.setPointerCapture) handle.setPointerCapture(e.pointerId);
                    e.preventDefault();
                    return;
                }
                const pt = this._footprintImagePercent(e.clientX, e.clientY);
                if (!pt) return;
                this._footprintDragKey = this.footprintPinKey;
                this._footprintDragEdge = null;
                this._setFootprintPinXY(this.footprintPinKey, pt.x, pt.y);
                e.preventDefault();
            });
        }

        window.addEventListener('pointermove', (e) => {
            if (!this._footprintDragKey) return;
            const pt = this._footprintImagePercent(e.clientX, e.clientY);
            if (!pt) return;
            if (this._footprintDragEdge === 'rot') {
                this._setFootprintPinRotFromPoint(this._footprintDragKey, pt);
                return;
            }
            if (this._footprintDragEdge === 'left' || this._footprintDragEdge === 'right') {
                this._setFootprintPinEdges(this._footprintDragKey, {
                    [this._footprintDragEdge]: pt.x
                });
                return;
            }
            this._setFootprintPinXY(this._footprintDragKey, pt.x, pt.y);
        });

        window.addEventListener('pointerup', () => {
            if (!this._footprintDragKey && !this._footprintDragEdge) return;
            this._footprintDragKey = null;
            this._footprintDragEdge = null;
            this._saveFootprintPins();
            this.applyFootprintPins();
            this.updateDevOrientationReadout();
        });

        this.syncDevFootprintSliders();
        this.applyFootprintPins();
    }

    toggleDevOrientationPanel(forceState) {
        const panel = document.getElementById('dev-orientation-panel');
        if (!panel) return;
        this.devPanelOpen = typeof forceState === 'boolean' ? forceState : !this.devPanelOpen;
        panel.style.display = this.devPanelOpen ? 'block' : 'none';
        document.body.classList.toggle('is-dev-panel-open', !!this.devPanelOpen);
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
            this.syncDevOrientationPanel();
            this.syncDevTipPlacementSliders();
            this.applyTipPlacementStyles();
            this.syncDevFootprintSliders();
            this.applyFootprintPins();
            this.applyDevPanelSide();
            this._syncDevSlideSelectToCurrent();
            this._updateDevSlideLabel();
            if (typeof this._syncDevAnatomyHitSliders === 'function') this._syncDevAnatomyHitSliders();
        }
        // Remount so gated Level 3 follow-arrows unlock/relock with DEV panel
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.devPanelOpen) this.refreshDevHotspotList();
        }
        // Re-apply gated overlays when leaving DEV (Who We Are vs VMV board)
        if (scene && this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        this._syncDevSlideNavVisibility();
        if (!this.devPanelOpen && this._devModelPlaceMode) {
            this.setDevModelPlaceMode(false);
        }
        if (!this.devPanelOpen && this._cornerDragActive) {
            this.setCornerDragMode(false);
        }
        this._syncDevAvatarDrag();
        this._syncDevFootprintClass();
    }

    _syncDevAvatarDrag() {
        if (!this.viewer) return;
        this.viewer.avatarDragEnabled = !!this.devPanelOpen;
        if (!this.devPanelOpen) {
            this.viewer._avatarDragId = null;
            document.body.classList.remove('is-dragging-avatar');
        }
        this.viewer.onAvatarDrag = (id, pitch, yaw) => {
            this._onDevAvatarDrag(id, pitch, yaw, false);
        };
        this.viewer.onAvatarDragEnd = (id, pitch, yaw) => {
            this._onDevAvatarDrag(id, pitch, yaw, true);
            this.playTone(660, 'sine', 0.08);
        };
        this._syncDevAvatarPinDrag();
    }

    _onDevAvatarDrag(id, pitch, yaw, ended) {
        if (!id) return;
        if (this.hotspots) {
            const h = this.hotspots.getHotspotById(id);
            if (h) {
                h.pitch = pitch;
                h.yaw = yaw;
            }
            this.hotspots.updatePositions();
        }
        this.persistHotspotCoords(id, pitch, yaw);
        this.persistAvatarImageSettings(id, { pitch, yaw });

        const modelSelect = document.getElementById('dev-model-select');
        if (modelSelect && modelSelect.value !== id) modelSelect.value = id;

        const pitchEl = document.getElementById('dev-model-pitch');
        const yawEl = document.getElementById('dev-model-yaw');
        const hotPitch = document.getElementById('dev-hot-pitch');
        const hotYaw = document.getElementById('dev-hot-yaw');
        if (pitchEl) pitchEl.value = String(pitch);
        if (yawEl) yawEl.value = String(yaw);
        if (hotPitch) hotPitch.value = String(Math.round(pitch));
        if (hotYaw) hotYaw.value = String(Math.round(yaw));
        const setTxt = (elId, text) => {
            const el = document.getElementById(elId);
            if (el) el.textContent = text;
        };
        setTxt('dev-model-pitch-val', `${Math.round(pitch * 10) / 10}°`);
        setTxt('dev-model-yaw-val', `${Math.round(yaw * 10) / 10}°`);
        setTxt('dev-hot-pitch-val', `${Math.round(pitch)}°`);
        setTxt('dev-hot-yaw-val', `${Math.round(yaw)}°`);
        if (ended) this.updateDevModelExport();
        this.updateDevOrientationReadout();
    }

    _syncDevAvatarPinDrag() {
        if (!this.hotspots) return;
        (this.hotspots.elements || []).forEach(({ data, el }) => {
            if (!data || data.type !== 'avatar' || !el) return;
            if (this.devPanelOpen) {
                el.style.pointerEvents = 'auto';
                el.style.cursor = 'grab';
                el.classList.add('is-dev-draggable');
                el.title = 'Drag to place 3D model';
                if (!el._devDragBound) {
                    el._devDragBound = true;
                    el.addEventListener('pointerdown', (event) => this._onAvatarPinPointerDown(event, data.id));
                }
            } else {
                el.style.pointerEvents = 'none';
                el.style.cursor = 'default';
                el.classList.remove('is-dev-draggable');
                el.removeAttribute('title');
            }
        });
    }

    _onAvatarPinPointerDown(event, id) {
        if (!this.devPanelOpen || !this.viewer || !id) return;
        event.preventDefault();
        event.stopPropagation();
        this.viewer._avatarDragId = id;
        this.viewer.isUserInteracting = false;
        document.body.classList.add('is-dragging-avatar');
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch (e) { /* ignore */ }
    }

    persistHotspotCoords(id, pitch, yaw) {
        const scene = window.COURSE_DATA.scenes[this.currentSceneId];
        if (!scene || !scene.hotspots) return;
        const source = scene.hotspots.find((h) => h.id === id);
        if (source) {
            source.pitch = pitch;
            source.yaw = yaw;
        }
    }

    persistAvatarImageSettings(id, {
        pitch, yaw, worldHeight, worldWidth, radius,
        worldRot, worldRotX, worldRotZ, modelScale, offsetX, offsetY,
        curveCut, curveSoft, curveRadius
    } = {}) {
        const scene = window.COURSE_DATA.scenes[this.currentSceneId];
        if (!scene || !scene.hotspots) return;
        const source = scene.hotspots.find((h) => h.id === id);
        const live = this.hotspots ? this.hotspots.getHotspotById(id) : null;
        [source, live].forEach((h) => {
            if (!h) return;
            if (typeof pitch === 'number') h.pitch = pitch;
            if (typeof yaw === 'number') h.yaw = yaw;
            if (typeof worldHeight === 'number') h.worldHeight = worldHeight;
            if (typeof worldWidth === 'number') h.worldWidth = worldWidth;
            if (typeof radius === 'number') h.radius = radius;
            if (typeof worldRot === 'number') h.worldRot = worldRot;
            if (typeof worldRotX === 'number') h.worldRotX = worldRotX;
            if (typeof worldRotZ === 'number') h.worldRotZ = worldRotZ;
            if (typeof modelScale === 'number') h.modelScale = modelScale;
            if (typeof offsetX === 'number') h.offsetX = offsetX;
            if (typeof offsetY === 'number') h.offsetY = offsetY;
            if (typeof curveCut === 'number') h.curveCut = curveCut;
            if (typeof curveSoft === 'number') h.curveSoft = curveSoft;
            if (typeof curveRadius === 'number') h.curveRadius = curveRadius;
        });
    }

    persistTabletLabelOffset(id, { labelOffsetY, labelOffsetX, playOffsetY, promptWidth }) {
        const scene = window.COURSE_DATA.scenes[this.currentSceneId];
        if (!scene || !scene.hotspots) return;
        const source = scene.hotspots.find((h) => h.id === id);
        const live = this.hotspots ? this.hotspots.getHotspotById(id) : null;
        [source, live].forEach((h) => {
            if (!h) return;
            if (typeof labelOffsetY === 'number') h.labelOffsetY = labelOffsetY;
            if (typeof labelOffsetX === 'number') h.labelOffsetX = labelOffsetX;
            if (typeof playOffsetY === 'number') h.playOffsetY = playOffsetY;
            if (typeof promptWidth === 'number') h.promptWidth = promptWidth;
        });
    }

    persistArrowPromptOffset(id, {
        promptOffsetX, promptOffsetY, arrowScale, arrowYaw, arrowCount, arrowCurve, arrowSpacing
    } = {}) {
        const scene = window.COURSE_DATA.scenes[this.currentSceneId];
        if (!scene || !scene.hotspots) return;
        const source = scene.hotspots.find((h) => h.id === id);
        const live = this.hotspots ? this.hotspots.getHotspotById(id) : null;
        [source, live].forEach((h) => {
            if (!h || h.type !== 'portal') return;
            if (typeof promptOffsetX === 'number') h.promptOffsetX = promptOffsetX;
            if (typeof promptOffsetY === 'number') h.promptOffsetY = promptOffsetY;
            if (typeof arrowScale === 'number') h.arrowScale = arrowScale;
            if (typeof arrowYaw === 'number') h.arrowYaw = arrowYaw;
            if (typeof arrowCount === 'number') h.arrowCount = arrowCount;
            if (typeof arrowCurve === 'number') h.arrowCurve = arrowCurve;
            if (typeof arrowSpacing === 'number') h.arrowSpacing = arrowSpacing;
        });
    }

    persistAvatarNameTagSettings(id, { pitch, yaw, rot }) {
        const scene = window.COURSE_DATA.scenes[this.currentSceneId];
        if (!scene || !scene.hotspots) return;
        const source = scene.hotspots.find((h) => h.id === id);
        const live = this.hotspots ? this.hotspots.getHotspotById(id) : null;
        [source, live].forEach((h) => {
            if (!h) return;
            if (typeof pitch === 'number') h.pitch = pitch;
            if (typeof yaw === 'number') h.yaw = yaw;
            if (typeof rot === 'number') h.rot = rot;
        });
    }

    _round1(n) {
        return Math.round(Number(n) * 10) / 10;
    }

    persistScreenOverlaySettings(id) {
        const scene = window.COURSE_DATA.scenes[this.currentSceneId];
        if (!scene || !scene.screenOverlays) return;
        const live = this.viewer.getScreenOverlaySettings(id);
        if (!live) return;
        const source = scene.screenOverlays.find((o) => o.id === id);
        if (!source) return;
        const roundCorner = (c) => ({
            pitch: this._round1(c.pitch),
            yaw: this._round1(c.yaw)
        });
        source.radius = this._round1(live.radius);
        source.rot = this._round1(typeof live.rot === 'number' ? live.rot : 0);
        source.tiltTop = this._round1(typeof live.tiltTop === 'number' ? live.tiltTop : 0);
        source.tiltBottom = this._round1(typeof live.tiltBottom === 'number' ? live.tiltBottom : 0);
        source.corners = {
            tl: roundCorner(live.corners.tl),
            tr: roundCorner(live.corners.tr),
            br: roundCorner(live.corners.br),
            bl: roundCorner(live.corners.bl)
        };
    }

    getSelectedAvatarHotspotId() {
        return this.getSelectedModelHotspotId();
    }

    getSelectedModelHotspotId() {
        if (!this.hotspots) return null;
        const modelSelect = document.getElementById('dev-model-select');
        if (modelSelect && modelSelect.value) {
            const h = this.hotspots.getHotspotById(modelSelect.value);
            if (h && (h.type === 'avatar' || h.glue)) return h.id;
        }
        const hotSelect = document.getElementById('dev-hotspot-select');
        if (hotSelect && hotSelect.value) {
            const h = this.hotspots.getHotspotById(hotSelect.value);
            if (h && (h.type === 'avatar' || h.glue)) return h.id;
        }
        const avatar = (this.hotspots.hotspots || []).find((x) => x.type === 'avatar' && x.model)
            || (this.hotspots.hotspots || []).find((x) => x.type === 'avatar' || x.glue);
        return avatar ? avatar.id : null;
    }

    refreshDevModelList() {
        const modelSelect = document.getElementById('dev-model-select');
        if (!modelSelect || !this.hotspots) return;
        // Prefer live hotspots; also include course-data avatars (e.g. VMV frame) for DEV
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        const live = this.hotspots.hotspots || [];
        const course = ((scene && scene.hotspots) || []).filter((h) => h.type === 'avatar' || h.glue);
        const byId = new Map();
        course.forEach((h) => byId.set(h.id, h));
        live.filter((h) => h.type === 'avatar' || h.glue).forEach((h) => byId.set(h.id, h));
        const list = Array.from(byId.values());
        const prev = modelSelect.value;
        modelSelect.innerHTML = '';
        if (!list.length) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = '(no 3D / avatar in this scene)';
            modelSelect.appendChild(opt);
            modelSelect.disabled = true;
            return;
        }
        modelSelect.disabled = false;
        list.forEach((h) => {
            const opt = document.createElement('option');
            opt.value = h.id;
            const kind = h.model
                ? 'GLB'
                : (h.video ? 'video' : (h.glue ? 'tablet' : 'image'));
            opt.textContent = `${h.label || h.id} [${kind}]`;
            modelSelect.appendChild(opt);
        });
        // Prefer the avatar actually visible on the current screen so sliders
        // (Rot X/Y/Z, position, size) never silently edit a hidden room's avatar.
        const liveVisible = live.filter((h) => (h.type === 'avatar' || h.glue) && !h.hidden);
        const preferOrder = [
            'map_select_guide_360',
            'corridor_guide_360',
            'chro_guide_360',
            'who_guide_360',
            'ceo_guide_360',
            'reception_guide_360',
            'vmv_board_frame'
        ];
        let prefer = null;
        for (const pid of preferOrder) {
            prefer = liveVisible.find((h) => h.id === pid);
            if (prefer) break;
        }
        if (!prefer) {
            prefer = liveVisible.find((h) => h.wallMount || h.goldenFrame)
                || liveVisible.find((h) => h.model)
                || liveVisible[0]
                || list.find((h) => h.id === 'ceo_guide_360')
                || list.find((h) => h.id === 'chro_guide_360')
                || list.find((h) => h.id === 'who_guide_360')
                || list.find((h) => h.id === 'reception_guide_360')
                || list.find((h) => h.id === 'vmv_board_frame')
                || list.find((h) => h.wallMount || h.goldenFrame)
                || list.find((h) => h.model)
                || list[0];
        }
        const prevIsVisible = prev && liveVisible.some((h) => h.id === prev);
        const nextId = prevIsVisible
            ? prev
            : (prefer ? prefer.id : (prev && list.some((h) => h.id === prev) ? prev : ''));
        if (nextId) modelSelect.value = nextId;
        this._syncDevGuideCurveBlockVisibility();
        if (nextId && nextId !== prev) {
            this.loadAvatarImageSettingsIntoDevSliders();
            this.loadFrameLookIntoDevSliders();
        }
    }

    _syncDevGuideCurveBlockVisibility() {
        // Curve controls live in the dedicated 04 Reception Guide section
        const block = document.getElementById('dev-guide-curve-block');
        if (block) block.hidden = false;
        this.syncDevGuideCurveSliders();
    }

    _selectDevGuideAvatar(id) {
        const modelSelect = document.getElementById('dev-model-select');
        if (!modelSelect) return;
        this.refreshDevModelList();
        if (![...modelSelect.options].some((o) => o.value === id)) return;
        modelSelect.value = id;
        modelSelect.dispatchEvent(new Event('change', { bubbles: true }));
        this.loadAvatarImageSettingsIntoDevSliders();
        this.updateDevModelExport();
        this._syncDevGuideCurveBlockVisibility();
        this.syncDevOrientationPanel();
    }

    _lookAtDevGuideAvatar(id) {
        this._selectDevGuideAvatar(id);
        const s = this.viewer ? this.viewer.getSceneAvatarSettings(id) : null;
        if (!s || !this.viewer) return;
        this.viewer.setLookAt(s.pitch, s.yaw);
        this.syncDevOrientationPanel();
    }

    toggleDevModelPlaceMode() {
        this.setDevModelPlaceMode(!this._devModelPlaceMode);
    }

    setDevModelPlaceMode(on) {
        this._devModelPlaceMode = !!on;
        const overlay = document.getElementById('dev-model-place-overlay');
        const btn = document.getElementById('dev-model-place-mode');
        if (overlay) overlay.hidden = !this._devModelPlaceMode;
        if (btn) btn.classList.toggle('is-active', this._devModelPlaceMode);
        if (this._devModelPlaceMode) {
            window.addEventListener('pointerdown', this._onDevModelPlaceClick, true);
            window.addEventListener('keydown', this._onDevModelPlaceKey, true);
        } else {
            window.removeEventListener('pointerdown', this._onDevModelPlaceClick, true);
            window.removeEventListener('keydown', this._onDevModelPlaceKey, true);
        }
    }

    reloadSelectedModelAvatar() {
        const id = this.getSelectedModelHotspotId();
        if (!id || !this.hotspots || !this.viewer) return;
        const h = this.hotspots.getHotspotById(id);
        if (!h) return;
        // Drop existing mesh then recreate from current hotspot data
        const settings = this.viewer.getSceneAvatarSettings(id);
        if (settings && this.viewer._sceneAvatars) {
            const idx = this.viewer._sceneAvatars.findIndex((a) => a.id === id);
            if (idx >= 0) {
                const entry = this.viewer._sceneAvatars[idx];
                if (entry.mixer) {
                    try { entry.mixer.stopAllAction(); } catch (e) { /* ignore */ }
                }
                if (entry.mesh && entry.mesh.parent) entry.mesh.parent.remove(entry.mesh);
                this.viewer._sceneAvatars.splice(idx, 1);
            }
        }
        this.viewer.addSceneAvatar({ ...h });
        if (typeof this._applySceneAvatarImage === 'function') this._applySceneAvatarImage();
        this.playTone(520, 'sine', 0.1);
    }

    getFrameLookTargetId() {
        if (!this.viewer) return null;
        const selected = this.getSelectedModelHotspotId();
        if (typeof this.viewer.findFrameLookAvatarId === 'function') {
            return this.viewer.findFrameLookAvatarId(selected);
        }
        return selected;
    }

    applyDevFrameLook() {
        if (!this.viewer) return;
        const id = this.getFrameLookTargetId();
        if (!id) return;
        const metalEl = document.getElementById('dev-frame-metal');
        const roughEl = document.getElementById('dev-frame-rough');
        const emisEl = document.getElementById('dev-frame-emissive');
        const wrapEl = document.getElementById('dev-frame-wrap');
        const brightEl = document.getElementById('dev-poster-bright');
        const frameMetalness = metalEl ? Number(metalEl.value) / 100 : 0.72;
        const frameRoughness = roughEl ? Number(roughEl.value) / 100 : 0.42;
        const frameEmissive = emisEl ? Number(emisEl.value) / 100 : 0.34;
        const frameLightWrap = wrapEl ? Number(wrapEl.value) / 100 : 1.7;
        const posterBrightness = brightEl ? Number(brightEl.value) / 100 : 1.25;

        const setTxt = (elId, text) => {
            const el = document.getElementById(elId);
            if (el) el.textContent = text;
        };
        setTxt('dev-frame-metal-val', `${Math.round(frameMetalness * 100)}%`);
        setTxt('dev-frame-rough-val', `${Math.round(frameRoughness * 100)}%`);
        setTxt('dev-frame-emissive-val', `${Math.round(frameEmissive * 100)}%`);
        setTxt('dev-frame-wrap-val', `${Math.round(frameLightWrap * 100)}%`);
        setTxt('dev-poster-bright-val', `${Math.round(posterBrightness * 100)}%`);

        const ok = this.viewer.setSceneAvatarFrameLook(id, {
            frameMetalness, frameRoughness, frameEmissive, frameLightWrap, posterBrightness
        });
        if (!ok) return;
        // Keep model dropdown on the frame so Copy values matches what you tuned
        const modelSelect = document.getElementById('dev-model-select');
        if (modelSelect && modelSelect.value !== id) {
            const opt = Array.from(modelSelect.options || []).find((o) => o.value === id);
            if (opt) modelSelect.value = id;
        }
        this.persistAvatarFrameLook(id, {
            frameMetalness, frameRoughness, frameEmissive, frameLightWrap, posterBrightness
        });
        this.updateDevModelExport();
    }

    persistAvatarFrameLook(id, {
        frameMetalness, frameRoughness, frameEmissive, frameLightWrap, posterBrightness
    } = {}) {
        const scene = window.COURSE_DATA.scenes[this.currentSceneId];
        if (!scene || !scene.hotspots) return;
        const source = scene.hotspots.find((h) => h.id === id);
        const live = this.hotspots ? this.hotspots.getHotspotById(id) : null;
        [source, live].forEach((h) => {
            if (!h) return;
            if (typeof frameMetalness === 'number') h.frameMetalness = frameMetalness;
            if (typeof frameRoughness === 'number') h.frameRoughness = frameRoughness;
            if (typeof frameEmissive === 'number') h.frameEmissive = frameEmissive;
            if (typeof frameLightWrap === 'number') h.frameLightWrap = frameLightWrap;
            if (typeof posterBrightness === 'number') h.posterBrightness = posterBrightness;
        });
    }

    loadFrameLookIntoDevSliders() {
        const id = this.getSelectedModelHotspotId();
        const h = id && this.hotspots ? this.hotspots.getHotspotById(id) : null;
        const s = id && this.viewer ? this.viewer.getSceneAvatarSettings(id) : null;
        const pick = (key, fallback) => {
            if (s && typeof s[key] === 'number') return s[key];
            if (h && typeof h[key] === 'number') return h[key];
            return fallback;
        };
        const metal = pick('frameMetalness', 0.72);
        const rough = pick('frameRoughness', 0.42);
        const emis = pick('frameEmissive', 0.34);
        const wrap = pick('frameLightWrap', 1.7);
        const bright = pick('posterBrightness', 1.25);
        const metalEl = document.getElementById('dev-frame-metal');
        const roughEl = document.getElementById('dev-frame-rough');
        const emisEl = document.getElementById('dev-frame-emissive');
        const wrapEl = document.getElementById('dev-frame-wrap');
        const brightEl = document.getElementById('dev-poster-bright');
        if (metalEl) metalEl.value = String(Math.round(metal * 100));
        if (roughEl) roughEl.value = String(Math.round(rough * 100));
        if (emisEl) emisEl.value = String(Math.round(emis * 100));
        if (wrapEl) wrapEl.value = String(Math.round(wrap * 100));
        if (brightEl) brightEl.value = String(Math.round(bright * 100));
        const setTxt = (elId, text) => {
            const el = document.getElementById(elId);
            if (el) el.textContent = text;
        };
        setTxt('dev-frame-metal-val', `${Math.round(metal * 100)}%`);
        setTxt('dev-frame-rough-val', `${Math.round(rough * 100)}%`);
        setTxt('dev-frame-emissive-val', `${Math.round(emis * 100)}%`);
        setTxt('dev-frame-wrap-val', `${Math.round(wrap * 100)}%`);
        setTxt('dev-poster-bright-val', `${Math.round(bright * 100)}%`);
    }

    updateDevModelExport() {
        const pre = document.getElementById('dev-model-export');
        if (!pre) return;
        const id = this.getSelectedModelHotspotId();
        const h = id && this.hotspots ? this.hotspots.getHotspotById(id) : null;
        const s = id && this.viewer ? this.viewer.getSceneAvatarSettings(id) : null;
        if (!h && !s) {
            pre.textContent = 'model: —';
            return;
        }
        const pitch = (s && s.pitch) ?? h.pitch;
        const yaw = (s && s.yaw) ?? h.yaw;
        const radius = (s && s.radius) ?? h.radius ?? 345;
        const offsetX = (s && s.offsetX) ?? h.offsetX ?? 0;
        const offsetY = (s && s.offsetY) ?? h.offsetY ?? 0;
        const worldHeight = (s && s.worldHeight) ?? h.worldHeight ?? 162;
        const worldWidth = (s && s.worldWidth) ?? h.worldWidth ?? Math.round(worldHeight * 0.35);
        const modelScale = (s && s.modelScale) ?? h.modelScale ?? 1;
        const worldRotX = (s && s.worldRotX) ?? h.worldRotX ?? 0;
        const worldRot = (s && s.worldRot) ?? h.worldRot ?? 0;
        const worldRotZ = (s && s.worldRotZ) ?? h.worldRotZ ?? 0;
        const frameMetalness = (s && s.frameMetalness) ?? h.frameMetalness ?? 0.72;
        const frameRoughness = (s && s.frameRoughness) ?? h.frameRoughness ?? 0.42;
        const frameEmissive = (s && s.frameEmissive) ?? h.frameEmissive ?? 0.34;
        const frameLightWrap = (s && s.frameLightWrap) ?? h.frameLightWrap ?? 1.7;
        const posterBrightness = (s && s.posterBrightness) ?? h.posterBrightness ?? 1.25;
        const tipP = this.tipPlacement || {};
        const curveCut = typeof tipP.curveCut === 'number'
            ? tipP.curveCut
            : ((s && typeof s.curveCut === 'number') ? s.curveCut : (h && typeof h.curveCut === 'number' ? h.curveCut : null));
        const curveSoft = typeof tipP.curveSoft === 'number'
            ? tipP.curveSoft
            : ((s && typeof s.curveSoft === 'number') ? s.curveSoft : (h && typeof h.curveSoft === 'number' ? h.curveSoft : null));
        const curveRadius = typeof tipP.curveRadius === 'number'
            ? tipP.curveRadius
            : ((s && typeof s.curveRadius === 'number') ? s.curveRadius : (h && typeof h.curveRadius === 'number' ? h.curveRadius : null));
        let text =
            `id: ${id}\n` +
            `model: "${h && h.model ? h.model : ''}"\n` +
            `pitch: ${Math.round(pitch * 10) / 10}\n` +
            `yaw: ${Math.round(yaw * 10) / 10}\n` +
            `radius: ${Math.round(radius)}\n` +
            `offsetX: ${Math.round(offsetX)}\n` +
            `offsetY: ${Math.round(offsetY)}\n` +
            `worldHeight: ${Math.round(worldHeight)}\n` +
            `worldWidth: ${Math.round(worldWidth)}\n` +
            `modelScale: ${Math.round(modelScale * 100) / 100}\n` +
            `worldRotX: ${Math.round(worldRotX)}\n` +
            `worldRot: ${Math.round(worldRot)}\n` +
            `worldRotZ: ${Math.round(worldRotZ)}\n` +
            `frameMetalness: ${Math.round(frameMetalness * 100) / 100}\n` +
            `frameRoughness: ${Math.round(frameRoughness * 100) / 100}\n` +
            `frameEmissive: ${Math.round(frameEmissive * 100) / 100}\n` +
            `frameLightWrap: ${Math.round(frameLightWrap * 100) / 100}\n` +
            `posterBrightness: ${Math.round(posterBrightness * 100) / 100}`;
        if (id === 'reception_guide_360' || curveCut != null || curveSoft != null || curveRadius != null) {
            text +=
                `\ncurveCut: ${Math.round(curveCut != null ? curveCut : 38)}\n` +
                `curveSoft: ${Math.round(curveSoft != null ? curveSoft : 55)}\n` +
                `curveRadius: ${Math.round(curveRadius != null ? curveRadius : 50)}`;
        }
        pre.textContent = text;
    }

    getNameTagHotspotId() {
        if (!this.hotspots) return null;
        const named = (this.hotspots.hotspots || []).find((x) => x.type === 'nametag');
        return named ? named.id : null;
    }

    refreshDevHotspotList() {
        const hotSelect = document.getElementById('dev-hotspot-select');
        if (!hotSelect || !this.hotspots) return;
        // Full course list so gated hotspots (e.g. Who We Are play) stay selectable in DEV
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        const courseList = (scene && scene.hotspots) || [];
        const live = this.hotspots.hotspots || [];
        const list = courseList.length
            ? courseList.map((h) => live.find((x) => x.id === h.id) || h)
            : live;
        const prev = hotSelect.value;
        hotSelect.innerHTML = '';

        if (!list.length) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = '(no hotspots in this scene)';
            hotSelect.appendChild(opt);
            hotSelect.disabled = true;
            return;
        }

        hotSelect.disabled = false;
        list.forEach((h) => {
            const opt = document.createElement('option');
            opt.value = h.id;
            const kind = h.type === 'avatar'
                ? (h.model ? '3D' : 'image')
                : h.type === 'nametag'
                    ? 'name'
                    : h.glue
                        ? 'tablet'
                        : (h.icon === 'monitor' || h.icon === 'ipad')
                            ? 'play'
                            : (h.type || 'hotspot');
            const hiddenTag = h.hidden ? ' (hidden)' : '';
            opt.textContent = `${h.label || h.id} [${kind}]${hiddenTag}`;
            hotSelect.appendChild(opt);
        });
        /* Auto-select the active (visible) hotspot for the current scene/step */
        const visible = list.filter((h) => !h.hidden);
        const prevVisible = prev && visible.some((h) => h.id === prev) ? prev : '';
        const firstVisible = visible.length ? visible[0].id : '';
        const play = list.find((h) => h.id === 'reception_right_video' && !h.hidden);
        const avatar = list.find((h) => h.type === 'avatar' && !h.hidden);
        const pick = prevVisible
            || firstVisible
            || (play && play.id)
            || (avatar && avatar.id)
            || (prev && list.some((h) => h.id === prev) ? prev : '')
            || (list[0] && list[0].id)
            || '';
        if (pick) hotSelect.value = pick;
        this.refreshDevModelList();
        this.loadSelectedHotspotIntoDevSliders();
        this.loadAvatarImageSettingsIntoDevSliders();
        this.loadNameTagSettingsIntoDevSliders();
        this.loadTabletLabelOffsetIntoDevSliders();
        this.loadArrowPromptGapIntoDevSliders();
        this.loadKioskPromptBoxIntoDevSliders();
        this.refreshDevScreenOverlayList();
        this.updateDevModelExport();
        this._syncDevAvatarPinDrag();
        this._syncDevSlideSelectToCurrent();
    }

    /** Keep Jump-to dropdown on the slide that matches the live scene/step. */
    _syncDevSlideSelectToCurrent() {
        const slides = this._devSlides || [];
        if (!slides.length) return;
        let idx = -1;
        const sceneId = this.currentSceneId;

        if (sceneId === 'level3') {
            const step = typeof this.level3Step === 'number' ? this.level3Step : 1;
            idx = slides.findIndex((s) => s.scene === 'level3'
                && s.gates
                && s.gates.level3Step === step);
            if (idx < 0 && step === 1) {
                idx = slides.findIndex((s) => s.id === 'level3_lobby');
            }
        } else if (sceneId === 'reception') {
            // Prefer exact flow-beat match so 26/27 never snap to card 04 (first reception slide)
            if (this.receptionLevel2Active) {
                const step = typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0;
                idx = slides.findIndex((s) => s.gates
                    && s.gates.level2 === true
                    && (typeof s.gates.level2Step === 'number' ? s.gates.level2Step : 0) === step);
            } else if (this.receptionEntranceRightArrived) {
                idx = slides.findIndex((s) => s.id === 'reception_entrance_right');
            } else if (this.receptionReturnFromVmv) {
                idx = slides.findIndex((s) => s.id === 'reception_return_back');
            } else if (this.receptionLiftAreaArrived) {
                idx = slides.findIndex((s) => s.id === 'reception_lift_vmv');
            } else if (this.receptionGuidesCorridorArrived) {
                idx = slides.findIndex((s) => s.id === 'reception_guides_corridor');
            } else if (this.receptionVmvEntryUnlocked && !this.receptionGuidesCorridorArrived) {
                idx = slides.findIndex((s) => s.id === 'reception_guides');
            } else if (this.receptionChroArrived) {
                idx = slides.findIndex((s) => s.id === 'reception_chro'
                    || s.id === 'reception_who_play');
            } else if (this.receptionChroUnlocked && !this.receptionChroArrived) {
                idx = slides.findIndex((s) => s.id === 'reception_chro_arrow');
            } else if (this.receptionLeftArrived) {
                idx = slides.findIndex((s) => s.id === 'reception_ceo');
            } else {
                idx = slides.findIndex((s) => s.id === 'reception_left_arrow');
            }
        } else {
            idx = slides.findIndex((s) => s.scene === sceneId && s.kind === 'scene'
                && (!s.gates || Object.keys(s.gates).length === 0));
            if (idx < 0) idx = slides.findIndex((s) => s.id === sceneId || s.scene === sceneId);
        }

        if (idx >= 0) {
            this._devSlideIndex = idx;
            this._updateDevSlideLabel();
        }
    }

    refreshDevScreenOverlayList() {
        const screenSelect = document.getElementById('dev-screen-select');
        if (!screenSelect || !this.viewer) return;
        const scene = window.COURSE_DATA.scenes[this.currentSceneId];
        const all = (scene && scene.screenOverlays) || [];
        // Only overlays visible on this slide/gates (hide TV when not on TV slide)
        const visibleIds = new Set(this._visibleScreenOverlays(scene).map((o) => o.id));
        const list = all.filter((o) => visibleIds.has(o.id));
        const prev = screenSelect.value;
        screenSelect.innerHTML = '';

        if (!list.length) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = '(no overlay on this slide)';
            screenSelect.appendChild(opt);
            screenSelect.disabled = true;
            return;
        }

        screenSelect.disabled = false;
        list.forEach((o) => {
            const opt = document.createElement('option');
            opt.value = o.id;
            opt.textContent = o.id;
            screenSelect.appendChild(opt);
        });
        if (prev && list.some((o) => o.id === prev)) {
            screenSelect.value = prev;
        }
        this.loadScreenOverlayIntoDevSliders();
    }

    setCornerDragMode(active) {
        this._cornerDragActive = !!active;
        const btn = document.getElementById('dev-toggle-corner-drag');
        if (btn) {
            btn.textContent = this._cornerDragActive
                ? 'Drag Corners on Screen: ON'
                : 'Drag Corners on Screen: OFF';
            btn.classList.toggle('is-active', this._cornerDragActive);
        }
        if (this._cornerDragActive) {
            this._ensureCornerDragLayer();
            if (this._cornerDragLayer) this._cornerDragLayer.style.display = 'block';
            this._startCornerDragLoop();
        } else {
            this._cornerDragKey = null;
            this._stopCornerDragLoop();
            if (this._cornerDragLayer) this._cornerDragLayer.style.display = 'none';
        }
    }

    _ensureCornerDragLayer() {
        if (this._cornerDragLayer) return this._cornerDragLayer;
        const layer = document.createElement('div');
        layer.id = 'dev-corner-drag-layer';
        layer.style.display = 'none';

        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        const poly = document.createElementNS(svgNS, 'polygon');
        poly.setAttribute('class', 'dev-corner-drag-poly');
        svg.appendChild(poly);
        layer.appendChild(svg);

        this._cornerDragPoly = poly;
        this._cornerDragPins = {};

        ['tl', 'tr', 'br', 'bl'].forEach((key) => {
            const pin = document.createElement('div');
            pin.className = 'dev-corner-drag-pin';
            pin.dataset.corner = key;
            pin.textContent = key.toUpperCase();
            pin.title = `Drag ${key.toUpperCase()} corner`;

            pin.addEventListener('pointerdown', (e) => {
                if (!this._cornerDragActive) return;
                e.preventDefault();
                e.stopPropagation();
                this._cornerDragKey = key;
                pin.classList.add('is-dragging');
                try { pin.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                const screenCorner = document.getElementById('dev-screen-corner');
                if (screenCorner && screenCorner.value !== key) {
                    screenCorner.value = key;
                    this.loadScreenOverlayIntoDevSliders();
                }
                this._updateCornerDragHandles();
            });

            pin.addEventListener('pointermove', (e) => {
                if (this._cornerDragKey !== key || !this.viewer) return;
                e.preventDefault();
                e.stopPropagation();
                const screenSelect = document.getElementById('dev-screen-select');
                const id = screenSelect && screenSelect.value;
                if (!id) return;
                const coords = this.viewer.screenToPitchYaw(e.clientX, e.clientY);
                if (!coords) return;
                this.viewer.setScreenOverlayCorner(id, key, coords.pitch, coords.yaw);
                this.persistScreenOverlaySettings(id);
                if (id === 'who_we_are_tv' || id === 'who_we_are_tv_57d') {
                    this._refreshWhoWeAreHtmlConfig(id);
                }
                if (id === 'vmv_board_tv' || id === 'vmv_board_tv_corridor' || id === 'vmv_board_tv_57d') {
                    this._refreshVmvHtmlConfig(id);
                }
                this.loadScreenOverlayIntoDevSliders();
                this.updateDevOrientationReadout();
                this._updateCornerDragHandles();
            });

            const endDrag = (e) => {
                if (this._cornerDragKey !== key) return;
                if (e) e.stopPropagation();
                this._cornerDragKey = null;
                pin.classList.remove('is-dragging');
                try { if (e) pin.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                this._updateCornerDragHandles();
            };
            pin.addEventListener('pointerup', endDrag);
            pin.addEventListener('pointercancel', endDrag);

            layer.appendChild(pin);
            this._cornerDragPins[key] = pin;
        });

        document.body.appendChild(layer);
        this._cornerDragLayer = layer;
        return layer;
    }

    _startCornerDragLoop() {
        if (this._cornerDragRaf) return;
        const tick = () => {
            if (!this._cornerDragActive) {
                this._cornerDragRaf = null;
                return;
            }
            this._updateCornerDragHandles();
            this._cornerDragRaf = requestAnimationFrame(tick);
        };
        this._cornerDragRaf = requestAnimationFrame(tick);
    }

    _stopCornerDragLoop() {
        if (this._cornerDragRaf) {
            cancelAnimationFrame(this._cornerDragRaf);
            this._cornerDragRaf = null;
        }
    }

    _updateCornerDragHandles() {
        if (!this._cornerDragActive || !this._cornerDragLayer || !this.viewer) return;
        const screenSelect = document.getElementById('dev-screen-select');
        const screenCorner = document.getElementById('dev-screen-corner');
        const id = screenSelect && screenSelect.value;
        if (!id) {
            this._cornerDragLayer.style.display = 'none';
            return;
        }
        const live = this.viewer.getScreenOverlaySettings(id);
        if (!live || !live.corners) {
            this._cornerDragLayer.style.display = 'none';
            return;
        }
        this._cornerDragLayer.style.display = 'block';
        const selectedKey = screenCorner ? (screenCorner.value || 'tl') : 'tl';
        const rect = this.viewer.renderer && this.viewer.renderer.domElement
            ? this.viewer.renderer.domElement.getBoundingClientRect()
            : { left: 0, top: 0 };
        const pts = [];
        let allVisible = true;
        ['tl', 'tr', 'br', 'bl'].forEach((key) => {
            const c = live.corners[key];
            const pin = this._cornerDragPins && this._cornerDragPins[key];
            if (!c || !pin) return;
            const proj = this.viewer.projectToScreen(c.pitch, c.yaw);
            if (!proj || !proj.visible) {
                pin.style.display = 'none';
                allVisible = false;
                return;
            }
            const x = rect.left + proj.x;
            const y = rect.top + proj.y;
            pin.style.display = 'flex';
            pin.style.left = `${x}px`;
            pin.style.top = `${y}px`;
            pin.classList.toggle('is-selected', key === selectedKey && this._cornerDragKey !== key);
            pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        });
        if (this._cornerDragPoly) {
            this._cornerDragPoly.setAttribute('points', allVisible && pts.length === 4 ? pts.join(' ') : '');
        }
    }

    loadScreenOverlayIntoDevSliders() {
        const screenSelect = document.getElementById('dev-screen-select');
        const screenPosPitch = document.getElementById('dev-screen-pos-pitch');
        const screenPosYaw = document.getElementById('dev-screen-pos-yaw');
        const screenCorner = document.getElementById('dev-screen-corner');
        const screenPitch = document.getElementById('dev-screen-pitch');
        const screenYaw = document.getElementById('dev-screen-yaw');
        const screenRadius = document.getElementById('dev-screen-radius');
        const screenRot = document.getElementById('dev-screen-rot');
        const screenTiltTop = document.getElementById('dev-screen-tilt-top');
        const screenTiltBottom = document.getElementById('dev-screen-tilt-bottom');
        if (!screenSelect || !screenSelect.value || !screenCorner || !screenPitch || !screenYaw) return;

        const live = this.viewer.getScreenOverlaySettings(screenSelect.value);
        if (!live) return;
        const center = this.viewer.getScreenOverlayCenter(screenSelect.value);
        if (center) {
            if (screenPosPitch) screenPosPitch.value = String(center.pitch);
            if (screenPosYaw) screenPosYaw.value = String(center.yaw);
            const ppVal = document.getElementById('dev-screen-pos-pitch-val');
            const pyVal = document.getElementById('dev-screen-pos-yaw-val');
            if (ppVal) ppVal.textContent = `${center.pitch.toFixed(1)}°`;
            if (pyVal) pyVal.textContent = `${center.yaw.toFixed(1)}°`;
        }
        const corner = screenCorner.value || 'tl';
        const c = live.corners[corner] || { pitch: 0, yaw: 0 };
        const pitch = this._round1(c.pitch);
        const yaw = this._round1(((c.yaw % 360) + 360) % 360);
        const radius = this._round1(live.radius || 480);
        const rot = this._round1(typeof live.rot === 'number' ? live.rot : 0);
        const tiltTop = this._round1(typeof live.tiltTop === 'number' ? live.tiltTop : 0);
        const tiltBottom = this._round1(typeof live.tiltBottom === 'number' ? live.tiltBottom : 0);

        screenPitch.value = String(pitch);
        screenYaw.value = String(yaw);
        if (screenRadius) screenRadius.value = String(radius);
        if (screenRot) screenRot.value = String(rot);
        if (screenTiltTop) screenTiltTop.value = String(tiltTop);
        if (screenTiltBottom) screenTiltBottom.value = String(tiltBottom);

        const pVal = document.getElementById('dev-screen-pitch-val');
        const yVal = document.getElementById('dev-screen-yaw-val');
        const rVal = document.getElementById('dev-screen-radius-val');
        const rotVal = document.getElementById('dev-screen-rot-val');
        const tiltTopVal = document.getElementById('dev-screen-tilt-top-val');
        const tiltBottomVal = document.getElementById('dev-screen-tilt-bottom-val');
        if (pVal) pVal.textContent = `${pitch.toFixed(1)}°`;
        if (yVal) yVal.textContent = `${yaw.toFixed(1)}°`;
        if (rVal) rVal.textContent = radius.toFixed(1);
        if (rotVal) rotVal.textContent = `${rot.toFixed(1)}°`;
        if (tiltTopVal) tiltTopVal.textContent = `${tiltTop.toFixed(1)}°`;
        if (tiltBottomVal) tiltBottomVal.textContent = `${tiltBottom.toFixed(1)}°`;
    }

    loadSelectedHotspotIntoDevSliders() {
        const hotSelect = document.getElementById('dev-hotspot-select');
        const hotPitch = document.getElementById('dev-hot-pitch');
        const hotYaw = document.getElementById('dev-hot-yaw');
        if (!hotSelect || !hotSelect.value || !hotPitch || !hotYaw) return;
        const h = this.hotspots.getHotspotById(hotSelect.value);
        if (!h) return;
        const yaw = ((Math.round(h.yaw) % 360) + 360) % 360;
        hotPitch.value = String(Math.round(h.pitch));
        hotYaw.value = String(yaw);
        document.getElementById('dev-hot-pitch-val').textContent = `${Math.round(h.pitch)}°`;
        document.getElementById('dev-hot-yaw-val').textContent = `${yaw}°`;
        this.loadMapPlayScaleIntoDevSlider();
        this.loadTabletLabelOffsetIntoDevSliders();
        this.loadArrowPromptGapIntoDevSliders();
        this.loadKioskPromptBoxIntoDevSliders();
        this.loadHrPivotIntoDevSliders();
    }

    /** 57_D last-screen play icons — shared overall size slider. */
    loadMapPlayScaleIntoDevSlider() {
        const scaleEl = document.getElementById('dev-map-play-scale');
        const sVal = document.getElementById('dev-map-play-scale-val');
        if (!scaleEl) return;
        const ids = ['map_ceo_play', 'map_chro_play', 'map_who_play', 'map_vmv_play'];
        let scale = 1;
        for (let i = 0; i < ids.length; i++) {
            const live = this.hotspots ? this.hotspots.getHotspotById(ids[i]) : null;
            if (live && typeof live.scale === 'number' && Number.isFinite(live.scale)) {
                scale = live.scale;
                break;
            }
        }
        scaleEl.value = String(Math.round(scale * 100));
        if (sVal) sVal.textContent = `${Math.round(scale * 100)}%`;
    }

    persistMapPlayScale(scale) {
        if (typeof scale !== 'number' || !Number.isFinite(scale)) return;
        const next = Math.max(0.25, Math.min(2.5, scale));
        const ids = ['map_ceo_play', 'map_chro_play', 'map_who_play', 'map_vmv_play'];
        const scenes = window.COURSE_DATA && window.COURSE_DATA.scenes;
        Object.keys(scenes || {}).forEach((sceneId) => {
            const list = scenes[sceneId] && scenes[sceneId].hotspots;
            if (!Array.isArray(list)) return;
            list.forEach((h) => {
                if (h && ids.includes(h.id)) h.scale = next;
            });
        });
    }

    loadHrPivotIntoDevSliders() {
        const hrScaleEl = document.getElementById('dev-hr-scale');
        const hrRadiusEl = document.getElementById('dev-hr-radius');
        const hrSpacingEl = document.getElementById('dev-hr-spacing');
        const hrLinkSpacingEl = document.getElementById('dev-hr-link-spacing');
        const hrPivotEl = document.getElementById('dev-hr-pivot');
        const hrRotXEl = document.getElementById('dev-hr-rotx');
        const hrRotYEl = document.getElementById('dev-hr-roty');
        const hrRotZEl = document.getElementById('dev-hr-rotz');
        const sVal = document.getElementById('dev-hr-scale-val');
        const rVal = document.getElementById('dev-hr-radius-val');
        const spVal = document.getElementById('dev-hr-spacing-val');
        const lspVal = document.getElementById('dev-hr-link-spacing-val');
        if (!hrPivotEl && !hrRotYEl && !hrScaleEl) return;
        const live = this.hotspots ? this.hotspots.getHotspotById('level3_hr_services') : null;
        const src = window.COURSE_DATA && window.COURSE_DATA.scenes.level3
            && (window.COURSE_DATA.scenes.level3.hotspots || [])
                .find((h) => h.id === 'level3_hr_services');
        const h = live || src;
        const onL3 = this.currentSceneId === 'level3';
        const canEdit = onL3 && !!h;
        [
            hrScaleEl, hrRadiusEl, hrSpacingEl, hrLinkSpacingEl,
            hrPivotEl, hrRotXEl, hrRotYEl, hrRotZEl
        ].forEach((el) => {
            if (el) el.disabled = !canEdit;
        });
        const scale = h && typeof h.scale === 'number' ? h.scale : 1;
        const radius = h && typeof h.radius === 'number' ? h.radius : 370;
        const spacing = h && typeof h.hrSpacing === 'number' ? h.hrSpacing : 10;
        const linkSpacing = h && typeof h.hrLinkSpacing === 'number' ? h.hrLinkSpacing : 6;
        const pivot = h && h.hrPivot === 'top' ? 'top' : 'center';
        const rotX = h && typeof h.rotX === 'number' ? h.rotX : 0;
        const rotY = h && typeof h.rotY === 'number'
            ? h.rotY
            : (h && typeof h.rot === 'number' ? h.rot : 0);
        const rotZ = h && typeof h.rotZ === 'number' ? h.rotZ : 0;
        if (hrScaleEl) hrScaleEl.value = String(Math.round(scale * 100));
        if (hrRadiusEl) hrRadiusEl.value = String(Math.round(radius));
        if (hrSpacingEl) hrSpacingEl.value = String(Math.round(spacing));
        if (hrLinkSpacingEl) hrLinkSpacingEl.value = String(Math.round(linkSpacing));
        if (sVal) sVal.textContent = `${Math.round(scale * 100)}%`;
        if (rVal) rVal.textContent = String(Math.round(radius));
        if (spVal) spVal.textContent = `${Math.round(spacing)}px`;
        if (lspVal) lspVal.textContent = `${Math.round(linkSpacing)}px`;
        if (hrPivotEl) hrPivotEl.value = pivot;
        if (hrRotXEl) hrRotXEl.value = String(rotX);
        if (hrRotYEl) hrRotYEl.value = String(rotY);
        if (hrRotZEl) hrRotZEl.value = String(rotZ);
        const setRotLabel = (id, n) => {
            const el = document.getElementById(id);
            if (el) el.textContent = `${Math.round(n * 10) / 10}°`;
        };
        setRotLabel('dev-hr-rotx-val', rotX);
        setRotLabel('dev-hr-roty-val', rotY);
        setRotLabel('dev-hr-rotz-val', rotZ);
    }

    persistHrPivot(id, {
        hrPivot, rotX, rotY, rotZ, rot, scale, radius, hrSpacing, hrLinkSpacing
    } = {}) {
        const scene = window.COURSE_DATA.scenes[this.currentSceneId]
            || (window.COURSE_DATA.scenes && window.COURSE_DATA.scenes.level3);
        if (!scene || !scene.hotspots) return;
        const source = scene.hotspots.find((h) => h.id === id);
        const live = this.hotspots ? this.hotspots.getHotspotById(id) : null;
        const spinY = typeof rotY === 'number' ? rotY : rot;
        [source, live].forEach((h) => {
            if (!h || h.icon !== 'hrPill') return;
            if (hrPivot === 'top' || hrPivot === 'center') h.hrPivot = hrPivot;
            if (typeof rotX === 'number' && Number.isFinite(rotX)) h.rotX = rotX;
            if (typeof spinY === 'number' && Number.isFinite(spinY)) {
                h.rotY = spinY;
                h.rot = spinY;
            }
            if (typeof rotZ === 'number' && Number.isFinite(rotZ)) h.rotZ = rotZ;
            if (typeof scale === 'number' && Number.isFinite(scale)) h.scale = scale;
            if (typeof radius === 'number' && Number.isFinite(radius)) h.radius = radius;
            if (typeof hrSpacing === 'number' && Number.isFinite(hrSpacing)) {
                h.hrSpacing = hrSpacing;
            }
            if (typeof hrLinkSpacing === 'number' && Number.isFinite(hrLinkSpacing)) {
                h.hrLinkSpacing = hrLinkSpacing;
            }
        });
    }

    loadArrowPromptGapIntoDevSliders() {
        const hotSelect = document.getElementById('dev-hotspot-select');
        const promptGap = document.getElementById('dev-prompt-gap');
        const arrowScaleEl = document.getElementById('dev-arrow-scale');
        const arrowYawEl = document.getElementById('dev-arrow-yaw');
        const arrowCountEl = document.getElementById('dev-arrow-count');
        const arrowCurveEl = document.getElementById('dev-arrow-curve');
        const arrowSpacingEl = document.getElementById('dev-arrow-spacing');
        const gVal = document.getElementById('dev-prompt-gap-val');
        const sVal = document.getElementById('dev-arrow-scale-val');
        const yVal = document.getElementById('dev-arrow-yaw-val');
        const cVal = document.getElementById('dev-arrow-count-val');
        const uVal = document.getElementById('dev-arrow-curve-val');
        const spVal = document.getElementById('dev-arrow-spacing-val');
        if (!promptGap && !arrowScaleEl && !arrowYawEl && !arrowCountEl) return;

        const h = hotSelect && hotSelect.value && this.hotspots
            ? this.hotspots.getHotspotById(hotSelect.value)
            : null;
        const isArrowPortal = !!(h && h.type === 'portal' && !(h.glue && h.image) && !h.hideArrow);
        const isCurveV2 = !!(isArrowPortal && h.arrowVersion === 'v2');
        if (promptGap) promptGap.disabled = !isArrowPortal;
        if (arrowScaleEl) arrowScaleEl.disabled = !isArrowPortal;
        if (arrowYawEl) arrowYawEl.disabled = !isArrowPortal;
        if (arrowCountEl) arrowCountEl.disabled = !isCurveV2;
        if (arrowCurveEl) arrowCurveEl.disabled = !isCurveV2;
        if (arrowSpacingEl) arrowSpacingEl.disabled = !isCurveV2;

        const promptOffsetY = isArrowPortal && typeof h.promptOffsetY === 'number' ? h.promptOffsetY : 6;
        const arrowScale = isArrowPortal && typeof h.arrowScale === 'number' ? h.arrowScale : 1;
        const arrowYaw = isArrowPortal && typeof h.arrowYaw === 'number' ? h.arrowYaw : 0;
        const arrowCount = isCurveV2 && typeof h.arrowCount === 'number' ? h.arrowCount : 6;
        const arrowCurve = isCurveV2 && typeof h.arrowCurve === 'number' ? h.arrowCurve : 100;
        const arrowSpacing = isCurveV2 && typeof h.arrowSpacing === 'number' ? h.arrowSpacing : 1;
        if (promptGap) promptGap.value = String(Math.round(promptOffsetY));
        if (arrowScaleEl) arrowScaleEl.value = String(Math.round(arrowScale * 100));
        if (arrowYawEl) arrowYawEl.value = String(Math.round(arrowYaw));
        if (arrowCountEl) arrowCountEl.value = String(Math.round(arrowCount));
        if (arrowCurveEl) arrowCurveEl.value = String(Math.round(arrowCurve));
        if (arrowSpacingEl) arrowSpacingEl.value = String(arrowSpacing);
        if (gVal) gVal.textContent = `${Math.round(promptOffsetY)}px`;
        if (sVal) sVal.textContent = `${Math.round(arrowScale * 100)}%`;
        if (yVal) yVal.textContent = `${Math.round(arrowYaw)}°`;
        if (cVal) cVal.textContent = String(Math.round(arrowCount));
        if (uVal) uVal.textContent = `${Math.round(arrowCurve)}%`;
        if (spVal) spVal.textContent = Number(arrowSpacing).toFixed(2);
    }

    loadKioskPromptBoxIntoDevSliders() {
        const hotSelect = document.getElementById('dev-hotspot-select');
        const promptX = document.getElementById('dev-kiosk-prompt-x');
        const promptY = document.getElementById('dev-kiosk-prompt-y');
        const xVal = document.getElementById('dev-kiosk-prompt-x-val');
        const yVal = document.getElementById('dev-kiosk-prompt-y-val');
        if (!promptX || !promptY) return;

        const h = hotSelect && hotSelect.value && this.hotspots
            ? this.hotspots.getHotspotById(hotSelect.value)
            : null;
        const isKiosk = !!(h && h.type === 'portal' && h.glue && h.image);
        promptX.disabled = !isKiosk;
        promptY.disabled = !isKiosk;

        const promptOffsetX = isKiosk && typeof h.promptOffsetX === 'number' ? h.promptOffsetX : 0;
        const promptOffsetY = isKiosk && typeof h.promptOffsetY === 'number' ? h.promptOffsetY : 0;
        promptX.value = String(Math.round(promptOffsetX));
        promptY.value = String(Math.round(promptOffsetY));
        if (xVal) xVal.textContent = `${Math.round(promptOffsetX)}px`;
        if (yVal) yVal.textContent = `${Math.round(promptOffsetY)}px`;
    }

    loadTabletLabelOffsetIntoDevSliders() {
        const hotSelect = document.getElementById('dev-hotspot-select');
        const labelY = document.getElementById('dev-label-y');
        const labelX = document.getElementById('dev-label-x');
        const playY = document.getElementById('dev-play-y');
        const promptWidthEl = document.getElementById('dev-prompt-width');
        const yVal = document.getElementById('dev-label-y-val');
        const xVal = document.getElementById('dev-label-x-val');
        const pVal = document.getElementById('dev-play-y-val');
        const wVal = document.getElementById('dev-prompt-width-val');
        if (!labelY || !labelX) return;

        const h = hotSelect && hotSelect.value && this.hotspots
            ? this.hotspots.getHotspotById(hotSelect.value)
            : null;
        const isTablet = !!(h && (h.icon === 'monitor' || h.icon === 'ipad'));
        labelY.disabled = !isTablet;
        labelX.disabled = !isTablet;
        if (playY) playY.disabled = !isTablet;
        if (promptWidthEl) promptWidthEl.disabled = !isTablet;

        const labelOffsetY = isTablet && typeof h.labelOffsetY === 'number' ? h.labelOffsetY : -36;
        const labelOffsetX = isTablet && typeof h.labelOffsetX === 'number' ? h.labelOffsetX : 0;
        const playOffsetY = isTablet && typeof h.playOffsetY === 'number' ? h.playOffsetY : -48;
        const promptWidth = isTablet && typeof h.promptWidth === 'number' ? h.promptWidth : 160;
        labelY.value = String(Math.round(labelOffsetY));
        labelX.value = String(Math.round(labelOffsetX));
        if (playY) playY.value = String(Math.round(playOffsetY));
        if (promptWidthEl) promptWidthEl.value = String(Math.round(promptWidth));
        if (yVal) yVal.textContent = `${Math.round(labelOffsetY)}px`;
        if (xVal) xVal.textContent = `${Math.round(labelOffsetX)}px`;
        if (pVal) pVal.textContent = `${Math.round(playOffsetY)}px`;
        if (wVal) wVal.textContent = `${Math.round(promptWidth)}px`;
    }

    loadAvatarImageSettingsIntoDevSliders() {
        const id = this.getSelectedModelHotspotId();
        const pitchEl = document.getElementById('dev-model-pitch');
        const yawEl = document.getElementById('dev-model-yaw');
        const heightEl = document.getElementById('dev-avatar-height');
        const widthEl = document.getElementById('dev-avatar-width');
        const radiusEl = document.getElementById('dev-avatar-radius');
        const offsetXEl = document.getElementById('dev-avatar-offset-x');
        const offsetEl = document.getElementById('dev-avatar-offset-y');
        const rotEl = document.getElementById('dev-avatar-rot');
        const rotXEl = document.getElementById('dev-avatar-rot-x');
        const rotZEl = document.getElementById('dev-avatar-rot-z');
        const scaleEl = document.getElementById('dev-avatar-scale');
        if (!radiusEl) return;

        const h = id && this.hotspots ? this.hotspots.getHotspotById(id) : null;
        const live = id && this.viewer ? this.viewer.getSceneAvatarSettings(id) : null;
        const pick = (key, fallback) => {
            if (live && typeof live[key] === 'number') return live[key];
            if (h && typeof h[key] === 'number') return h[key];
            return fallback;
        };

        const pitch = pick('pitch', (h && h.pitch) || -28);
        const yaw = ((pick('yaw', (h && h.yaw) || 118) % 360) + 360) % 360;
        const worldHeight = pick('worldHeight', (h && h.worldHeight) || 162);
        const worldWidth = pick('worldWidth', (h && h.worldWidth) || Math.round(worldHeight * 0.35));
        const radius = pick('radius', (h && h.radius) || 345);
        const offsetX = pick('offsetX', (h && h.offsetX) || 0);
        const offsetY = pick('offsetY', (h && h.offsetY) || 0);
        const worldRot = pick('worldRot', (h && h.worldRot) || 0);
        const worldRotX = pick('worldRotX', (h && h.worldRotX) || 0);
        const worldRotZ = pick('worldRotZ', (h && h.worldRotZ) || 0);
        const modelScale = pick('modelScale', (h && h.modelScale) || 1);

        if (pitchEl) pitchEl.value = String(pitch);
        if (yawEl) yawEl.value = String(yaw);
        if (heightEl) heightEl.value = String(Math.round(worldHeight));
        if (widthEl) widthEl.value = String(Math.round(worldWidth));
        radiusEl.value = String(Math.round(radius));
        if (offsetXEl) offsetXEl.value = String(Math.round(offsetX));
        if (offsetEl) offsetEl.value = String(Math.round(offsetY));
        if (rotEl) rotEl.value = String(Math.round(worldRot));
        if (rotXEl) rotXEl.value = String(Math.round(worldRotX));
        if (rotZEl) rotZEl.value = String(Math.round(worldRotZ));
        if (scaleEl) scaleEl.value = String(Math.round(modelScale * 100));

        const setTxt = (elId, text) => {
            const el = document.getElementById(elId);
            if (el) el.textContent = text;
        };
        setTxt('dev-model-pitch-val', `${Math.round(pitch * 10) / 10}°`);
        setTxt('dev-model-yaw-val', `${Math.round(yaw * 10) / 10}°`);
        setTxt('dev-avatar-height-val', String(Math.round(worldHeight)));
        setTxt('dev-avatar-width-val', String(Math.round(worldWidth)));
        setTxt('dev-avatar-radius-val', String(Math.round(radius)));
        setTxt('dev-avatar-offset-x-val', String(Math.round(offsetX)));
        setTxt('dev-avatar-offset-y-val', String(Math.round(offsetY)));
        setTxt('dev-avatar-rot-val', `${Math.round(worldRot)}°`);
        setTxt('dev-avatar-rot-x-val', `${Math.round(worldRotX)}°`);
        setTxt('dev-avatar-rot-z-val', `${Math.round(worldRotZ)}°`);
        setTxt('dev-avatar-scale-val', `${Math.round(modelScale * 100)}%`);
        this.loadFrameLookIntoDevSliders();
        this._syncDevGuideCurveBlockVisibility();
        this.updateDevModelExport();
    }

    loadNameTagSettingsIntoDevSliders() {
        const id = this.getNameTagHotspotId();
        const pitchEl = document.getElementById('dev-name-pitch');
        const yawEl = document.getElementById('dev-name-yaw');
        const rotEl = document.getElementById('dev-name-rot');
        if (!pitchEl || !yawEl) return;

        const h = id && this.hotspots ? this.hotspots.getHotspotById(id) : null;
        const pitch = (h && typeof h.pitch === 'number') ? h.pitch : -18;
        const yaw = ((Math.round((h && h.yaw) || 128) % 360) + 360) % 360;
        const rot = (h && typeof h.rot === 'number') ? h.rot : 0;

        pitchEl.value = String(Math.round(pitch));
        yawEl.value = String(yaw);
        if (rotEl) rotEl.value = String(Math.round(rot));
        const pVal = document.getElementById('dev-name-pitch-val');
        const yVal = document.getElementById('dev-name-yaw-val');
        const rVal = document.getElementById('dev-name-rot-val');
        if (pVal) pVal.textContent = `${Math.round(pitch)}°`;
        if (yVal) yVal.textContent = `${yaw}°`;
        if (rVal) rVal.textContent = `${Math.round(rot)}°`;
    }

    syncDevOrientationPanel(fromCameraOnly = false) {
        const sphereYaw = document.getElementById('dev-sphere-yaw');
        const camPitch = document.getElementById('dev-cam-pitch');
        const camYaw = document.getElementById('dev-cam-yaw');
        const camZoom = document.getElementById('dev-cam-zoom');
        if (!sphereYaw || !this.viewer || !this.devPanelOpen) return;

        const yawNorm = ((this.viewer.targetYaw % 360) + 360) % 360;
        if (!fromCameraOnly) {
            sphereYaw.value = String(Math.round(this.viewer.sphereRotationY || 0));
        }
        // Skip writing into a slider the user is actively scrubbing
        if (document.activeElement !== camPitch) {
            camPitch.value = String(Math.round(this.viewer.targetPitch));
        }
        if (document.activeElement !== camYaw) {
            camYaw.value = String(Math.round(yawNorm));
        }
        if (camZoom && document.activeElement !== camZoom) {
            const minFov = typeof this.viewer.minFov === 'number' ? this.viewer.minFov : 60;
            const maxFov = typeof this.viewer.maxFov === 'number' ? this.viewer.maxFov : 95;
            camZoom.min = String(minFov);
            camZoom.max = String(maxFov);
            const fov = typeof this.viewer.targetFov === 'number' ? this.viewer.targetFov : this.viewer.fov;
            camZoom.value = String(Math.round(fov * 2) / 2);
        }
        this.updateDevOrientationReadout();
    }

    updateDevOrientationReadout() {
        const o = this.viewer.getOrientation();
        const sceneId = this.currentSceneId || '—';
        const sphereVal = document.getElementById('dev-sphere-yaw-val');
        const pitchVal = document.getElementById('dev-cam-pitch-val');
        const yawVal = document.getElementById('dev-cam-yaw-val');
        const zoomVal = document.getElementById('dev-cam-zoom-val');
        const sceneLabel = document.getElementById('dev-scene-id');
        const pre = document.getElementById('dev-orientation-values');
        const hotspots = this.hotspots ? this.hotspots.exportHotspotCoords() : [];
        const fovRaw = typeof this.viewer.targetFov === 'number' ? this.viewer.targetFov : this.viewer.fov;
        const fov = Math.round((Number(fovRaw) || 95) * 10) / 10;

        if (sceneLabel) sceneLabel.textContent = `scene: ${sceneId}`;
        if (sphereVal) sphereVal.textContent = `${o.sphereYaw}°`;
        if (pitchVal) pitchVal.textContent = `${o.initialPitch}°`;
        if (yawVal) yawVal.textContent = `${o.initialYaw}°`;
        if (zoomVal) zoomVal.textContent = `${fov}°`;
        if (pre) {
            const courseScene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
            const courseHs = (id) => ((courseScene && courseScene.hotspots) || []).find((x) => x.id === id) || null;
            const hotLines = hotspots.length
                ? hotspots.map((h) => {
                    const live = this.hotspots.getHotspotById(h.id);
                    const src = courseHs(h.id);
                    if (live && live.type === 'avatar') {
                        const s = this.viewer.getSceneAvatarSettings(h.id) || {};
                        const scale = typeof s.modelScale === 'number' ? s.modelScale : (live.modelScale || 1);
                        const isFrame = !!(live.goldenFrame || (src && src.goldenFrame) || h.id === 'vmv_board_frame');
                        const frameBits = isFrame
                            ? (
                                `, frameMetalness ${Math.round(((s.frameMetalness ?? live.frameMetalness ?? src?.frameMetalness ?? 0.72) * 100)) / 100}` +
                                `, frameRoughness ${Math.round(((s.frameRoughness ?? live.frameRoughness ?? src?.frameRoughness ?? 0.42) * 100)) / 100}` +
                                `, frameEmissive ${Math.round(((s.frameEmissive ?? live.frameEmissive ?? src?.frameEmissive ?? 0.34) * 100)) / 100}` +
                                `, frameLightWrap ${Math.round(((s.frameLightWrap ?? live.frameLightWrap ?? src?.frameLightWrap ?? 1.7) * 100)) / 100}` +
                                `, posterBrightness ${Math.round(((s.posterBrightness ?? live.posterBrightness ?? src?.posterBrightness ?? 1.25) * 100)) / 100}`
                            )
                            : '';
                        return (
                            `  - ${h.id}: pitch ${s.pitch ?? h.pitch}, yaw ${s.yaw ?? h.yaw}` +
                            `, radius ${Math.round(s.radius || live.radius || 345)}` +
                            `, offsetX ${Math.round(typeof s.offsetX === 'number' ? s.offsetX : (live.offsetX || 0))}` +
                            `, offsetY ${Math.round(typeof s.offsetY === 'number' ? s.offsetY : (live.offsetY || 0))}` +
                            `, worldHeight ${Math.round(s.worldHeight || live.worldHeight || 162)}` +
                            `, modelScale ${Math.round(scale * 100) / 100}` +
                            `, worldRotX ${Math.round(typeof s.worldRotX === 'number' ? s.worldRotX : (live.worldRotX || 0))}` +
                            `, worldRot ${Math.round(typeof s.worldRot === 'number' ? s.worldRot : (live.worldRot || 0))}` +
                            `, worldRotZ ${Math.round(typeof s.worldRotZ === 'number' ? s.worldRotZ : (live.worldRotZ || 0))}` +
                            frameBits
                        );
                    }
                    if (live && live.glue) {
                        const s = this.viewer.getSceneAvatarSettings(h.id) || {};
                        return (
                            `  - ${h.id}: pitch ${h.pitch}, yaw ${h.yaw}` +
                            `, worldHeight ${Math.round(s.worldHeight || live.worldHeight || 95)}` +
                            `, worldWidth ${Math.round(s.worldWidth || live.worldWidth || 92)}` +
                            `, radius ${Math.round(s.radius || live.radius || 355)}` +
                            `, worldRot ${Math.round(typeof s.worldRot === 'number' ? s.worldRot : (live.worldRot || 0))}` +
                            `, playOffsetY ${Math.round(typeof live.playOffsetY === 'number' ? live.playOffsetY : -48)}` +
                            `, labelOffsetY ${Math.round(typeof live.labelOffsetY === 'number' ? live.labelOffsetY : -36)}` +
                            `, labelOffsetX ${Math.round(typeof live.labelOffsetX === 'number' ? live.labelOffsetX : 0)}`
                        );
                    }
                    if (live && live.type === 'nametag') {
                        return `  - ${h.id}: pitch ${h.pitch}, yaw ${h.yaw}, rot ${Math.round(live.rot || 0)}`;
                    }
                    if (live && (live.icon === 'monitor' || live.icon === 'ipad')) {
                        const monScale = typeof live.scale === 'number' ? live.scale : 1;
                        return (
                            `  - ${h.id}: pitch ${h.pitch}, yaw ${h.yaw}` +
                            `, scale ${Math.round(monScale * 100) / 100}` +
                            `, playOffsetY ${Math.round(typeof live.playOffsetY === 'number' ? live.playOffsetY : 0)}` +
                            `, promptWidth ${Math.round(typeof live.promptWidth === 'number' ? live.promptWidth : 160)}`
                        );
                    }
                    if (live && live.type === 'portal') {
                        const gap = typeof live.promptOffsetY === 'number' ? live.promptOffsetY : 6;
                        const ox = typeof live.promptOffsetX === 'number' ? live.promptOffsetX : 0;
                        const scale = typeof live.arrowScale === 'number' ? live.arrowScale : 1;
                        if (live.glue && live.image) {
                            return (
                                `  - ${h.id}: pitch ${h.pitch}, yaw ${h.yaw}` +
                                `, promptOffsetX ${Math.round(ox)}` +
                                `, promptOffsetY ${Math.round(gap)}` +
                                (live.flipX ? ', flipX true' : '')
                            );
                        }
                        const aYaw = typeof live.arrowYaw === 'number' ? live.arrowYaw : 0;
                        const aCount = typeof live.arrowCount === 'number' ? live.arrowCount : '';
                        const aCurve = typeof live.arrowCurve === 'number' ? live.arrowCurve : '';
                        const aSpacing = typeof live.arrowSpacing === 'number' ? live.arrowSpacing : '';
                        const lp = typeof live.lookPitch === 'number'
                            ? live.lookPitch
                            : (src && typeof src.lookPitch === 'number' ? src.lookPitch : null);
                        const ly = typeof live.lookYaw === 'number'
                            ? live.lookYaw
                            : (src && typeof src.lookYaw === 'number' ? src.lookYaw : null);
                        const lookBits = (typeof lp === 'number' && typeof ly === 'number')
                            ? `, lookPitch ${Math.round(lp)}, lookYaw ${Math.round(ly)}`
                            : '';
                        return (
                            `  - ${h.id}: pitch ${h.pitch}, yaw ${h.yaw}` +
                            `, promptOffsetY ${Math.round(gap)}` +
                            `, arrowScale ${Math.round(scale * 100) / 100}` +
                            `, arrowYaw ${Math.round(aYaw)}` +
                            (live.arrowVersion === 'v2'
                                ? `, arrowCount ${aCount || 6}, arrowCurve ${aCurve === '' ? 100 : aCurve}, arrowSpacing ${aSpacing === '' ? 1 : aSpacing}`
                                : '') +
                            lookBits
                        );
                    }
                    return `  - ${h.id}: pitch ${h.pitch}, yaw ${h.yaw}`;
                }).join('\n')
                : '  (none)';
            const screenSelect = document.getElementById('dev-screen-select');
            const screenId = screenSelect && screenSelect.value;
            const screenLive = screenId ? this.viewer.getScreenOverlaySettings(screenId) : null;
            const fmt1 = (n) => this._round1(n).toFixed(1);
            const screenLines = screenLive
                ? (
                    `screenOverlays:\n` +
                    `  - ${screenLive.id}: radius ${fmt1(screenLive.radius)}, rot ${fmt1(screenLive.rot || 0)}, tiltTop ${fmt1(screenLive.tiltTop || 0)}, tiltBottom ${fmt1(screenLive.tiltBottom || 0)}\n` +
                    `    tl: pitch ${fmt1(screenLive.corners.tl.pitch)}, yaw ${fmt1(screenLive.corners.tl.yaw)}\n` +
                    `    tr: pitch ${fmt1(screenLive.corners.tr.pitch)}, yaw ${fmt1(screenLive.corners.tr.yaw)}\n` +
                    `    br: pitch ${fmt1(screenLive.corners.br.pitch)}, yaw ${fmt1(screenLive.corners.br.yaw)}\n` +
                    `    bl: pitch ${fmt1(screenLive.corners.bl.pitch)}, yaw ${fmt1(screenLive.corners.bl.yaw)}\n`
                )
                : 'screenOverlays: (none)\n';
            const tip = this.tipPlacement || {
                left: 20, bottom: 29, width: 348, height: 440, tipWidth: 392, gap: -1
            };
            const gapCss = tip.gap < 0
                ? `gap: 0; /* tip margin-top: ${tip.gap}px */`
                : `gap: ${tip.gap}px;`;
            pre.textContent =
                `scene: ${sceneId}\n` +
                `sphereYaw: ${o.sphereYaw}\n` +
                `initialPitch: ${o.initialPitch}\n` +
                `initialYaw: ${o.initialYaw}\n` +
                `fov: ${fov}\n` +
                `hotspots:\n${hotLines}\n` +
                screenLines +
                `tipAvatar:\n` +
                `  left: ${tip.left}px\n` +
                `  bottom: ${tip.bottom}px\n` +
                `  width: ${tip.width}px\n` +
                `  height: ${tip.height}px\n` +
                `  tipWidth: ${tip.tipWidth}px\n` +
                `  gap: ${tip.gap}px\n` +
                `/* CSS snippet */\n` +
                `.reception-welcome-stack { left: ${tip.left}px; bottom: ${tip.bottom}px; ${gapCss} }\n` +
                `.reception-tip-avatar { width: ${tip.width}px; height: ${tip.height}px; }\n` +
                `.reception-welcome-tip { width: ${tip.tipWidth}px;${tip.gap < 0 ? ` margin-top: ${tip.gap}px;` : ''} }`;
            const pins = this.footprintPins || this._loadFootprintPins();
            const pinLines = Object.keys(this._footprintPinDefaults()).map((key) => {
                const p = pins[key];
                if (!p) return `  ${key}: (missing)`;
                if (this._isFootprintGlowPin(key)) {
                    const edges = this._footprintPinEdges(p);
                    return `  ${key}: { left: ${edges.left}, right: ${edges.right}, x: ${p.x}, y: ${p.y}, w: ${p.w}, h: ${p.h}, rot: ${p.rot || 0} }`;
                }
                return `  ${key}: { x: ${p.x}, y: ${p.y} }`;
            }).join('\n');
            pre.textContent += `\nfootprintPins:\n${pinLines}`;
        }
    }

    enterVR() {
        if (!navigator.xr) return;
        navigator.xr.requestSession('immersive-vr', {
            optionalFeatures: ['local-floor', 'bounded-floor']
        }).then((session) => {
            this.viewer.renderer.xr.setSession(session);
        }).catch((err) => {
            alert("Could not start WebXR VR session: " + err.message);
        });
    }

    _buildHotspotList(scene) {
        let hotspotList = scene.hotspots || [];
        if (scene.id === 'welcome') {
            hotspotList = hotspotList.map((h) => {
                if (h.id === 'enter_reception') {
                    return { ...h, hidden: !this.welcomePortalUnlocked };
                }
                return { ...h };
            });
        }
        if (scene.id === 'level3') {
            const step = typeof this.level3Step === 'number' ? this.level3Step : 1;
            const level3TourIds = {
                level3_follow_2: 1,
                level3_follow_3: 2,
                level3_leadership: 3,
                level3_follow_4: 3,
                level3_hr_services: 4
            };
            hotspotList = hotspotList.map((h) => {
                // DEV panel: show gated follow-arrows so they can be placed/tuned on the live 360
                const unlockForDev = !!this.devPanelOpen;
                if (h.id === 'level3_follow_4') {
                    return {
                        ...h,
                        hidden: step !== 3 || (!this.level3LeadershipDone && !unlockForDev)
                    };
                }
                if (h.id === 'level3_hr_services') {
                    // Same HR hub — on Toward HR (step 4); no separate 91_D screen
                    return {
                        ...h,
                        hidden: step !== 4,
                        hrExpanded: !!this.level3HrHubExpanded,
                        hrVisited: {
                            onboarding: this.level3HrVisited.has('onboarding'),
                            growing: this.level3HrVisited.has('growing'),
                            peopletech: this.level3HrVisited.has('peopletech')
                        }
                    };
                }
                if (h.id === 'level3_next_steps') {
                    // Same 85_D as HR — unlocks after HR; replaces follow-the-arrow
                    return {
                        ...h,
                        hidden: step !== 4 || (!this.level3HrDone && !unlockForDev)
                    };
                }
                if (Object.prototype.hasOwnProperty.call(level3TourIds, h.id)) {
                    return { ...h, hidden: level3TourIds[h.id] !== step };
                }
                return { ...h, hidden: true };
            });
            return hotspotList;
        }
        if (scene.id === 'reception') {
            // Level 2 — 57_D kiosk (step 0) or tour screens 18–22
            if (this.receptionLevel2Active) {
                const step = typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0;
                const level2TourIds = {
                    level2_follow_19: 18,
                    level2_follow_20: 19,
                    level2_who_we_are: 21,
                    level2_follow_22: 21,
                    level2_follow_23: 22,
                    level2_follow_24: 23,
                    level2_follow_25: 24,
                    level2_product_areas: 25
                };
                hotspotList = hotspotList.map((h) => {
                    // Map TV + select CTA (+ Tariq) only on Level 1 screen 17
                    if (h.id === 'level2_standee') {
                        return { ...h, hidden: true };
                    }
                    if (h.id === 'level2_kiosk') {
                        return { ...h, hidden: !this._isLevel1MapSelectScreen() };
                    }
                    // 24 Move to Work in Action (57_D map select) guide avatar
                    if (h.id === 'map_select_guide_360') {
                        return {
                            ...h,
                            halfBody: false,
                            hidden: !this._isLevel1MapSelectScreen()
                        };
                    }
                    // 57_D last — CEO / CHRO / Who / VMV play icons (in-place popups)
                    if (h.id === 'map_ceo_play'
                        || h.id === 'map_chro_play'
                        || h.id === 'map_who_play'
                        || h.id === 'map_vmv_play') {
                        return { ...h, hidden: !this._isLevel1MapSelectScreen() };
                    }
                    if (h.id === 'welcome_guide' || h.id === 'welcome_guide_name') {
                        const pitch = typeof h.level2Pitch === 'number' ? h.level2Pitch : h.pitch;
                        const yaw = typeof h.level2Yaw === 'number' ? h.level2Yaw : h.yaw;
                        return { ...h, pitch, yaw, hidden: !this._isLevel1MapSelectScreen() };
                    }
                    // After Product/Therapeutic close — Follow the arrow to Riyadh HQ
                    if (h.id === 'level2_follow_hq') {
                        return {
                            ...h,
                            hidden: step !== 25
                                || !this.receptionLevel2ProductDone
                                || !!this._activeTherapeuticArea
                                || document.body.classList.contains('is-level2-anatomy-open')
                        };
                    }
                    if (Object.prototype.hasOwnProperty.call(level2TourIds, h.id)) {
                        // Hide Product Areas + tour FAH while anatomy/therapeutic detail is open
                        const anatomyOpen = !!this._activeTherapeuticArea
                            || document.body.classList.contains('is-level2-anatomy-open');
                        return {
                            ...h,
                            hidden: level2TourIds[h.id] !== step || anatomyOpen
                        };
                    }
                    return { ...h, hidden: true };
                });
            } else {
            hotspotList = hotspotList.map((h) => {
                // CEO welcome only on left 65_D (before CHRO land)
                if (h.id === 'video_welcome') {
                    return {
                        ...h,
                        hidden: !this.receptionLeftArrived
                            || this.receptionChroArrived
                            || this.receptionRightArrived
                    };
                }
                // Follow the arrow → 60_D after CEO close
                if (h.id === 'video_chro_welcome') {
                    return {
                        ...h,
                        hidden: !this.receptionLeftArrived
                            || !this.receptionChroUnlocked
                            || this.receptionChroArrived
                            || this.receptionRightArrived
                    };
                }
                // CHRO play sits on CHRO TV before CHRO video finishes; Who We Are play replaces it after
                if (h.id === 'video_chro') {
                    return {
                        ...h,
                        hidden: !this.receptionChroArrived
                            || this.receptionRightUnlocked
                            || this.receptionRightArrived
                            || this.receptionGuidesCorridorArrived
                            || this.receptionLiftAreaArrived
                            || this.receptionEntranceRightArrived
                            || this.receptionReturnFromVmv
                            || this.receptionLevel2Active
                    };
                }
                // Left arrow first — Next to reception on left → 65_D
                if (h.id === 'enter_hq') {
                    return {
                        ...h,
                        hidden: this.receptionLeftArrived
                            || this.receptionChroArrived
                            || this.receptionRightArrived,
                        locked: false
                    };
                }
                if (h.id === 'reception_right_video') {
                    // Who We Are play — only on 60_D after CHRO land (never lobby / corridor)
                    return {
                        ...h,
                        hidden: !this.receptionRightUnlocked
                            || !this.receptionChroArrived
                            || this.receptionGuidesCorridorArrived
                            || this.receptionLiftAreaArrived
                            || this.receptionEntranceRightArrived
                            || this.receptionReturnFromVmv
                            || this.receptionLevel2Active
                    };
                }
                // Legacy right arrow removed — play hotspot is the Who We Are entry
                if (h.id === 'next_reception_right') {
                    return { ...h, hidden: true, locked: true };
                }
                // After Who We Are — arrow into guide-us corridor (0062)
                if (h.id === 'discover_what_guides') {
                    return {
                        ...h,
                        hidden: !this.receptionVmvEntryUnlocked
                            || this.receptionGuidesCorridorArrived
                            || this.receptionLiftAreaArrived
                            || this.receptionLiftUnlocked
                    };
                }
                // On 0062 — arrow into near-lift 360 (0063)
                if (h.id === 'near_lift_for_vmv') {
                    return {
                        ...h,
                        hidden: !this.receptionGuidesCorridorArrived
                            || this.receptionLiftAreaArrived
                            || this.receptionLiftUnlocked
                    };
                }
                // Near-lift — GLB photo frame retired (live HTML vmv_board_tv instead)
                if (h.id === 'vmv_board_frame') {
                    return {
                        ...h,
                        hidden: true
                    };
                }
                if (h.id === 'vision_mission_values') {
                    return {
                        ...h,
                        hidden: !this.receptionLiftAreaArrived || this.receptionLiftUnlocked
                    };
                }
                // After Values close/end — Return to the reception back → 0062
                if (h.id === 'follow_arrow_level2') {
                    return {
                        ...h,
                        hidden: !this.receptionLiftUnlocked
                            || this.receptionReturnFromVmv
                            || this.receptionEntranceRightArrived
                            || this.receptionLevel2Active
                    };
                }
                // Mid return 0062 / 0059 path retired — Return goes straight to Level 2
                if (h.id === 'follow_to_reception_right') {
                    return { ...h, hidden: true };
                }
                // On 0059_D entrance right — Follow the arrow → Level 2 reception (57_D)
                if (h.id === 'follow_to_level2_reception') {
                    return {
                        ...h,
                        hidden: !this.receptionEntranceRightArrived || this.receptionLevel2Active
                    };
                }
                // 04 Reception — stuck 360 half-body guide (no tip / no HUD)
                if (h.id === 'reception_guide_360') {
                    const cut = this.tipPlacement && typeof this.tipPlacement.curveCut === 'number'
                        ? this.tipPlacement.curveCut
                        : (typeof h.curveCut === 'number' ? h.curveCut : 38);
                    const soft = this.tipPlacement && typeof this.tipPlacement.curveSoft === 'number'
                        ? this.tipPlacement.curveSoft
                        : (typeof h.curveSoft === 'number' ? h.curveSoft : 55);
                    const radius = this.tipPlacement && typeof this.tipPlacement.curveRadius === 'number'
                        ? this.tipPlacement.curveRadius
                        : (typeof h.curveRadius === 'number' ? h.curveRadius : 50);
                    return {
                        ...h,
                        halfBody: true,
                        curveCut: cut,
                        curveSoft: soft,
                        curveRadius: radius,
                        hidden: !!this.receptionLeftArrived
                            || !!this.receptionChroArrived
                            || !!this.receptionRightArrived
                            || !!this.receptionGuidesCorridorArrived
                            || !!this.receptionLiftAreaArrived
                            || !!this.receptionEntranceRightArrived
                            || !!this.receptionReturnFromVmv
                            || !!this.receptionLevel2Active
                    };
                }
                // 05 CEO Welcome — stuck 360 full-body guide (no tip / no HUD).
                // Stay visible after CEO video close (chroUnlocked) until they leave for 60_D.
                if (h.id === 'ceo_guide_360') {
                    return {
                        ...h,
                        halfBody: false,
                        hidden: !this.receptionLeftArrived
                            || !!this.receptionChroArrived
                            || !!this.receptionRightArrived
                            || !!this.receptionGuidesCorridorArrived
                            || !!this.receptionLiftAreaArrived
                            || !!this.receptionEntranceRightArrived
                            || !!this.receptionReturnFromVmv
                            || !!this.receptionLevel2Active
                    };
                }
                // 06 CHRO Welcome — stuck 360 full-body guide inside CHRO office (0088_D)
                if (h.id === 'chro_guide_360') {
                    return {
                        ...h,
                        halfBody: false,
                        hidden: !this.receptionChroArrived
                            || !!this.receptionRightUnlocked
                            || !!this.receptionRightArrived
                            || !!this.receptionGuidesCorridorArrived
                            || !!this.receptionLiftAreaArrived
                            || !!this.receptionEntranceRightArrived
                            || !!this.receptionReturnFromVmv
                            || !!this.receptionLevel2Active
                    };
                }
                // 07 Who We Are — stuck 360 full-body guide on 60_D (after CHRO closes)
                if (h.id === 'who_guide_360') {
                    return {
                        ...h,
                        halfBody: false,
                        hidden: !this.receptionChroArrived
                            || (!this.receptionRightUnlocked && !this.receptionRightArrived)
                            || !!this.receptionGuidesCorridorArrived
                            || !!this.receptionLiftAreaArrived
                            || !!this.receptionEntranceRightArrived
                            || !!this.receptionReturnFromVmv
                            || !!this.receptionLevel2Active
                    };
                }
                // 14 VMV (0063 lift area) — stuck 360 full-body guide
                if (h.id === 'corridor_guide_360') {
                    return {
                        ...h,
                        halfBody: false,
                        hidden: !this.receptionLiftAreaArrived
                            || !!this.receptionEntranceRightArrived
                            || !!this.receptionReturnFromVmv
                            || !!this.receptionLevel2Active
                    };
                }
                // 24 Work in Action guide only appears in receptionLevel2Active step 0
                if (h.id === 'map_select_guide_360') {
                    return { ...h, hidden: true };
                }
                // Hide Tariq + name while on guides / lift / return steps
                if (h.id === 'welcome_guide' || h.id === 'welcome_guide_name') {
                    return {
                        ...h,
                        hidden: !!this.receptionGuidesCorridorArrived
                            || !!this.receptionLiftAreaArrived
                            || !!this.receptionReturnFromVmv
                    };
                }
                // Level 2 standee + navigate prompt / tour hotspots only when Level 2 active
                if (h.id === 'level2_kiosk' || h.id === 'level2_standee'
                    || h.id === 'level2_follow_19' || h.id === 'level2_follow_20'
                    || h.id === 'level2_who_we_are'
                    || h.id === 'level2_follow_22' || h.id === 'level2_follow_23'
                    || h.id === 'level2_follow_24' || h.id === 'level2_follow_25'
                    || h.id === 'level2_product_areas' || h.id === 'level2_follow_hq'
                    || h.id === 'map_ceo_play' || h.id === 'map_chro_play'
                    || h.id === 'map_who_play' || h.id === 'map_vmv_play') {
                    return { ...h, hidden: true };
                }
                return { ...h };
            });
            }
        }
        return hotspotList;
    }

    _activeWhoWeAreOverlayId() {
        if (this._isLevel1MapSelectScreen()) return 'who_we_are_tv_57d';
        return 'who_we_are_tv';
    }

    _syncWhoWeAreHtmlPanel(overlayList) {
        if (!this.whoWeAreStandee) return;
        // Level 2 tour / Level 3 — hide. Level 1 last (57_D map) uses who_we_are_tv_57d.
        if (this.currentSceneId !== 'reception'
            || (this.receptionLevel2Active && !this._isLevel1MapSelectScreen())) {
            this.whoWeAreStandee.setVisible(false);
            return;
        }
        const list = overlayList || [];
        const whoId = this._activeWhoWeAreOverlayId();
        const who = list.find((o) => o && o.id === whoId && o.htmlPanel);
        if (!who) {
            this.whoWeAreStandee.setVisible(false);
            return;
        }
        const live = this.viewer.getScreenOverlaySettings(whoId);
        // who_we_are_tv lives on 60_D (separate room from CHRO office 0088_D chro_welcome_tv)
        this.whoWeAreStandee.setConfig(live || who);
        this.whoWeAreStandee.setVisible(true);
        this.whoWeAreStandee.update();
    }

    _refreshWhoWeAreHtmlConfig(overlayId = null) {
        if (!this.whoWeAreStandee || !this.viewer) return;
        const id = overlayId || this._activeWhoWeAreOverlayId();
        const live = this.viewer.getScreenOverlaySettings(id);
        if (live) {
            this.whoWeAreStandee.setConfig(live);
            this.whoWeAreStandee.update();
        }
    }

    _isVmvBoardOverlayId(id) {
        return id === 'vmv_board_tv'
            || id === 'vmv_board_tv_corridor'
            || id === 'vmv_board_tv_57d';
    }

    /** Lift-area 0063 — primary Vision board. Level 1 last uses vmv_board_tv_57d. */
    _destinationNeedsVmvBoard(gates = null) {
        if (this.currentSceneId && this.currentSceneId !== 'reception') return false;
        if (this._isLevel1MapSelectScreen()) return true;
        const g = gates || {
            liftArea: this.receptionLiftAreaArrived,
            returnFromVmv: this.receptionReturnFromVmv,
            entranceRight: this.receptionEntranceRightArrived,
            level2: this.receptionLevel2Active
        };
        return !!(g.liftArea
            && !g.returnFromVmv
            && !g.entranceRight
            && !g.level2);
    }

    /** Guides corridor 0062 — duplicate board while Follow-to-lift arrow is visible. */
    _destinationNeedsVmvCorridorBoard(gates = null) {
        if (this.currentSceneId && this.currentSceneId !== 'reception') return false;
        const g = gates || {
            guidesCorridor: this.receptionGuidesCorridorArrived,
            liftArea: this.receptionLiftAreaArrived,
            returnFromVmv: this.receptionReturnFromVmv,
            entranceRight: this.receptionEntranceRightArrived,
            level2: this.receptionLevel2Active
        };
        return !!(g.guidesCorridor
            && !g.liftArea
            && !g.returnFromVmv
            && !g.entranceRight
            && !g.level2);
    }

    _forceHideVmvBoard() {
        if (this.vmvPosterPanel && typeof this.vmvPosterPanel.setVisible === 'function') {
            this.vmvPosterPanel.setVisible(false);
        }
    }

    _activeVmvBoardId() {
        if (this._isLevel1MapSelectScreen()) return 'vmv_board_tv_57d';
        if (this._destinationNeedsVmvBoard()) return 'vmv_board_tv';
        if (this._destinationNeedsVmvCorridorBoard()) return 'vmv_board_tv_corridor';
        return null;
    }

    _syncVmvHtmlPanel(overlayList) {
        if (!this.vmvPosterPanel) return;
        // Level 2 tour / Level 3 — hide. Level 1 last (57_D map) keeps VMV board.
        if (this.currentSceneId !== 'reception'
            || (this.receptionLevel2Active && !this._isLevel1MapSelectScreen())) {
            this.vmvPosterPanel.setVisible(false);
            return;
        }
        const list = overlayList || [];
        const boardId = this._activeVmvBoardId();
        const board = boardId
            ? list.find((o) => o && o.id === boardId && o.htmlPanel)
            : null;
        if (!board || !boardId) {
            this.vmvPosterPanel.setVisible(false);
            return;
        }
        const live = this.viewer.getScreenOverlaySettings(boardId);
        this.vmvPosterPanel.setConfig(live || board);
        this.vmvPosterPanel.setVisible(true);
        this.vmvPosterPanel.update();
    }

    _refreshVmvHtmlConfig(overlayId = null) {
        if (!this.vmvPosterPanel || !this.viewer) return;
        const id = overlayId || this._activeVmvBoardId() || 'vmv_board_tv';
        const live = this.viewer.getScreenOverlaySettings(id);
        if (live) {
            this.vmvPosterPanel.setConfig(live);
            this.vmvPosterPanel.update();
        }
    }

    /** Level 1 last card only — 17. Move to Level 2 (57_D map + select CTA). */
    _isLevel1MapSelectScreen() {
        if (!this.receptionLevel2Active) return false;
        const step = typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0;
        return step === 0;
    }

    _visibleScreenOverlays(scene) {
        if (!scene || !scene.screenOverlays) return [];
        // Level 3 / other scenes never inherit reception TV plates or HTML boards
        if (scene.id !== 'reception') return [];

        // Level 2 tour — map/reception TVs by step; Level 1 last (57_D) also keeps lobby plates
        if (this.receptionLevel2Active) {
            const step = typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0;
            const mapSelect = this._isLevel1MapSelectScreen();
            return scene.screenOverlays.filter((overlay) => {
                if (overlay.id === 'level2_map_tv') return mapSelect;
                if (overlay.id === 'level2_lobby_tv') return step === 19;
                if (overlay.id === 'level2_reception_tv') return step === 21;
                // Level 1 last (57_D) — dedicated pins (do not reuse 65_D / 60_D / 0063 overlays)
                if (mapSelect) {
                    return overlay.id === 'ceo_welcome_tv_57d'
                        || overlay.id === 'who_we_are_tv_57d'
                        || overlay.id === 'vmv_board_tv_57d';
                }
                return false;
            });
        }

        // CEO / CHRO / Who We Are TV plates until later steps; VMV board only on lift-area step
        return scene.screenOverlays.filter((overlay) => {
            // 57_D-only pins — never on earlier Level 1 screens
            if (overlay.id === 'ceo_welcome_tv_57d'
                || overlay.id === 'chro_welcome_tv_57d'
                || overlay.id === 'who_we_are_tv_57d'
                || overlay.id === 'vmv_board_tv_57d') {
                return false;
            }
            // Corridor / entrance / Level 2 — never keep lobby or lift TV boards
            if (this.receptionReturnFromVmv
                || this.receptionEntranceRightArrived
                || this.receptionGuidesCorridorArrived
                || this.receptionLevel2Active) {
                if (overlay.id === 'ceo_welcome_tv'
                    || overlay.id === 'chro_welcome_tv'
                    || overlay.id === 'who_we_are_tv') {
                    return false;
                }
            }
            if (this.receptionReturnFromVmv
                || this.receptionEntranceRightArrived
                || this.receptionLevel2Active
                || this.receptionLiftAreaArrived) {
                if (overlay.id === 'vmv_board_tv_corridor') return false;
            }
            if (this.receptionReturnFromVmv
                || this.receptionEntranceRightArrived
                || this.receptionLevel2Active
                || (this.receptionGuidesCorridorArrived && !this.receptionLiftAreaArrived)) {
                if (overlay.id === 'vmv_board_tv') return false;
            }
            if (overlay.id === 'ceo_welcome_tv') {
                // Temporarily hidden — show the updated 65_D artwork directly behind CEO play icon
                return false;
            }
            if (overlay.id === 'chro_welcome_tv') {
                // Show CHRO message on 60_D until CHRO video finishes
                return this.receptionChroArrived
                    && !this.receptionRightUnlocked
                    && !this.receptionRightArrived
                    && !this.receptionGuidesCorridorArrived
                    && !this.receptionLiftAreaArrived
                    && !this.receptionEntranceRightArrived
                    && !this.receptionReturnFromVmv
                    && !this.receptionLevel2Active;
            }
            if (overlay.id === 'who_we_are_tv') {
                // Show Who We Are banner in the CHRO TV on 60_D after CHRO video finishes
                return this.receptionChroArrived
                    && (this.receptionRightUnlocked || this.receptionRightArrived)
                    && !this.receptionGuidesCorridorArrived
                    && !this.receptionLiftAreaArrived
                    && !this.receptionEntranceRightArrived
                    && !this.receptionReturnFromVmv
                    && !this.receptionLevel2Active;
            }
            if (overlay.id === 'vmv_board_tv') {
                // Lift-area 0063 only — never corridor / return / entrance / Level 2
                return this._destinationNeedsVmvBoard();
            }
            if (overlay.id === 'vmv_board_tv_corridor') {
                // Guides corridor 0062 — while Follow-to-lift arrow is on screen
                return this._destinationNeedsVmvCorridorBoard();
            }
            if (overlay.id === 'level2_map_tv') {
                // Only Level 1 screen 17 (57_D map) — never Level 2 tour / other reception steps
                return this._isLevel1MapSelectScreen();
            }
            if (overlay.id === 'level2_lobby_tv') {
                // Level 2 · 02 Lobby (step 19) — Navy regional map on wall display
                return this.receptionLevel2Active
                    && (typeof this.receptionLevel2Step === 'number'
                        ? this.receptionLevel2Step : 0) === 19;
            }
            if (overlay.id === 'level2_reception_tv') {
                // Level 2 · 03 Reception (step 21) — network map behind Manufacturing play
                return this.receptionLevel2Active
                    && (typeof this.receptionLevel2Step === 'number'
                        ? this.receptionLevel2Step : 0) === 21;
            }
            return true;
        });
    }

    /**
     * ENTER TABUK — close welcome popup, reveal portal hotspot to reception.
     */
    dismissWelcomeIntro() {
        if (this.currentSceneId !== 'welcome') return;

        const welcomeOverlay = document.getElementById('welcome-modal-overlay');
        if (welcomeOverlay) welcomeOverlay.classList.remove('active');
        this.stopWelcomeEnterAudio();
        this.playTone(520, 'sine', 0.12);

        this.welcomePortalUnlocked = true;
        if (this.hotspots) {
            this.hotspots.setHotspotHidden('enter_reception', false);
            if (this.devPanelOpen) this.refreshDevHotspotList();
        }
    }

    _sceneOrientation(scene) {
        if (scene && scene.id === 'reception') {
            // Level 2 — tour screens 18–22 or default 57_D + standee reveal look
            if (this.receptionLevel2Active) {
                const step = typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0;
                if (step >= 18) {
                    // Look at where this step's hotspot shows (not the previous portal's arrive fields)
                    const showId = {
                        18: 'level2_follow_19',
                        19: 'level2_follow_20',
                        21: 'level2_follow_22',
                        22: 'level2_follow_23',
                        23: 'level2_follow_24',
                        24: 'level2_follow_25',
                        25: 'level2_product_areas'
                    }[step];
                    const showHs = (scene.hotspots || []).find((h) => h.id === showId);
                    return {
                        pitch: showHs && typeof showHs.lookPitch === 'number' ? showHs.lookPitch : 0,
                        yaw: showHs && typeof showHs.lookYaw === 'number' ? showHs.lookYaw : 180,
                        sphereYaw: showHs && typeof showHs.sphereYaw === 'number' ? showHs.sphereYaw : 0
                    };
                }
                // Screen 27 — keep 360 arrival look; never rotate toward kiosk hotspot
                const portal = (scene.hotspots || []).find((h) => h.id === 'follow_to_level2_reception');
                const kiosk = (scene.hotspots || []).find((h) => h.id === 'level2_kiosk');
                return {
                    pitch: (portal && typeof portal.lookPitch === 'number')
                        ? portal.lookPitch
                        : (kiosk && typeof kiosk.revealPitch === 'number' ? kiosk.revealPitch : -1),
                    yaw: (portal && typeof portal.lookYaw === 'number')
                        ? portal.lookYaw
                        : (kiosk && typeof kiosk.revealYaw === 'number' ? kiosk.revealYaw : 88),
                    sphereYaw: (portal && typeof portal.sphereYaw === 'number')
                        ? portal.sphereYaw
                        : (kiosk && typeof kiosk.sphereYaw === 'number'
                            ? kiosk.sphereYaw
                            : (typeof scene.sphereYaw === 'number' ? scene.sphereYaw : 101))
                };
            }
            // Near-lift 0063 — after Values, hold look on the VMV photo frame
            if (this.receptionLiftAreaArrived) {
                const nearLift = (scene.hotspots || []).find((h) => h.id === 'near_lift_for_vmv');
                const frame = (scene.hotspots || []).find((h) => h.id === 'vmv_board_frame');
                const follow = (scene.hotspots || []).find((h) => h.id === 'follow_arrow_level2');
                const sphereYaw = typeof (nearLift && nearLift.sphereYaw) === 'number' ? nearLift.sphereYaw : 0;
                if (this.receptionLiftUnlocked && !this.receptionLevel2Active) {
                    return {
                        pitch: (follow && typeof follow.revealPitch === 'number')
                            ? follow.revealPitch
                            : (frame && typeof frame.pitch === 'number' ? frame.pitch : -15),
                        yaw: (follow && typeof follow.revealYaw === 'number')
                            ? follow.revealYaw
                            : (frame && typeof frame.yaw === 'number' ? frame.yaw : 187),
                        sphereYaw
                    };
                }
                return {
                    pitch: (nearLift && typeof nearLift.lookPitch === 'number') ? nearLift.lookPitch : 0,
                    yaw: (nearLift && typeof nearLift.lookYaw === 'number') ? nearLift.lookYaw : 128,
                    sphereYaw
                };
            }
            // Reception right entrance (0059_D) — same as Navigate: face Main entrance CTA
            if (this.receptionEntranceRightArrived) {
                const right = (scene.hotspots || []).find((h) => h.id === 'follow_to_reception_right');
                const main = (scene.hotspots || []).find((h) => h.id === 'follow_to_level2_reception');
                const sphereYaw = typeof (right && right.sphereYaw) === 'number' ? right.sphereYaw : 0;
                if (main && (typeof main.revealPitch === 'number' || typeof main.revealYaw === 'number')) {
                    return {
                        pitch: typeof main.revealPitch === 'number' ? main.revealPitch : 0,
                        yaw: typeof main.revealYaw === 'number' ? main.revealYaw : 156,
                        sphereYaw
                    };
                }
                return {
                    pitch: (right && typeof right.lookPitch === 'number') ? right.lookPitch : 0,
                    yaw: (right && typeof right.lookYaw === 'number') ? right.lookYaw : 86,
                    sphereYaw
                };
            }
            // Return-from-VMV on 0062 — 101, 0, 173
            if (this.receptionReturnFromVmv) {
                const back = (scene.hotspots || []).find((h) => h.id === 'follow_arrow_level2');
                return {
                    pitch: (back && typeof back.lookPitch === 'number') ? back.lookPitch : 0,
                    yaw: (back && typeof back.lookYaw === 'number') ? back.lookYaw : 173,
                    sphereYaw: typeof (back && back.sphereYaw) === 'number' ? back.sphereYaw : 101
                };
            }
            // Guide-us corridor 0062 — screen 14 navigation-point rotation
            if (this.receptionGuidesCorridorArrived) {
                const guides = (scene.hotspots || []).find((h) => h.id === 'discover_what_guides');
                return {
                    pitch: (guides && typeof guides.lookPitch === 'number') ? guides.lookPitch : 0,
                    yaw: (guides && typeof guides.lookYaw === 'number') ? guides.lookYaw : 263,
                    sphereYaw: typeof (guides && guides.sphereYaw) === 'number' ? guides.sphereYaw : 101
                };
            }
            // When Discover guides arrow is active, face its reveal view
            if (
                this.receptionVmvEntryUnlocked
                && !this.receptionGuidesCorridorArrived
                && !this.receptionLiftAreaArrived
                && !this.receptionLiftUnlocked
            ) {
                const guides = (scene.hotspots || []).find((h) => h.id === 'discover_what_guides');
                const whoPlay = (scene.hotspots || []).find((h) => h.id === 'reception_right_video');
                return {
                    pitch: guides && typeof guides.revealPitch === 'number' ? guides.revealPitch : 1,
                    yaw: guides && typeof guides.revealYaw === 'number' ? guides.revealYaw : 188,
                    // Stay on 60_D sphere (155) while guides arrow is still on CHRO reception
                    sphereYaw: (this.receptionChroArrived && whoPlay && typeof whoPlay.sphereYaw === 'number')
                        ? whoPlay.sphereYaw
                        : (typeof scene.sphereYaw === 'number' ? scene.sphereYaw : 155)
                };
            }
            // Prefer gate-resolved step look when Navigate / flow left gates set
            if (this.receptionLeftArrived || this.receptionChroArrived) {
                const flow = this._resolveReceptionFlowMedia(this._receptionGatesSnapshot());
                if (flow) {
                    return {
                        pitch: flow.lookPitch,
                        yaw: flow.lookYaw,
                        sphereYaw: flow.sphereYaw
                    };
                }
            }
        }
        return {
            pitch: typeof scene.initialPitch === 'number' ? scene.initialPitch : 0,
            yaw: typeof scene.initialYaw === 'number' ? scene.initialYaw : 0,
            sphereYaw: typeof scene.sphereYaw === 'number' ? scene.sphereYaw : 0
        };
    }

    _applySceneMediaReady(scene) {
        const { pitch, yaw, sphereYaw } = this._sceneOrientation(scene);
        this.viewer.setSphereRotationY(sphereYaw);
        this.viewer.setLookAt(pitch, yaw);
        // Reception flow may author lookFov per step (e.g. screen 03 lobby = 76.9°)
        let appliedFov = false;
        if (scene && scene.id === 'reception') {
            const flow = this._resolveReceptionFlowMedia(this._receptionGatesSnapshot());
            if (flow && typeof flow.lookFov === 'number' && typeof this.viewer.setFov === 'function') {
                this.viewer.setFov(flow.lookFov, true);
                appliedFov = true;
            }
        }
        // Other scenes: optional scene.initialFov, else min zoom (95° widest)
        if (!appliedFov) {
            if (typeof scene.initialFov === 'number') {
                this.viewer.setFov(scene.initialFov, true);
            } else {
                this.viewer.setMinZoom();
            }
        }
        this.syncDevOrientationPanel();
    }

    /** Show CTA / arrow layer after WIP, Values, or popup closes left it hidden. */
    _restoreHotspotsHudVisibility() {
        const hotspotsLayer = document.getElementById('hotspots-layer');
        const hud = document.getElementById('hud-layer');
        if (hotspotsLayer) {
            hotspotsLayer.style.visibility = '';
            hotspotsLayer.style.opacity = '';
            hotspotsLayer.style.pointerEvents = '';
        }
        if (hud) {
            hud.style.visibility = '';
            hud.style.opacity = '';
        }
    }

    /**
     * Drop Level 1 reception TV plates + HTML standees (Who We Are / VMV).
     * Must run when leaving reception — clearScreenOverlays alone skips HTML panels.
     */
    _clearReceptionSceneOverlays() {
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
            // sync([]) clears meshes and runs Who We Are / VMV HTML hide helpers
            this.viewer.syncScreenOverlays([]);
        } else if (this.viewer && typeof this.viewer.clearScreenOverlays === 'function') {
            this.viewer.clearScreenOverlays();
        }
        if (this.vmvPosterPanel && typeof this.vmvPosterPanel.setVisible === 'function') {
            this.vmvPosterPanel.setVisible(false);
        }
        if (this.whoWeAreStandee && typeof this.whoWeAreStandee.setVisible === 'function') {
            this.whoWeAreStandee.setVisible(false);
        }
        if (this.viewer && typeof this.viewer.setScreenOverlaysOpacity === 'function') {
            this.viewer.setScreenOverlaysOpacity(1);
        }
    }

    /** Hide CTAs / overlays while Navigate teleports so they appear with the new 360. */
    _hideFlowInteractiveContent() {
        const hotspotsLayer = document.getElementById('hotspots-layer');
        if (hotspotsLayer) {
            hotspotsLayer.style.visibility = 'hidden';
            hotspotsLayer.style.opacity = '0';
        }
        if (this.hotspots) this.hotspots.setHotspots([]);
        this._clearReceptionSceneOverlays();
        this.stopTipAvatar();
        this.stopLevel2GuideHud();
    }

    /** Mount CTAs / TV overlays / Level 2 cards for the current gate state. */
    _mountFlowInteractiveContent(scene) {
        if (!scene) {
            scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        }
        this._restoreHotspotsHudVisibility();
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
            }
            if (this.viewer && typeof this.viewer.setScreenOverlaysOpacity === 'function') {
                this.viewer.setScreenOverlaysOpacity(1);
            }
        }
        // Level 3 / Level 2 tour / non-reception — hide lobby Who/VMV (keep on Level 1 last 57_D)
        const hideLevel1Html = !scene || scene.id !== 'reception'
            || (this.receptionLevel2Active && !this._isLevel1MapSelectScreen());
        if (hideLevel1Html) {
            if (this.whoWeAreStandee) this.whoWeAreStandee.setVisible(false);
            this._forceHideVmvBoard();
            if (!scene || scene.id !== 'reception') this._clearReceptionSceneOverlays();
        } else if (!this._activeVmvBoardId()) {
            this._forceHideVmvBoard();
        }
        // Re-pin HTML standees after look/media are ready
        requestAnimationFrame(() => {
            if (hideLevel1Html) {
                if (this.whoWeAreStandee) this.whoWeAreStandee.setVisible(false);
                this._forceHideVmvBoard();
                if (!scene || scene.id !== 'reception') this._clearReceptionSceneOverlays();
                return;
            }
            if (!this._activeVmvBoardId()) {
                this._forceHideVmvBoard();
            } else if (this.vmvPosterPanel) {
                this.vmvPosterPanel.update();
            }
            if (this.whoWeAreStandee && this.whoWeAreStandee.visible) this.whoWeAreStandee.update();
        });
        this.showLevel2SceneCard();
        this._syncGuideCharacterForFlow();
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
    }

    _finishSceneUI(scene) {
        this._mountFlowInteractiveContent(scene);
        this.updateHUD(scene);
        this.syncDevOrientationPanel();
        if (scene && scene.id === 'level3') {
            if (!this.level3Step) this.level3Step = 1;
            if (typeof this.syncLevel3HrHub === 'function') this.syncLevel3HrHub();
        } else if (typeof this.syncLevel3HrHub === 'function') {
            const hub = document.getElementById('level3-hr-hub');
            if (hub) {
                hub.hidden = true;
                hub.classList.remove('is-visible');
            }
        }
    }

    goToScene(sceneId, options = {}) {
        const scene = window.COURSE_DATA.scenes[sceneId];
        if (!scene) {
            console.error("Unknown scene ID:", sceneId);
            return;
        }

        // Navigate / DEV flow jumps must always land — don't block on an in-flight dissolve
        if (!options.flowJump && (this._sceneTransitioning || (this.viewer && this.viewer.isTransitioning()))) {
            return;
        }

        this.playTone(380, 'sine', 0.2);
        const prevSceneId = this.currentSceneId;
        this.currentSceneId = sceneId;
        this.visitedScenes.add(sceneId);

        // Welcome portal only after ENTER TABUK — Navigate flowJump may unlock it via gates
        if (sceneId === 'welcome' && !options.flowJump) {
            this.welcomePortalUnlocked = false;
        }

        // Entering Level 3 from another scene starts at lobby (step 1) unless Navigate set gates
        if (sceneId === 'level3' && !options.flowJump) {
            this.level3Step = 1;
            this.level3LeadersVisited = new Set();
            this.level3LeadershipDone = false;
            this.level3HrVisited = new Set();
            this.level3HrDone = false;
            this.level3HrHubExpanded = false;
            this._level3HrNextStepsPanDone = false;
        }
        // Leaving reception (or entering Level 3) — drop Who We Are / white TVs / VMV immediately
        if (sceneId === 'level3' || (prevSceneId === 'reception' && sceneId !== 'reception')) {
            this._clearReceptionSceneOverlays();
        }

        // Update SCORM suspend data
        if (window.scorm) {
            window.scorm.set('cmi.suspend_data', JSON.stringify({
                currentScene: sceneId,
                visitedCount: this.visitedScenes.size
            }));
            window.scorm.commit();
        }

        // Close any open menu drawer
        this.closeFlowNavigator();
        // Scene change must not leave Level 3 / cinematic popups floating over the new 360
        if (!options.keepPopups && typeof this._devCloseExperiences === 'function') {
            // Skip if we just closed in jumpToFlowStep → _devGotoScene (idempotent)
            if (document.body.classList.contains('is-level3-popup-open')
                || document.body.classList.contains('is-level3-next-steps-open')
                || document.body.classList.contains('is-who-we-are-open')
                || document.body.classList.contains('is-vmv-open')) {
                this._devCloseExperiences();
            }
        }

        const fromHotspot = options.fromHotspot || null;
        const useForwardTransition = !!(fromHotspot && fromHotspot.type === 'portal' && this.viewer);

        if (useForwardTransition) {
            this._sceneTransitioning = true;
            // Welcome → reception: start at left-arrow gates so reception guide is eligible
            if (fromHotspot && (fromHotspot.id === 'enter_reception' || sceneId === 'reception')) {
                this._resetReceptionFlowGates();
            }
            // Hide markers + overlays while dollied forward
            this.hotspots.setHotspots([]);
            const welcomeOverlay = document.getElementById('welcome-modal-overlay');
            const assessmentOverlay = document.getElementById('assessment-modal-overlay');
            const completionOverlay = document.getElementById('completion-modal-overlay');
            if (welcomeOverlay) welcomeOverlay.classList.remove('active');
            if (assessmentOverlay) assessmentOverlay.classList.remove('active');
            if (completionOverlay) completionOverlay.classList.remove('active');
            this.hideReceptionTip();
            this.stopWelcomeEnterAudio();

            const hotspotsLayer = document.getElementById('hotspots-layer');
            if (hotspotsLayer) {
                hotspotsLayer.style.opacity = '0';
                hotspotsLayer.style.visibility = 'hidden';
            }

            // Defer PLAYBACK only — stick first-frame poster under freeze for the zoom
            this.viewer._deferVideoAvatarReveal = true;
            if (typeof this.viewer.preloadSceneAvatarVideo === 'function') {
                this.viewer.preloadSceneAvatarVideo('assets/video/guide_character.mp4?v=10');
            }
            this._warmSceneGuideAvatars(scene);

            const armDestinationGuideUnderFreeze = () => {
                if (this.hotspots) {
                    this.hotspots.setHotspots(this._buildHotspotList(scene));
                }
                if (hotspotsLayer) {
                    hotspotsLayer.style.opacity = '0';
                    hotspotsLayer.style.visibility = 'hidden';
                }
                (this.viewer._sceneAvatars || []).forEach((e) => {
                    if (!e || !e.isVideo) return;
                    if (!e._hasPoster) {
                        this.viewer._stickAvatarFirstFrame(e, e._videoSrc || e._videoUrl);
                    }
                    if (e.mesh && e._wantVisible !== false) e.mesh.visible = true;
                    e._posterHold = true;
                });
            };

            this.viewer.setMinZoom();
            // Reception screen 03 lobby uses authored lookFov (76.9°); else widest
            let targetFov = this.viewer.maxFov;
            if (sceneId === 'reception') {
                const flow = this._resolveReceptionFlowMedia(this._receptionGatesSnapshot());
                if (flow && typeof flow.lookFov === 'number') targetFov = flow.lookFov;
            }

            // Portal → next scene: crossfade into next-scene rotation (sphereYaw + look)
            const { pitch, yaw, sphereYaw } = this._sceneOrientation(scene);
            this.viewer.transitionForward({
                mediaType: scene.bgVideo ? 'video' : 'image',
                url: scene.bgVideo || scene.bgImage,
                targetPitch: pitch,
                targetYaw: yaw,
                targetFov,
                sphereYaw,
                duration: 1600,
                onDestinationReady: armDestinationGuideUnderFreeze,
                recaptureFreezeAfterDestination: true,
                veilStrength: 0.28,
                onSwapped: () => this.syncDevOrientationPanel()
            }).then(() => {
                this._sceneTransitioning = false;
                // Mount CTAs first (defer still on) — unmute guide only after settle
                this._finishSceneUI(scene);
                if (sceneId === 'reception' && typeof this.viewer.setFov === 'function') {
                    const flow = this._resolveReceptionFlowMedia(this._receptionGatesSnapshot());
                    if (flow && typeof flow.lookFov === 'number') {
                        this.viewer.setFov(flow.lookFov, true);
                    }
                }
                const reveal = () => {
                    if (this.viewer && this.viewer._transitioning) {
                        this.viewer._pendingGuideReveal = true;
                        return;
                    }
                    if (typeof this.viewer.revealSceneVideoAvatars === 'function') {
                        this.viewer.revealSceneVideoAvatars();
                    }
                };
                requestAnimationFrame(() => {
                    if (typeof this.viewer.whenSceneVideoAvatarsReady === 'function') {
                        this.viewer.whenSceneVideoAvatarsReady(400).then(reveal, reveal);
                    } else {
                        reveal();
                    }
                });
            }).catch((err) => {
                console.error('Scene transition failed:', err);
                this._sceneTransitioning = false;
                if (this.viewer) this.viewer._deferVideoAvatarReveal = false;
                this._applySceneMediaReady(scene);
                this._finishSceneUI(scene);
            });
            return;
        }

        // Instant path (menu / first launch / Navigate) — pass orientation into dissolve so
        // look-at is correct when the new panorama appears (not after it finishes).
        let pitch;
        let yaw;
        let sphereYaw;
        let mediaType = scene.bgVideo ? 'video' : 'image';
        let mediaUrl = scene.bgVideo || scene.bgImage;

        // Level 3 stay-in-scene steps — swap panorama to the active step still
        let level3LookFov = null;
        if (sceneId === 'level3') {
            const l3 = this._level3MediaForStep(this.level3Step || 1);
            if (l3) {
                mediaType = 'image';
                mediaUrl = l3.mediaUrl;
                pitch = l3.lookPitch;
                yaw = l3.lookYaw;
                sphereYaw = l3.sphereYaw;
                if (typeof l3.lookFov === 'number') level3LookFov = l3.lookFov;
            }
        }

        // Reception Navigate — scene state only; _devApplyGates loads 360 + mounts CTAs together
        const flowOrientGen = this._flowOrientGen || 0;
        if (sceneId === 'reception' && options.flowJump && options.deferInteractive) {
            this._hideFlowInteractiveContent();
            this.updateHUD(scene);
            this.syncDevOrientationPanel();
            return;
        }

        let lookFov = level3LookFov;
        if (sceneId === 'reception' && options.flowJump) {
            const flow = this._resolveReceptionFlowMedia(
                this._receptionGatesSnapshot(),
                { slideId: options.slideId || '' }
            );
            if (flow) {
                mediaType = flow.mediaType;
                mediaUrl = flow.mediaUrl;
                pitch = flow.lookPitch;
                yaw = flow.lookYaw;
                sphereYaw = flow.sphereYaw;
                lookFov = typeof flow.lookFov === 'number' ? flow.lookFov : null;
                const resolved = (this.assets && typeof this.assets.getUrl === 'function')
                    ? this.assets.getUrl(mediaUrl)
                    : mediaUrl;
                this._flowMediaKey = `${mediaType}|${resolved}`;
                this._flowMediaSig = `${this._flowMediaKey}|${sphereYaw}|${pitch}|${yaw}|${lookFov ?? ''}`;
                this._applyReceptionFlowOrientation(sphereYaw, pitch, yaw, lookFov);
            }
        } else if (sceneId === 'reception' && !options.flowJump) {
            const flow = this._resolveReceptionFlowMedia(this._receptionGatesSnapshot());
            if (flow && typeof flow.lookFov === 'number') lookFov = flow.lookFov;
        }
        if (typeof pitch !== 'number') {
            const orient = this._sceneOrientation(scene);
            pitch = orient.pitch;
            yaw = orient.yaw;
            sphereYaw = orient.sphereYaw;
        }

        // Snap look immediately (before async dissolve) so Navigate never lands on the old angle.
        // Always stash pending for flow jumps — Approach/Welcome must not keep a stale reception look.
        // Resolve FOV every time so lobby zoom (76.9°) never sticks into Who We Are / VMV.
        if (this.viewer) {
            const resolvedFov = typeof lookFov === 'number'
                ? lookFov
                : (typeof this.viewer.maxFov === 'number' ? this.viewer.maxFov : 95);
            this.viewer.setSphereRotationY(sphereYaw);
            this.viewer.setLookAt(pitch, yaw);
            if (typeof this.viewer.setFov === 'function') {
                this.viewer.setFov(resolvedFov, true);
            }
            if (options.flowJump) {
                this._flowPendingOrient = {
                    sphereYaw,
                    lookPitch: pitch,
                    lookYaw: yaw,
                    lookFov: resolvedFov
                };
            }
        }

        const deferInteractive = !!options.deferInteractive || !!options.flowJump;
        if (deferInteractive) this._hideFlowInteractiveContent();

        // Warm guide avatars with the 360 so they don't pop in late
        const avatarWarm = this._warmSceneGuideAvatars(scene);
        let pairedHoldGen = null;
        if (deferInteractive && this.viewer
            && typeof this.viewer.beginPairedRevealHold === 'function') {
            pairedHoldGen = this.viewer.beginPairedRevealHold();
        }

        const finishInteractive = () => {
            if (!this.viewer) return;
            // Ignore stale load callbacks after a newer Navigate jump
            if (options.flowJump && flowOrientGen !== this._flowOrientGen) return;
            const pending = (options.flowJump && this._flowPendingOrient)
                ? this._flowPendingOrient
                : null;
            const p = pending ? pending.lookPitch : pitch;
            const y = pending ? pending.lookYaw : yaw;
            const s = pending ? pending.sphereYaw : sphereYaw;
            this.viewer.setSphereRotationY(s);
            this.viewer.setLookAt(p, y);
            const pendingFov = pending && typeof pending.lookFov === 'number'
                ? pending.lookFov
                : lookFov;
            if (typeof pendingFov === 'number' && typeof this.viewer.setFov === 'function') {
                this.viewer.setFov(pendingFov, true);
            } else if (mediaType === 'video') {
                this.viewer.setMinZoom();
            } else if (sceneId === 'reception' && typeof lookFov !== 'number') {
                this.viewer.setMinZoom();
            }
            this.syncDevOrientationPanel();
            // Navigate / teleport: CTAs + guides appear with the ready 360
            if (typeof options.onInteractiveReady === 'function') {
                options.onInteractiveReady();
            } else if (deferInteractive) {
                this._finishSceneUI(scene);
            }
            if (pairedHoldGen != null) {
                const holdGen = pairedHoldGen;
                pairedHoldGen = null;
                requestAnimationFrame(() => this._finishPairedAvatarReveal(holdGen));
            }
        };
        const onMediaReady = () => finishInteractive();
        const resolvedUrl = (this.assets && typeof this.assets.getUrl === 'function')
            ? this.assets.getUrl(mediaUrl)
            : mediaUrl;
        const landFov = typeof lookFov === 'number' ? lookFov : this.viewer.maxFov;
        const orientOpts = {
            sphereYaw,
            targetPitch: pitch,
            targetYaw: yaw,
            hardCut: deferInteractive
        };

        const startMediaLoad = () => {
            if (typeof this.viewer.setFov === 'function') {
                this.viewer.setFov(landFov, true);
            } else {
                this.viewer.setMinZoom();
            }
            if (mediaType === 'video') {
                this.viewer.loadVideo(resolvedUrl, onMediaReady, {
                    ...orientOpts,
                    targetFov: landFov
                });
            } else {
                this.viewer.loadTexture(resolvedUrl, onMediaReady, {
                    ...orientOpts,
                    targetFov: landFov
                });
            }
        };

        // Stick first guide frame in place under freeze, then load the 360
        const afterWarm = () => {
            if (deferInteractive && this.hotspots) {
                this.hotspots.setHotspots(this._buildHotspotList(scene));
            }
            startMediaLoad();
        };

        if (avatarWarm && typeof avatarWarm.then === 'function') {
            avatarWarm.then(afterWarm, afterWarm);
        } else {
            afterWarm();
        }

        if (!deferInteractive) {
            if (avatarWarm && typeof avatarWarm.then === 'function') {
                avatarWarm.then(() => this._finishSceneUI(scene), () => this._finishSceneUI(scene));
            } else {
                this._finishSceneUI(scene);
            }
        }
    }

    handleWelcomeVideoClosed(profile, ended) {
        if (this.currentSceneId !== 'reception') return;
        if (!profile) return;

        // Restore the exact look used when the panel opened (TV front)
        if (this._videoModalLook && this.viewer && typeof this.viewer.setLookAt === 'function') {
            this.viewer.setLookAt(this._videoModalLook.pitch, this._videoModalLook.yaw);
        }

        // 57_D last-screen replays — stay put (no unlock / pan)
        if (this._openedFromMapSelect) {
            this._finishMapSelectContentClose();
            return;
        }

        if (profile.id === 'ceo') {
            if (this.receptionChroUnlocked) {
                this._videoModalLook = null;
                this._resumeSceneGuideVideosAfterModal();
                return;
            }
            // Unlock Follow-the-arrow + remount CEO guide avatar
            this.unlockChroHotspot();
            this.hideGuideCharacter(false);
            // Remount may recreate video entries — resume after a frame
            requestAnimationFrame(() => this._resumeSceneGuideVideosAfterModal());
            // From TV open look → ease to next hotspot (arrow); guide stays visible
            this._smoothLookToHotspotAfterVideo('video_chro_welcome');
            this._videoModalLook = null;
            return;
        }

        if (profile.id === 'chro') {
            this.unlockReceptionRightHotspot();
            this.hideGuideCharacter(false);
            requestAnimationFrame(() => this._resumeSceneGuideVideosAfterModal());
            // Stay on CHRO TV look — no pan to Who We Are
            this._videoModalLook = null;
            return;
        }

        this._resumeSceneGuideVideosAfterModal();
        this._videoModalLook = null;
    }

    /** Mark content opened from 57_D last-screen replay icons. */
    _markOpenedFromMapSelect(hotspot) {
        this._openedFromMapSelect = !!(hotspot && hotspot.openFromMapSelect);
    }

    /** After closing a 57_D replay — remount map CTAs / overlays; keep camera. */
    _finishMapSelectContentClose() {
        this._openedFromMapSelect = false;
        this._videoModalLook = null;
        if (this._postVideoLookTimer) {
            clearTimeout(this._postVideoLookTimer);
            this._postVideoLookTimer = null;
        }
        if (this.viewer && typeof this.viewer._cancelCameraAnim === 'function') {
            this.viewer._cancelCameraAnim();
        }
        // Keep Level 1 last-screen gates
        this.receptionLevel2Active = true;
        this.receptionLevel2Step = 0;
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
            }
        }
        if (typeof this._resumeSceneGuideVideosAfterModal === 'function') {
            this._resumeSceneGuideVideosAfterModal();
        }
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
    }

    /**
     * After CEO/CHRO video close: start from the TV open look, then smoothly
     * pan to the next hotspot marker (pitch/yaw). Prefer reveal* when authored
     * for the current 360; otherwise the hotspot's own pitch/yaw.
     */
    _smoothLookToHotspotAfterVideo(hotspotId, opts = {}) {
        if (!this.viewer || typeof this.viewer.animateCamera !== 'function') return;
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes
            && window.COURSE_DATA.scenes[this.currentSceneId];
        if (!scene) return;
        const hs = (scene.hotspots || []).find((h) => h && h.id === hotspotId);
        if (!hs) return;

        // Aim at the next hotspot yaw on this 360; look pitch stays level (0).
        // useHotspotPos: prefer pitch/yaw (arrow marker) over reveal* (often board/TV front).
        let pitch;
        let yaw;
        if (typeof opts.pitch === 'number' && typeof opts.yaw === 'number') {
            pitch = opts.pitch;
            yaw = opts.yaw;
        } else if (opts.useHotspotPos) {
            yaw = typeof hs.yaw === 'number' ? hs.yaw : hs.lookYaw;
            pitch = 0;
        } else {
            yaw = typeof hs.revealYaw === 'number'
                ? hs.revealYaw
                : (typeof hs.yaw === 'number' ? hs.yaw : hs.lookYaw);
            pitch = 0;
        }
        if (typeof yaw !== 'number') return;
        if (typeof pitch !== 'number') pitch = 0;

        const delayMs = typeof opts.delayMs === 'number' ? opts.delayMs : 450;
        const duration = typeof opts.duration === 'number' ? opts.duration : 2400;
        const sceneIdAtCall = this.currentSceneId;

        if (this._postVideoLookTimer) {
            clearTimeout(this._postVideoLookTimer);
            this._postVideoLookTimer = null;
        }
        // Lock look/hotspots for the whole wait + pan (everywhere this helper runs)
        if (typeof this.viewer._setLookInputLocked === 'function') {
            this.viewer._setLookInputLocked(true);
        }
        this._postVideoLookTimer = setTimeout(() => {
            this._postVideoLookTimer = null;
            if (!this.viewer || this.currentSceneId !== sceneIdAtCall) {
                if (this.viewer && typeof this.viewer._setLookInputLocked === 'function') {
                    this.viewer._setLookInputLocked(false);
                }
                return;
            }
            // Ensure guide video is playing again as we pan (reception Level 1 guides)
            if (typeof this._resumeSceneGuideVideosAfterModal === 'function') {
                this._resumeSceneGuideVideosAfterModal();
            }
            this.viewer.animateCamera({
                pitch,
                yaw,
                duration,
                easing: 'out'
            });
        }, delayMs);
    }

    /** Remember TV front look when CEO/CHRO player opens — used as pan start on close. */
    _rememberVideoModalLook(hotspot) {
        if (!this.viewer) return;
        const pitch = typeof hotspot.lookPitch === 'number'
            ? hotspot.lookPitch
            : this.viewer.targetPitch;
        const yaw = typeof hotspot.lookYaw === 'number'
            ? hotspot.lookYaw
            : this.viewer.targetYaw;
        this._videoModalLook = { pitch, yaw };
        if (typeof this.viewer.setLookAt === 'function') {
            this.viewer.setLookAt(pitch, yaw);
        }
    }

    unlockReceptionRightHotspot() {
        if (this.receptionRightUnlocked) return;
        this.receptionRightUnlocked = true;
        // Who We Are play is the entry — no Follow-the-arrow step
        this.receptionRightArrived = true;
        if (this.currentSceneId !== 'reception' || !this.hotspots) return;

        const scene = window.COURSE_DATA.scenes.reception;
        const finishReturn = () => {
            if (scene) {
                this.hotspots.setHotspots(this._buildHotspotList(scene));
                if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                    this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
                }
                requestAnimationFrame(() => {
                    if (this.whoWeAreStandee && this.whoWeAreStandee.visible) {
                        this.whoWeAreStandee.update();
                    }
                    // Start avatar playback + audio only after the transition completes
                    if (this.viewer && typeof this.viewer.revealSceneVideoAvatars === 'function') {
                        this.viewer.revealSceneVideoAvatars();
                    }
                });
            }
            if (this.devPanelOpen) {
                this.refreshDevHotspotList();
                this.refreshDevScreenOverlayList();
            }
            this.syncDevOrientationPanel();
            this.showReceptionTip(
                'Discover our story and our presence across the region.<br><em>Click on play to discover who we are.</em>',
                { showAvatar: false }
            );
            this._speakCinematicLine(
                'Now that you have heard from our leaders, let\'s take a closer look at Tabuk. Click play to discover who we are.',
                null,
                { avatar: true }
            );
        };

        // Use the exact same zoom/veil portal transition as every other 360 room
        // (keeps CHRO TV + avatar glued during exit, swaps to Who We Are under peak
        // veil, and starts the Who We Are avatar only after the transition settles).
        const flow = this._resolveReceptionFlowMedia(this._receptionGatesSnapshot());
        if (flow && flow.mediaUrl && typeof this._playPortalTransitionImage === 'function') {
            // Reset flags during the exit phase so outgoing CHRO office stays visible
            // until armNextSphereElements() flips them under the peak veil.
            this.receptionRightUnlocked = false;
            this.receptionRightArrived = false;
            this._playPortalTransitionImage({
                id: 'return_to_who_we_are',
                type: 'portal',
                stayInScene: true,
                transitionImage: flow.mediaUrl,
                sphereYaw: flow.sphereYaw,
                lookPitch: flow.lookPitch,
                lookYaw: flow.lookYaw,
                arriveWhoWeAre: true
            });
            return;
        }
        finishReturn();
    }

    revealReceptionLeftArrival() {
        this.receptionLeftArrived = true;
        const scene = window.COURSE_DATA.scenes.reception;
        if (!scene || this.currentSceneId !== 'reception' || !this.hotspots) return;

        this.hotspots.setHotspots(this._buildHotspotList(scene));
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        this.syncDevOrientationPanel();
        // 05 CEO — 3D guide only; no tip / no on-screen avatar
        this.stopCeoIntroAudio();
        this.hideReceptionTip();
    }

    /** Land on 60_D — CHRO tip + play control (after Follow the arrow). */
    revealReceptionChroArrival() {
        this.receptionChroArrived = true;
        const scene = window.COURSE_DATA.scenes.reception;
        if (!scene || this.currentSceneId !== 'reception' || !this.hotspots) return;

        this.hotspots.setHotspots(this._buildHotspotList(scene));
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        // Re-pin Who We Are after look settles (avoids hidden standee from failed first pin)
        requestAnimationFrame(() => {
            if (this.whoWeAreStandee && this.whoWeAreStandee.visible) {
                this.whoWeAreStandee.update();
            }
        });
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        this.syncDevOrientationPanel();
        this.startChroIntroSequence();
    }

    revealReceptionRightArrival() {
        this.receptionRightArrived = true;
        // Ensure Who We Are TV can show (not stuck from a later DEV slide)
        this.receptionGuidesCorridorArrived = false;
        this.receptionLiftAreaArrived = false;
        this.receptionLevel2Active = false;
        this.receptionLevel2Step = 0;
        // Lift stays locked until Vision/Mission/Values completes (slide 35).
        const scene = window.COURSE_DATA.scenes.reception;
        if (!scene || this.currentSceneId !== 'reception' || !this.hotspots) return;

        this.hotspots.setHotspots(this._buildHotspotList(scene));
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        this.syncDevOrientationPanel();
        // Slide 9 — tip lives under the TV play button (hotspot.prompt), not the tip bar
        this.hideReceptionTip();
    }

    openValuesExperienceFromPoster() {
        const overlay = document.getElementById('timeline-cinematic-overlay');
        const poster = document.getElementById('vmv-poster-hotspot');
        const start = () => {
            this.hideTimelineCinematic({ restoreScene: false });
            if (this.valuesExperience) this.valuesExperience.open({ start: 'vision' });
        };
        if (overlay && poster && !poster.hidden) {
            overlay.classList.add('is-poster-expand');
            setTimeout(start, 520);
            return;
        }
        start();
    }

    unlockLiftHotspot() {
        if (this.receptionLiftUnlocked) return;
        this.receptionLiftUnlocked = true;
        if (this.currentSceneId !== 'reception' || !this.hotspots) return;

        const scene = window.COURSE_DATA.scenes.reception;
        if (scene) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
        }
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
        }
    }

    /**
     * Values panel close / "Continue to the reception area" — close popup,
     * keep VMV board look as pan start, then smooth-pan to Follow the arrow.
     * From 57_D map replay — stay on last screen (no lift / pan).
     */
    exitValuesExperienceToFrame() {
        if (this._openedFromMapSelect) {
            this._finishMapSelectContentClose();
            return;
        }

        this.receptionGuidesCorridorArrived = true;
        this.receptionLiftAreaArrived = true;
        this.receptionRightArrived = true;
        this.receptionLiftUnlocked = true;
        this.receptionReturnFromVmv = false;
        this.receptionEntranceRightArrived = false;
        this.receptionLevel2Active = false;
        this.receptionLevel2Step = 0;
        this._sceneTransitioning = false;
        if (this.viewer) this.viewer._transitioning = false;

        this.hideReceptionTip();
        this.hideGuideCharacter(true);

        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        if (!scene) return;

        this.currentSceneId = 'reception';
        this.visitedScenes.add('reception');

        // Start look on the VMV board (where the panel opened) — pan begins from here
        const nearLift = (scene.hotspots || []).find((h) => h.id === 'near_lift_for_vmv');
        const sphereYaw = typeof (nearLift && nearLift.sphereYaw) === 'number' ? nearLift.sphereYaw : 0;
        const lookPitch = nearLift && typeof nearLift.lookPitch === 'number' ? nearLift.lookPitch : 1;
        const lookYaw = nearLift && typeof nearLift.lookYaw === 'number' ? nearLift.lookYaw : 126;
        if (this.viewer) {
            if (typeof this.viewer.setSphereRotationY === 'function') {
                this.viewer.setSphereRotationY(sphereYaw);
            }
            if (typeof this.viewer.setLookAt === 'function') {
                this.viewer.setLookAt(lookPitch, lookYaw);
            }
            this._flowPendingOrient = { sphereYaw, lookPitch, lookYaw };
            this._flowMediaSig = `${this._flowMediaKey || ''}|${sphereYaw}|${lookPitch}|${lookYaw}`;
        }

        if (this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
        }
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        // Pin after look settles one frame
        requestAnimationFrame(() => {
            if (this.vmvPosterPanel && typeof this.vmvPosterPanel.update === 'function') {
                this.vmvPosterPanel.update();
            }
        });
        this.updateHUD(scene);
        this.syncDevOrientationPanel();
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        // Same as Who We Are / Manufacturing / Product: smooth pan to Follow the arrow
        this._smoothLookToHotspotAfterVideo('follow_arrow_level2', { useHotspotPos: true });
    }

    /**
     * Gates as they will be after this stay-in-scene portal lands.
     * Used so destination sphereYaw/look match Navigate / same-scene flow media.
     */
    _gatesAfterPortal(hotspot) {
        const gates = this._receptionGatesSnapshot();
        if (!hotspot) return gates;

        if (hotspot.id === 'enter_hq' || hotspot.arriveReceptionLeft) {
            gates.leftArrived = true;
        }
        if (hotspot.arriveWhoWeAre) {
            gates.right = true;
            gates.rightArrived = true;
            gates.guidesCorridor = false;
            gates.liftArea = false;
        }
        if (hotspot.id === 'video_chro_welcome' || hotspot.arriveReceptionChro) {
            gates.leftArrived = true;
            gates.chroArrived = true;
        }
        if (hotspot.id === 'discover_what_guides' || hotspot.arriveGuidesCorridor) {
            gates.guidesCorridor = true;
            gates.rightArrived = true;
            gates.liftArea = false;
            gates.returnFromVmv = false;
        }
        if (hotspot.id === 'near_lift_for_vmv' || hotspot.arriveLiftVmv) {
            gates.guidesCorridor = true;
            gates.liftArea = true;
            gates.rightArrived = true;
            gates.returnFromVmv = false;
            gates.entranceRight = false;
        }
        if (hotspot.id === 'follow_arrow_level2' || hotspot.arriveReturnFromVmv) {
            gates.returnFromVmv = true;
            gates.liftArea = false;
            gates.guidesCorridor = true;
            gates.entranceRight = false;
            gates.level2 = false;
        }
        if (hotspot.id === 'follow_to_reception_right' || hotspot.arriveReceptionRightFromVmv) {
            gates.entranceRight = true;
            gates.returnFromVmv = false;
            gates.guidesCorridor = false;
            gates.liftArea = false;
            gates.chroArrived = false;
            gates.level2 = false;
            gates.level2Step = 0;
        }
        if (typeof hotspot.arriveLevel2Step === 'number') {
            gates.level2 = true;
            gates.level2Step = hotspot.arriveLevel2Step;
            gates.entranceRight = true;
            gates.returnFromVmv = false;
        }
        if (hotspot.stayInScene && hotspot.id === 'level2_kiosk') {
            gates.level2 = true;
            gates.level2Step = typeof hotspot.arriveLevel2Step === 'number' ? hotspot.arriveLevel2Step : 18;
        }
        return gates;
    }

    /**
     * Destination orientation for a same-scene next 360 — same source as Navigate.
     * Uses the portal's authored arrival look (lookPitch/lookYaw/sphereYaw), never the
     * current-sphere hotspot pitch/yaw (arrow position on the outgoing 360).
     *
     * Level 2 follow portals are special: their lookPitch/lookYaw are the CURRENT
     * sphere show-look (where the arrow appears), not the destination. Resolve those
     * via post-portal gates — same path as the navigation panel.
     */
    _portalDestinationOrientation(hotspot) {
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        const fallback = scene
            ? this._sceneOrientation(scene)
            : { pitch: 0, yaw: 0, sphereYaw: 0 };

        // Level 2 step arrivals — match Navigate (destination step show-look)
        if (
            hotspot
            && this.currentSceneId === 'reception'
            && typeof hotspot.arriveLevel2Step === 'number'
        ) {
            const flow = this._resolveReceptionFlowMedia(this._gatesAfterPortal(hotspot));
            if (flow) {
                return {
                    pitch: flow.lookPitch,
                    yaw: flow.lookYaw,
                    sphereYaw: flow.sphereYaw
                };
            }
        }

        // CEO 65_D — land using saved CEO look + FOV (never Reception enter_hq's lookFov)
        if (
            hotspot
            && this.currentSceneId === 'reception'
            && (hotspot.id === 'enter_hq' || hotspot.arriveReceptionLeft)
        ) {
            const flow = this._resolveReceptionFlowMedia({
                ...this._gatesAfterPortal(hotspot),
                tip: 'ceo'
            });
            if (flow) {
                return {
                    pitch: flow.lookPitch,
                    yaw: flow.lookYaw,
                    sphereYaw: flow.sphereYaw,
                    lookFov: flow.lookFov
                };
            }
        }

        // CHRO office (0088_D) — land on the TV front view + saved FOV
        if (
            hotspot
            && this.currentSceneId === 'reception'
            && (hotspot.id === 'video_chro_welcome' || hotspot.arriveReceptionChro)
        ) {
            const flow = this._resolveReceptionFlowMedia({
                ...this._gatesAfterPortal(hotspot),
                tip: 'chro'
            });
            if (flow) {
                return {
                    pitch: flow.lookPitch,
                    yaw: flow.lookYaw,
                    sphereYaw: flow.sphereYaw,
                    lookFov: flow.lookFov
                };
            }
        }

        // Screen 26 — land facing Main entrance CTA (same as Navigate), not arrival look*
        if (
            hotspot
            && this.currentSceneId === 'reception'
            && (hotspot.id === 'follow_to_reception_right' || hotspot.arriveReceptionRightFromVmv)
        ) {
            const flow = this._resolveReceptionFlowMedia(this._gatesAfterPortal(hotspot));
            if (flow) {
                return {
                    pitch: flow.lookPitch,
                    yaw: flow.lookYaw,
                    sphereYaw: flow.sphereYaw,
                    lookFov: flow.lookFov
                };
            }
        }

        // Authored arrival on the portal wins (e.g. Level 2 step lookPitch / lookYaw)
        if (
            hotspot
            && typeof hotspot.lookPitch === 'number'
            && typeof hotspot.lookYaw === 'number'
        ) {
            return {
                pitch: hotspot.lookPitch,
                yaw: hotspot.lookYaw,
                sphereYaw: typeof hotspot.sphereYaw === 'number' ? hotspot.sphereYaw : fallback.sphereYaw,
                lookFov: typeof hotspot.lookFov === 'number' ? hotspot.lookFov : null
            };
        }

        if (this.currentSceneId === 'reception' && hotspot) {
            const flow = this._resolveReceptionFlowMedia(this._gatesAfterPortal(hotspot));
            if (flow && flow.mediaUrl) {
                return {
                    pitch: flow.lookPitch,
                    yaw: flow.lookYaw,
                    sphereYaw: flow.sphereYaw,
                    lookFov: flow.lookFov
                };
            }
        }

        return {
            pitch: fallback.pitch,
            yaw: fallback.yaw,
            sphereYaw: typeof hotspot.sphereYaw === 'number' ? hotspot.sphereYaw : fallback.sphereYaw
        };
    }

    /** Swap reception to a still next-360 (e.g. left arrow → 65_D). */
    _playPortalTransitionImage(hotspot) {
        if (!hotspot || !hotspot.transitionImage || !this.viewer) return;
        if (this._sceneTransitioning || this.viewer.isTransitioning()) return;

        this._sceneTransitioning = true;
        const dissolveMs = 1800;
        const hotspotsLayer = document.getElementById('hotspots-layer');
        let nextElementsArmed = false;
        let overlaysArmed = false;
        let destinationOverlaysMounted = false;
        let outgoingOverlaysCleared = false;

        /** Incoming HTML CTAs. Mesh TV plates stay at full opacity once mounted under freeze. */
        const setIncomingElementsOpacity = (op) => {
            const v = Math.max(0, Math.min(1, Number(op) || 0));
            if (this.viewer && typeof this.viewer.setScreenOverlaysOpacity === 'function') {
                // Destination white TV plate is baked into freeze — never fade it to 0 mid-zoom
                if (destinationOverlaysMounted) {
                    this.viewer.setScreenOverlaysOpacity(1);
                } else {
                    this.viewer.setScreenOverlaysOpacity(v);
                }
            }
            if (hotspotsLayer) {
                hotspotsLayer.style.opacity = String(v);
                hotspotsLayer.style.visibility = v > 0.001 ? 'visible' : 'hidden';
                // Keep layer at pointer-events:none (CSS default) so 360 drag reaches the canvas.
                // Individual .hotspot-item elements still receive clicks via pointer-events:auto.
                hotspotsLayer.style.pointerEvents = '';
            }
        };
        const isReturnFromVmv = !!(hotspot.id === 'follow_arrow_level2' || hotspot.arriveReturnFromVmv);
        const isEntranceFromVmv = !!(hotspot.id === 'follow_to_reception_right' || hotspot.arriveReceptionRightFromVmv);

        /** Drop outgoing standees / TV meshes — must run before the destination 360 is revealed. */
        const clearOutgoingOverlays = () => {
            if (outgoingOverlaysCleared) return;
            outgoingOverlaysCleared = true;
            if (this.vmvPosterPanel && typeof this.vmvPosterPanel.setVisible === 'function') {
                this.vmvPosterPanel.setVisible(false);
            }
            if (this.whoWeAreStandee && typeof this.whoWeAreStandee.setVisible === 'function') {
                this.whoWeAreStandee.setVisible(false);
            }
            // Don't wipe destination CEO/CHRO white plates once mounted under freeze
            if (destinationOverlaysMounted) return;
            // sync([]) clears meshes and runs HTML hide helpers (clearScreenOverlays alone skips HTML)
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays([]);
            } else if (this.viewer && typeof this.viewer.clearScreenOverlays === 'function') {
                this.viewer.clearScreenOverlays();
            }
        };

        /** Mount destination TV plates (CEO white overlay etc.) into WebGL for freeze bake. */
        const mountDestinationScreenOverlays = () => {
            if (destinationOverlaysMounted) return;
            clearOutgoingOverlays();
            const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
            if (scene && this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
            }
            if (this.viewer && typeof this.viewer.setScreenOverlaysOpacity === 'function') {
                this.viewer.setScreenOverlaysOpacity(1);
            }
            // Destination must not keep a fading board from the previous sphere
            const onReception = this.currentSceneId === 'reception';
            const destNeedsWho = !!(onReception
                && this.receptionChroArrived
                && !this.receptionGuidesCorridorArrived
                && !this.receptionLiftAreaArrived
                && !this.receptionReturnFromVmv
                && !this.receptionEntranceRightArrived
                && !this.receptionLevel2Active);
            const destNeedsVmv = !!(onReception && this._activeVmvBoardId());
            if (!destNeedsVmv && this.vmvPosterPanel) this.vmvPosterPanel.setVisible(false);
            if (!destNeedsWho && this.whoWeAreStandee) this.whoWeAreStandee.setVisible(false);
            destinationOverlaysMounted = true;
            overlaysArmed = true;
        };

        /** Apply arrival gates + mount next-sphere elements, but keep HTML CTAs invisible. */
        const armNextSphereElements = ({ withOverlays = false } = {}) => {
            if (!nextElementsArmed) {
                nextElementsArmed = true;
                if (hotspot.id === 'enter_hq' || hotspot.arriveReceptionLeft) {
                    this.receptionLeftArrived = true;
                } else if (hotspot.id === 'video_chro_welcome' || hotspot.arriveReceptionChro) {
                    this.receptionChroArrived = true;
                } else if (hotspot.id === 'discover_what_guides' || hotspot.arriveGuidesCorridor) {
                    this.receptionGuidesCorridorArrived = true;
                    this.receptionRightArrived = true;
                    this.receptionLiftAreaArrived = false;
                    this.receptionReturnFromVmv = false;
                } else if (hotspot.id === 'near_lift_for_vmv' || hotspot.arriveLiftVmv) {
                    this.receptionGuidesCorridorArrived = true;
                    this.receptionLiftAreaArrived = true;
                    this.receptionRightArrived = true;
                    this.receptionReturnFromVmv = false;
                    this.receptionEntranceRightArrived = false;
                } else if (isReturnFromVmv) {
                    this.receptionGuidesCorridorArrived = true;
                    this.receptionLiftAreaArrived = false;
                    this.receptionLiftUnlocked = true;
                    this.receptionReturnFromVmv = true;
                    this.receptionEntranceRightArrived = false;
                    this.receptionLevel2Active = false;
                    this.receptionLevel2Step = 0;
                } else if (isEntranceFromVmv) {
                    this.receptionEntranceRightArrived = true;
                    this.receptionReturnFromVmv = false;
                    this.receptionGuidesCorridorArrived = false;
                    this.receptionLiftAreaArrived = false;
                    this.receptionChroArrived = false;
                } else if (typeof hotspot.arriveLevel2Step === 'number') {
                    this.receptionLevel2Active = true;
                    this.receptionLevel2Step = hotspot.arriveLevel2Step;
                    this.receptionEntranceRightArrived = true;
                    this.receptionReturnFromVmv = false;
                    this.receptionLiftAreaArrived = false;
                } else if (typeof hotspot.arriveLevel3Step === 'number') {
                    this.level3Step = hotspot.arriveLevel3Step;
                } else if (hotspot.arriveWhoWeAre) {
                    this.receptionRightUnlocked = true;
                    this.receptionRightArrived = true;
                    this.receptionGuidesCorridorArrived = false;
                    this.receptionLiftAreaArrived = false;
                } else if (hotspot.stayInScene) {
                    this.receptionRightArrived = true;
                }

                const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
                if (scene && this.hotspots) {
                    this.hotspots.setHotspots(this._buildHotspotList(scene));
                }
                if (typeof hotspot.arriveLevel3Step === 'number' && typeof this.syncLevel3HrHub === 'function') {
                    this.syncLevel3HrHub();
                }
            }
            if (withOverlays) {
                mountDestinationScreenOverlays();
            }
            // HTML CTAs stay hidden until in-phase; mesh TV plates keep opacity 1 once mounted
            setIncomingElementsOpacity(0);
        };

        // Destination gates (from portal) — if the next sphere shouldn't have a board, kill it before in-phase
        const destGates = this._gatesAfterPortal(hotspot);
        const destNeedsWho = !!(destGates.chroArrived
            && !destGates.guidesCorridor
            && !destGates.liftArea
            && !destGates.returnFromVmv
            && !destGates.entranceRight
            && !destGates.level2);
        const destNeedsVmv = this._destinationNeedsVmvBoard(destGates)
            || this._destinationNeedsVmvCorridorBoard(destGates);

        const beginHtmlCrossfade = () => {
            // Fade with dissolve only when the next scene still needs that board;
            // otherwise hide at veil start so it never ghosts onto the destination look.
            if (this.whoWeAreStandee && this.whoWeAreStandee.visible) {
                if (destNeedsWho) this.whoWeAreStandee.beginSceneCrossfade();
                else this.whoWeAreStandee.setVisible(false);
            }
            if (this.vmvPosterPanel && this.vmvPosterPanel.visible) {
                if (destNeedsVmv) this.vmvPosterPanel.beginSceneCrossfade();
                else this.vmvPosterPanel.setVisible(false);
            }
            // Mesh TVs: dissolve fades opacity; clear before destination reveal below
        };
        const armDestinationGuideUnderFreeze = () => {
            // Mount next-sphere guide + white TV plate BEFORE the zoom fade,
            // so freeze recapture / live WebGL both show them through the dissolve.
            armNextSphereElements({ withOverlays: true });
            // HTML CTAs stay hidden; mesh TV already at opacity 1 via mountDestinationScreenOverlays
            if (hotspotsLayer) {
                hotspotsLayer.style.opacity = '0';
                hotspotsLayer.style.visibility = 'hidden';
            }
            if (this.viewer && typeof this.viewer.whenSceneVideoAvatarsReady === 'function') {
                // Best-effort sync stick (poster cache / PNG / warm video) before recapture
                const list = (this.viewer._sceneAvatars || []).filter((e) => e && e.isVideo);
                list.forEach((e) => {
                    if (!e._hasPoster) {
                        this.viewer._stickAvatarFirstFrame(e, e._videoSrc || e._videoUrl);
                    }
                    if (e.mesh && e._wantVisible !== false) e.mesh.visible = true;
                    e._posterHold = true;
                });
            }
            // Wait for lobby / reception map textures so freeze recapture never
            // bakes a white untextured plate over the wall display.
            if (this.viewer && typeof this.viewer.whenScreenOverlaysReady === 'function') {
                return this.viewer.whenScreenOverlaysReady(1500);
            }
        };

        const progressHtmlCrossfade = (_progress, outgoingOp, meta = {}) => {
            if (this.whoWeAreStandee) this.whoWeAreStandee.setCrossfadeOpacity(outgoingOp);
            if (this.vmvPosterPanel) this.vmvPosterPanel.setCrossfadeOpacity(outgoingOp);

            // Fallback if onDestinationReady did not run (older dissolve path)
            if (!nextElementsArmed) {
                armDestinationGuideUnderFreeze();
            }

            // Camera already aims at the destination during dissolve — drop previous boards
            // into the veil so they never sit on the next 360 (return / corridor / entrance).
            const veilOp = typeof meta.veilOp === 'number' ? meta.veilOp : 0;
            if (meta.phase === 'in' || outgoingOp < 0.2 || veilOp > 0.85) {
                clearOutgoingOverlays();
            }

            if (meta.phase === 'in') {
                armNextSphereElements({ withOverlays: true });
                setIncomingElementsOpacity(meta.incomingOp);
            }

            // Dissolve out-phase fades overlay opacity — keep destination white TV solid
            if (destinationOverlaysMounted && this.viewer
                && typeof this.viewer.setScreenOverlaysOpacity === 'function') {
                this.viewer.setScreenOverlaysOpacity(1);
            }
        };
        const endHtmlCrossfade = () => {
            if (this.whoWeAreStandee) this.whoWeAreStandee.endSceneCrossfade();
            if (this.vmvPosterPanel) this.vmvPosterPanel.endSceneCrossfade();
            clearOutgoingOverlays();
        };
        // Decode-warm next guide while the dissolve runs (same clip for 04/05)
        if (this.viewer && typeof this.viewer.preloadSceneAvatarVideo === 'function') {
            this.viewer.preloadSceneAvatarVideo('assets/video/guide_character.mp4?v=10');
        }
        // Defer PLAYBACK only — first-frame poster must stay stuck through zoom in/out
        if (this.viewer) this.viewer._deferVideoAvatarReveal = true;

        // Keep outgoing 3D avatars + CEO/CHRO/Who/VMV screen overlays visible so they
        // stay glued inside the outgoing 360 during the zoom/dissolve transition.
        // Only hide HTML CTAs so floating buttons don't distract during camera motion;
        // armNextSphereElements() swaps avatars/overlays cleanly under the peak veil.
        if (hotspotsLayer) {
            hotspotsLayer.style.opacity = '0';
            hotspotsLayer.style.visibility = 'hidden';
        }
        this.hideReceptionTip();
        this.stopWelcomeEnterAudio();
        this.stopCeoIntroAudio();
        this.stopChroIntroAudio();

        // Same-scene destination orientation (sphere rotation + look) from flow media
        const destOrient = this._portalDestinationOrientation(hotspot);
        const lookPitch = destOrient.pitch;
        const lookYaw = destOrient.yaw;
        const sphereYaw = destOrient.sphereYaw;
        const landFov = typeof destOrient.lookFov === 'number'
            ? destOrient.lookFov
            : (typeof hotspot.lookFov === 'number' ? hotspot.lookFov : this.viewer.maxFov);
        const imageUrl = (this.assets && typeof this.assets.getUrl === 'function')
            ? this.assets.getUrl(hotspot.transitionImage)
            : hotspot.transitionImage;

        const finish = () => {
            this._sceneTransitioning = false;
            clearOutgoingOverlays();
            // Ensure next elements are armed + fully visible with the clear 360
            armNextSphereElements({ withOverlays: true });
            setIncomingElementsOpacity(1);

            // Tips / CTAs first (still deferred VO) — guide audio only after settle
            if (hotspot.id === 'enter_hq' || hotspot.arriveReceptionLeft) {
                this.revealReceptionLeftArrival();
            } else if (hotspot.id === 'video_chro_welcome' || hotspot.arriveReceptionChro) {
                this.revealReceptionChroArrival();
            } else if (hotspot.id === 'discover_what_guides' || hotspot.arriveGuidesCorridor) {
                this.revealGuidesCorridor(hotspot);
            } else if (hotspot.id === 'near_lift_for_vmv' || hotspot.arriveLiftVmv) {
                this.revealLiftAreaForVmv(hotspot);
            } else if (isReturnFromVmv) {
                this.revealReturnFromVmv(hotspot);
            } else if (isEntranceFromVmv) {
                this.revealReceptionRightFromVmv(hotspot);
            } else if (typeof hotspot.arriveLevel2Step === 'number') {
                this.revealLevel2Step(hotspot.arriveLevel2Step);
            } else if (typeof hotspot.arriveLevel3Step === 'number') {
                if (typeof this.revealLevel3Step === 'function') {
                    this.revealLevel3Step(hotspot.arriveLevel3Step);
                } else {
                    this.level3Step = hotspot.arriveLevel3Step;
                }
            } else if (hotspot.stayInScene) {
                this.revealReceptionRightArrival();
            }
            setIncomingElementsOpacity(1);

            // Only re-pin standees that belong on the destination (never revive after return)
            requestAnimationFrame(() => {
                if (this.vmvPosterPanel && this.vmvPosterPanel.visible) {
                    this.vmvPosterPanel.update();
                }
                if (this.whoWeAreStandee && this.whoWeAreStandee.visible) {
                    this.whoWeAreStandee.update();
                }
            });

            // Guide VO after transition + one paint — never under the zoom dissolve
            const revealGuides = () => {
                if (this.viewer && this.viewer._transitioning) {
                    this.viewer._pendingGuideReveal = true;
                    return;
                }
                if (this.viewer && typeof this.viewer.revealSceneVideoAvatars === 'function') {
                    this.viewer.revealSceneVideoAvatars();
                }
            };
            requestAnimationFrame(() => {
                if (this.viewer && typeof this.viewer.whenSceneVideoAvatarsReady === 'function') {
                    this.viewer.whenSceneVideoAvatarsReady(400).then(revealGuides, revealGuides);
                } else {
                    revealGuides();
                }
            });
        };

        this.viewer.transitionSphere({
            mediaType: 'image',
            url: imageUrl,
            targetPitch: lookPitch,
            targetYaw: lookYaw,
            sphereYaw,
            targetFov: landFov,
            dissolveDuration: dissolveMs,
            keepLookDuringFade: false,
            onDissolveStart: beginHtmlCrossfade,
            // Stick guide under freeze, then re-freeze destination+poster for the zoom
            onDestinationReady: armDestinationGuideUnderFreeze,
            recaptureFreezeAfterDestination: true,
            // Keep next 360 + guide readable (old path blacked them out mid-zoom)
            veilStrength: 0.28,
            onDissolveProgress: progressHtmlCrossfade,
            onSwapped: () => {
                if (typeof landFov === 'number' && typeof this.viewer.setFov === 'function') {
                    this.viewer.setFov(landFov, true);
                }
                this.syncDevOrientationPanel();
            }
        }).then(() => {
            endHtmlCrossfade();
            finish();
        }).catch((err) => {
            console.error('Portal sphere transition failed:', err);
            endHtmlCrossfade();
            finish();
        });
    }

    /**
     * Portal transition — still image (e.g. 65_D) or video (e.g. Lift_4k.mov).
     * Stays on that 360 — does not auto-advance to another scene.
     */
    playPortalTransitionVideo(hotspot) {
        if (!hotspot) return;
        if (this._sceneTransitioning || (this.viewer && this.viewer.isTransitioning())) return;

        // Still next-360 swap (left reception → 65_D)
        if (hotspot.transitionImage) {
            this._playPortalTransitionImage(hotspot);
            return;
        }

        // Stay on current 360 — no media swap; still aim at hotspot next-scene look
        if ((hotspot.stayInScene || hotspot.arriveLiftVmv) && !hotspot.transitionVideo) {
            const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
            const orient = scene ? this._sceneOrientation(scene) : null;
            const lookPitch = typeof hotspot.lookPitch === 'number'
                ? hotspot.lookPitch
                : (orient ? orient.pitch : (typeof hotspot.pitch === 'number' ? hotspot.pitch : -1));
            const lookYaw = typeof hotspot.lookYaw === 'number'
                ? hotspot.lookYaw
                : (orient ? orient.yaw : (typeof hotspot.yaw === 'number' ? hotspot.yaw : 212));
            if (this.viewer && typeof this.viewer.setLookAt === 'function') {
                this.viewer.setLookAt(lookPitch, lookYaw);
            }
            if (hotspot.arriveLiftVmv) {
                this.revealLiftAreaForVmv(hotspot);
            } else {
                this.revealReceptionRightArrival();
            }
            return;
        }

        if (!hotspot.transitionVideo) return;

        this._sceneTransitioning = true;
        this.hotspots.setHotspots([]);
        // Drop glued TV / screen overlays so they don't stick onto the lift 360
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
            this.viewer.syncScreenOverlays([]);
        }
        this.hideReceptionTip();
        this.stopWelcomeEnterAudio();
        this.stopCeoIntroAudio();
        this.stopChroIntroAudio();

        const stayInScene = !!hotspot.stayInScene;
        const arriveLiftVmv = !!hotspot.arriveLiftVmv;
        const arriveAtTargetScene = () => {
            this._sceneTransitioning = false;
            if (arriveLiftVmv) {
                // Keep Lift_4k looping; reveal VMV hotspot + iceberg board on it
                this.revealLiftAreaForVmv(hotspot);
                return;
            }
            if (stayInScene) {
                this.revealReceptionRightArrival();
                return;
            }
            // Level 2 — drop into target reception (load scene media + hotspots)
            if (hotspot.targetScene && hotspot.loadTargetScene) {
                this.goToScene(hotspot.targetScene, { fromHotspot: hotspot });
                return;
            }
            // Update scene state / HUD only — keep the lift 360 playing (no media swap)
            if (hotspot.targetScene) {
                this.currentSceneId = hotspot.targetScene;
                this.visitedScenes.add(hotspot.targetScene);
                const scene = window.COURSE_DATA.scenes[hotspot.targetScene];
                if (scene) {
                    // Lift 360 stay — no hotspots / no TV overlays
                    this.hotspots.setHotspots([]);
                    if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                        this.viewer.syncScreenOverlays([]);
                    }
                    this.updateHUD(scene);
                    this.syncDevOrientationPanel();
                    if (this.devPanelOpen) this.refreshDevHotspotList();
                }
            }
        };

        const lookPitch = typeof hotspot.lookPitch === 'number'
            ? hotspot.lookPitch
            : (typeof hotspot.pitch === 'number' ? hotspot.pitch : 0);
        const lookYaw = typeof hotspot.lookYaw === 'number'
            ? hotspot.lookYaw
            : (typeof hotspot.yaw === 'number' ? hotspot.yaw : 0);

        const targetScene = !stayInScene && !arriveLiftVmv && hotspot.targetScene
            ? window.COURSE_DATA.scenes[hotspot.targetScene]
            : window.COURSE_DATA.scenes[this.currentSceneId];
        const orient = (arriveLiftVmv || !targetScene)
            ? { pitch: lookPitch, yaw: lookYaw, sphereYaw: 0 }
            : this._sceneOrientation(targetScene);

        this.viewer.setMinZoom();
        this.viewer.loadVideo(
            hotspot.transitionVideo,
            (video) => {
                if (!video) {
                    console.warn('360 transition video failed');
                    this._sceneTransitioning = false;
                    if (arriveLiftVmv) this.revealLiftAreaForVmv(hotspot);
                    else if (stayInScene) this.revealReceptionRightArrival();
                    return;
                }
                // Keep looping on the lift — no auto jump to the next still scene
                video.loop = true;
                try {
                    video.currentTime = 0;
                    const playPromise = video.play();
                    if (playPromise && typeof playPromise.catch === 'function') {
                        playPromise.catch(() => { /* ignore autoplay block */ });
                    }
                } catch (e) { /* ignore */ }
                arriveAtTargetScene();
            },
            {
                loop: true,
                muted: true,
                sphereYaw: orient.sphereYaw,
                targetPitch: orient.pitch,
                targetYaw: orient.yaw,
                targetFov: this.viewer.maxFov
            }
        );
    }

    /** After discover_what_guides — show near-lift arrow on corridor 360 (0062). */
    revealGuidesCorridor(hotspot) {
        this.receptionGuidesCorridorArrived = true;
        this.receptionRightArrived = true;
        this.receptionLiftAreaArrived = false;
        this.receptionReturnFromVmv = false;
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        // Look already settled by transitionSphere — do not snap
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
        }
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function' && scene) {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        // 0062 corridor — no CHRO / Who We Are; keep corridor Vision board if gated on
        if (this.whoWeAreStandee && typeof this.whoWeAreStandee.setVisible === 'function') {
            this.whoWeAreStandee.setVisible(false);
        }
        this.hideGuideCharacter(true);
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        this.syncDevOrientationPanel();
        this.hideReceptionTip();
    }

    /** Show Vision, Mission & Values hotspot on near-lift 360 (0063). */
    revealLiftAreaForVmv(hotspot) {
        this.receptionGuidesCorridorArrived = true;
        this.receptionLiftAreaArrived = true;
        this.receptionRightArrived = true;
        this.receptionReturnFromVmv = false;
        this.receptionEntranceRightArrived = false;
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        // Look already settled by transitionSphere — do not snap
        if (scene && this.hotspots) {
            // Hide Tariq + name while the VMV play hotspot is on screen
            const list = this._buildHotspotList(scene).map((h) => {
                if (h.id === 'welcome_guide' || h.id === 'welcome_guide_name') {
                    return { ...h, hidden: true };
                }
                return h;
            });
            this.hotspots.setHotspots(list);
        }
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function' && scene) {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        // Lift area — only VMV board; never keep Who We Are standee from 60_D
        if (this.whoWeAreStandee && typeof this.whoWeAreStandee.setVisible === 'function') {
            this.whoWeAreStandee.setVisible(false);
        }
        this.hideGuideCharacter(true);
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        this.syncDevOrientationPanel();
        this.hideReceptionTip();
    }

    /**
     * After "Return to the reception back" — land on corridor 0062 and show
     * Follow the arrow (same spot as lift-area follow) toward reception right.
     */
    revealReturnFromVmv(hotspot) {
        this.receptionGuidesCorridorArrived = true;
        this.receptionLiftAreaArrived = false;
        this.receptionLiftUnlocked = true;
        this.receptionReturnFromVmv = true;
        this.receptionEntranceRightArrived = false;
        this.receptionLevel2Active = false;
        this.receptionLevel2Step = 0;
        // Corridor 0062 — Vision / Mission / Values board must not remain on screen
        if (this.vmvPosterPanel && typeof this.vmvPosterPanel.setVisible === 'function') {
            this.vmvPosterPanel.setVisible(false);
        }
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
        }
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function' && scene) {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        if (this.whoWeAreStandee && typeof this.whoWeAreStandee.setVisible === 'function') {
            this.whoWeAreStandee.setVisible(false);
        }
        this.hideGuideCharacter(true);
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        this.syncDevOrientationPanel();
        this.hideReceptionTip();
    }

    /**
     * Follow the arrow from 0062 → reception right entrance (0059_D).
     * Entrance lobby only — no Who We Are standee / CHRO screens.
     */
    revealReceptionRightFromVmv(hotspot) {
        this.receptionReturnFromVmv = false;
        this.receptionEntranceRightArrived = true;
        this.receptionGuidesCorridorArrived = false;
        this.receptionLiftAreaArrived = false;
        this.receptionLiftUnlocked = true;
        // Not the CHRO / Who We Are 60_D beat
        this.receptionChroArrived = false;
        this.receptionRightArrived = true;
        this.receptionRightUnlocked = true;
        this.receptionVmvEntryUnlocked = true;
        this.receptionLevel2Active = false;
        this.receptionLevel2Step = 0;

        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        const rightHs = hotspot
            || ((scene && scene.hotspots) || []).find((h) => h.id === 'follow_to_reception_right');
        const mediaUrl = (rightHs && rightHs.transitionImage)
            || 'assets/images/CAM_20261123095245_0059_D.JPG';
        const sphereYaw = typeof (rightHs && rightHs.sphereYaw) === 'number' ? rightHs.sphereYaw : 0;
        const lookPitch = typeof (rightHs && rightHs.lookPitch) === 'number' ? rightHs.lookPitch : 2;
        const lookYaw = typeof (rightHs && rightHs.lookYaw) === 'number' ? rightHs.lookYaw : 91;
        const resolvedUrl = (this.assets && typeof this.assets.getUrl === 'function')
            ? this.assets.getUrl(mediaUrl)
            : mediaUrl;

        // Keep flow media on 0059_D (do not fall back to 57_D / 60_D)
        this._flowMediaKey = `image|${resolvedUrl}`;
        this._flowMediaSig = `${this._flowMediaKey}|${sphereYaw}|${lookPitch}|${lookYaw}`;
        this._flowPendingOrient = { sphereYaw, lookPitch, lookYaw };

        if (this.viewer) {
            if (typeof this.viewer.setSphereRotationY === 'function') {
                this.viewer.setSphereRotationY(sphereYaw);
            }
            if (typeof this.viewer.setLookAt === 'function') {
                this.viewer.setLookAt(lookPitch, lookYaw);
            }
            // Ensure full 0059_D is on the sphere (covers stale preview / missed portal swap)
            if (typeof this.viewer.loadTexture === 'function') {
                this.viewer.loadTexture(resolvedUrl, () => this.syncDevOrientationPanel(), {
                    sphereYaw,
                    targetPitch: lookPitch,
                    targetYaw: lookYaw,
                    targetFov: this.viewer.maxFov,
                    hardCut: true
                });
            }
        }

        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
        }
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function' && scene) {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        if (this.vmvPosterPanel && typeof this.vmvPosterPanel.setVisible === 'function') {
            this.vmvPosterPanel.setVisible(false);
        }
        if (this.whoWeAreStandee && typeof this.whoWeAreStandee.setVisible === 'function') {
            this.whoWeAreStandee.setVisible(false);
        }
        this.hideGuideCharacter(false);
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        this.syncDevOrientationPanel();
        this.hideReceptionTip();
        this.updateHUD(scene);
    }

    showReceptionTip(html, { animate = true, showAvatar = false } = {}) {
        const stack = document.getElementById('reception-welcome-stack');
        const tip = document.getElementById('reception-welcome-tip');
        if (!stack || !tip) return;
        const textEl = tip.querySelector('.reception-tip-text');
        if (textEl) textEl.innerHTML = html;

        if (this._receptionTipTimer) {
            clearTimeout(this._receptionTipTimer);
            this._receptionTipTimer = null;
        }

        stack.hidden = false;
        stack.classList.remove('visible');

        // showAvatar: false | true | 'half' | 'full'
        // 04 Reception → half (curve cut); CEO Welcome → full body
        if (showAvatar === 'half' || showAvatar === true) {
            this.startTipAvatar(showAvatar === true ? 'full' : 'half');
        } else if (showAvatar === 'full') {
            this.startTipAvatar('full');
        } else {
            this.stopTipAvatar();
        }

        this.applyTipPlacementStyles();

        if (!animate) {
            stack.classList.add('visible');
            return;
        }
        // Hide → slide in from bottom-left
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                stack.classList.add('visible');
            });
        });
    }

    hideReceptionTip() {
        const stack = document.getElementById('reception-welcome-stack');
        if (stack) {
            stack.classList.remove('visible');
            stack.hidden = true;
        }
        this.stopTipAvatar();
    }

    _guideCharacterUrl() {
        const path = 'assets/video/guide_character.mp4?v=10';
        return this.resolveMediaUrl ? this.resolveMediaUrl(path) : path;
    }

    _paintGuideVideoFrame(video, canvas) {
        if (!video || !canvas || video.readyState < 2) return false;
        const vw = video.videoWidth || 360;
        const vh = video.videoHeight || 640;
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(vw, vh));
        const w = Math.max(2, Math.round(vw * scale));
        const h = Math.max(2, Math.round(vh * scale));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return false;
        ctx.clearRect(0, 0, w, h);
        // Mirror horizontally to match 360 guide plates
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();
        this.keyBlackBackground(ctx, w, h);
        return true;
    }

    stopTipAvatar() {
        this._tipAvatarKeying = false;
        this._tipAvatarIdleLoop = false;
        if (this._tipAvatarRaf) {
            cancelAnimationFrame(this._tipAvatarRaf);
            this._tipAvatarRaf = null;
        }
        const avatar = document.getElementById('reception-tip-avatar');
        if (avatar) {
            avatar.hidden = true;
            avatar.classList.remove('is-half-body');
            avatar.style.setProperty('--guide-curve-cut', '0%');
        }
        const video = document.getElementById('reception-tip-avatar-video');
        if (video) {
            video.pause();
            video.muted = true;
            try { video.playbackRate = 1; } catch (_) { /* ignore */ }
            try { video.currentTime = 0; } catch (_) { /* ignore */ }
        }
        this.stopCeoIntroAudio();
    }

    startTipAvatar(mode = 'full') {
        const avatar = document.getElementById('reception-tip-avatar');
        const video = document.getElementById('reception-tip-avatar-video');
        const canvas = document.getElementById('reception-tip-avatar-canvas');
        const img = document.getElementById('reception-tip-avatar-img');
        if (!avatar || !canvas) return;

        const nextMode = mode === 'half' ? 'half' : 'full';
        this.stopLevel2GuideHud();
        this._muteSceneGuideVideos();
        // Already running in this mode — keep VO / idle loop continuous across HUD refreshes
        if (this._tipAvatarKeying && this._tipAvatarMode === nextMode && !avatar.hidden) {
            this.applyTipPlacementStyles();
            return;
        }

        this.stopTipAvatar();
        this._tipAvatarMode = nextMode;
        avatar.hidden = false;
        this._tipAvatarKeying = true;
        this._tipAvatarIdleLoop = false;
        this.applyTipPlacementStyles();

        const paintLoop = () => {
            if (!this._tipAvatarKeying) return;
            if (video && video.readyState >= 2) {
                this._paintGuideVideoFrame(video, canvas);
            } else if (img && img.complete && img.naturalWidth > 0) {
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                const iw = img.naturalWidth;
                const ih = img.naturalHeight;
                const maxSide = 720;
                const scale = Math.min(1, maxSide / Math.max(iw, ih));
                const w = Math.max(2, Math.round(iw * scale));
                const h = Math.max(2, Math.round(ih * scale));
                if (canvas.width !== w || canvas.height !== h) {
                    canvas.width = w;
                    canvas.height = h;
                }
                ctx.clearRect(0, 0, w, h);
                ctx.save();
                ctx.translate(w, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(img, 0, 0, w, h);
                ctx.restore();
                this.keyBlackBackground(ctx, w, h);
            }
            this._tipAvatarRaf = requestAnimationFrame(paintLoop);
        };

        if (video) {
            const src = this._guideCharacterUrl();
            if (!video.getAttribute('src') || !String(video.src || '').includes('guide_character')) {
                video.src = src;
            }
            // Same as L2 HUD: full play once with VO, then last 2s @ 0.5×
            video.loop = false;
            video.playsInline = true;
            video.volume = 1;

            const LAST_LOOP_SEC = 1;
            const IDLE_RATE = 0.5;

            const tryPlayFull = () => {
                if (!this._tipAvatarKeying) return;
                this._tipAvatarIdleLoop = false;
                try { video.playbackRate = 1; } catch (_) { /* ignore */ }
                video.muted = !!this.isAudioMuted;
                const p = video.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => {
                        const unlock = () => {
                            video.muted = !!this.isAudioMuted;
                            video.play().catch(() => {});
                            window.removeEventListener('pointerdown', unlock, true);
                        };
                        window.addEventListener('pointerdown', unlock, true);
                    });
                }
                paintLoop();
            };

            const restartLastLoop = () => {
                if (!this._tipAvatarKeying || !video) return;
                const dur = Number(video.duration);
                if (!Number.isFinite(dur) || dur <= 0) return;
                const start = Math.max(0, dur - LAST_LOOP_SEC);
                this._tipAvatarIdleLoop = true;
                try { video.currentTime = start; } catch (_) { /* ignore */ }
                try { video.playbackRate = IDLE_RATE; } catch (_) { /* ignore */ }
                video.muted = !!this.isAudioMuted;
                video.play().catch(() => {});
            };

            if (!video._tipGuidePlaybackBound) {
                video._tipGuidePlaybackBound = true;
                video.addEventListener('ended', () => {
                    if (!this._tipAvatarKeying) return;
                    restartLastLoop();
                });
                video.addEventListener('timeupdate', () => {
                    if (!this._tipAvatarIdleLoop || !this._tipAvatarKeying) return;
                    const dur = Number(video.duration);
                    if (!Number.isFinite(dur) || dur <= 0) return;
                    if (video.currentTime >= dur - 0.08) {
                        const start = Math.max(0, dur - LAST_LOOP_SEC);
                        try { video.currentTime = start; } catch (_) { /* ignore */ }
                        try { video.playbackRate = IDLE_RATE; } catch (_) { /* ignore */ }
                        if (video.paused) video.play().catch(() => {});
                    }
                });
            }

            if (video.readyState >= 2) tryPlayFull();
            else video.addEventListener('loadeddata', tryPlayFull, { once: true });
            video.addEventListener('error', () => {
                console.warn('Guide character video failed — falling back to tip PNG');
                paintLoop();
            }, { once: true });
        } else {
            paintLoop();
        }
    }

    /** Level 2 — on-screen tip/HUD guide (retired with Manufacturing step). */
    _shouldShowLevel2GuideHud() {
        return false;
    }

    stopLevel2GuideHud() {
        this._level2GuideKeying = false;
        this._level2GuideIdleLoop = false;
        this._level2GuideSeeking = false;
        if (this._level2GuideLoopTimer) {
            clearTimeout(this._level2GuideLoopTimer);
            this._level2GuideLoopTimer = null;
        }
        if (this._level2GuideRaf) {
            cancelAnimationFrame(this._level2GuideRaf);
            this._level2GuideRaf = null;
        }
        const hud = document.getElementById('level2-guide-hud');
        if (hud) {
            hud.classList.remove('is-visible');
            hud.hidden = true;
            hud.setAttribute('aria-hidden', 'true');
        }
        const video = document.getElementById('level2-guide-hud-video');
        if (video) {
            video.pause();
            video.muted = true;
            try { video.playbackRate = 1; } catch (_) { /* ignore */ }
            try { video.currentTime = 0; } catch (_) { /* ignore */ }
        }
        // Restore 360 guide audio if one is visible again
        if (this.viewer && typeof this.viewer._syncVideoAvatarAudio === 'function') {
            this.viewer._syncVideoAvatarAudio();
        }
    }

    /** Mute/pause all stuck-360 video guides (avoids double VO with L2 HUD). */
    _muteSceneGuideVideos() {
        const list = (this.viewer && this.viewer._sceneAvatars) || [];
        list.forEach((entry) => {
            if (!entry || !entry.isVideo || !entry.videoEl) return;
            entry._videoIdleLoop = false;
            if (entry._videoLoopTimer) {
                clearTimeout(entry._videoLoopTimer);
                entry._videoLoopTimer = null;
            }
            entry.videoEl.pause();
            entry.videoEl.muted = true;
        });
    }

    /** Pause 360 guide VO while CEO/CHRO video modal is open — keep last frame stuck. */
    _pauseSceneGuideVideosForModal() {
        const list = (this.viewer && this.viewer._sceneAvatars) || [];
        list.forEach((entry) => {
            if (!entry || !entry.isVideo || !entry.videoEl) return;
            entry._pausedForModal = true;
            entry._videoIdleLoop = false;
            if (entry._videoLoopTimer) {
                clearTimeout(entry._videoLoopTimer);
                entry._videoLoopTimer = null;
            }
            try { entry.videoEl.pause(); } catch (_) { /* ignore */ }
            entry.videoEl.muted = true;
            entry._videoPlaying = false;
            entry._posterHold = true;
        });
    }

    /** Resume 360 guide after CEO/CHRO modal closes (continue from pause). */
    _resumeSceneGuideVideosAfterModal() {
        const list = (this.viewer && this.viewer._sceneAvatars) || [];
        list.forEach((entry) => {
            if (!entry || !entry.isVideo || !entry.videoEl) return;
            const wasPaused = !!entry._pausedForModal;
            entry._pausedForModal = false;
            if (!entry.mesh || entry._wantVisible === false) return;
            // Remount after unlock may leave mesh flag off — force visible for CEO guide
            entry.mesh.visible = true;
            entry._posterHold = false;
            entry._videoPlaying = true;
            entry.videoEl.muted = !!this.isAudioMuted;
            entry.videoEl.volume = 1;
            const video = entry.videoEl;
            if (video.ended) {
                if (this.viewer && typeof this.viewer._restartVideoAvatarIdleLoop === 'function') {
                    this.viewer._restartVideoAvatarIdleLoop(entry);
                }
                return;
            }
            // Always kick play after modal — remounted entries may lack _pausedForModal
            if (wasPaused || video.paused) {
                video.play().catch(() => {});
            }
        });
    }

    /**
     * Snap L2 HUD video to last 2s @ 0.5×.
     * Never call play() while ended without a completed seek — browsers restart from 0.
     */
    _seekLevel2GuideToIdle(video) {
        if (!video || !this._level2GuideKeying) return;
        const LAST_LOOP_SEC = 1;
        const IDLE_RATE = 0.5;
        const dur = Number(video.duration);
        if (!Number.isFinite(dur) || dur <= 0) return;
        const start = Math.max(0, dur - LAST_LOOP_SEC);
        this._level2GuideIdleLoop = true;

        // Already in the idle window and playing — just keep rate
        if (!video.ended
            && video.currentTime >= start - 0.02
            && video.currentTime < dur - 0.12
            && !video.paused) {
            try { video.playbackRate = IDLE_RATE; } catch (_) { /* ignore */ }
            return;
        }

        if (this._level2GuideSeeking) return;
        this._level2GuideSeeking = true;

        if (this._level2GuideLoopTimer) {
            clearTimeout(this._level2GuideLoopTimer);
            this._level2GuideLoopTimer = null;
        }

        const finish = () => {
            this._level2GuideSeeking = false;
            if (!this._level2GuideKeying) return;
            // Hard-verify we landed in the last 2s (not 0)
            if (video.currentTime < start - 0.25) {
                try { video.currentTime = start; } catch (_) { /* ignore */ }
            }
            try { video.playbackRate = IDLE_RATE; } catch (_) { /* ignore */ }
            video.muted = !!this.isAudioMuted;
            video.volume = 1;
            if (video.paused || video.ended) {
                video.play().catch(() => {});
            }
        };

        try { video.pause(); } catch (_) { /* ignore */ }

        const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            if (this._level2GuideLoopTimer) {
                clearTimeout(this._level2GuideLoopTimer);
                this._level2GuideLoopTimer = null;
            }
            finish();
        };
        video.addEventListener('seeked', onSeeked);
        try {
            video.currentTime = start;
        } catch (_) {
            video.removeEventListener('seeked', onSeeked);
            finish();
            return;
        }
        this._level2GuideLoopTimer = setTimeout(() => {
            video.removeEventListener('seeked', onSeeked);
            this._level2GuideLoopTimer = null;
            // Only finish if seek roughly succeeded; otherwise retry once
            if (video.currentTime < start - 0.5) {
                try { video.currentTime = start; } catch (_) { /* ignore */ }
                this._level2GuideLoopTimer = setTimeout(finish, 120);
            } else {
                finish();
            }
        }, 400);
    }

    /** Stick first keyed frame on the L2 HUD canvas (poster / warm video) before play. */
    _stickLevel2GuidePoster(canvas) {
        if (!canvas) return false;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return false;

        const paintSource = (source) => {
            const sw = source.videoWidth || source.naturalWidth || source.width || 0;
            const sh = source.videoHeight || source.naturalHeight || source.height || 0;
            if (!sw || !sh) return false;
            const maxSide = 720;
            const scale = Math.min(1, maxSide / Math.max(sw, sh));
            const w = Math.max(2, Math.round(sw * scale));
            const h = Math.max(2, Math.round(sh * scale));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
            ctx.clearRect(0, 0, w, h);
            ctx.save();
            ctx.translate(w, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(source, 0, 0, w, h);
            ctx.restore();
            this.keyBlackBackground(ctx, w, h);
            return true;
        };

        // Warmed keyed poster from viewer cache
        if (this.viewer && typeof this.viewer._getWarmedAvatarPoster === 'function') {
            const warmed = this.viewer._getWarmedAvatarPoster('assets/video/guide_character.mp4?v=10');
            if (warmed && paintSource(warmed)) return true;
        }

        // Static poster PNG primed at asset load
        const posterUrl = (this.assets && typeof this.assets.getUrl === 'function')
            ? this.assets.getUrl('assets/video/guide_character_poster.png?v=3')
            : 'assets/video/guide_character_poster.png?v=3';
        const map = (this.viewer && this.viewer._avatarPosterImages) || null;
        const img = map && (map.get(posterUrl)
            || map.get('assets/video/guide_character_poster.png?v=3')
            || map.get('assets/video/guide_character_poster.png'));
        if (img && img.complete && img.naturalWidth > 0 && paintSource(img)) return true;

        const video = document.getElementById('level2-guide-hud-video');
        if (video && video.readyState >= 2 && paintSource(video)) return true;
        return false;
    }

    startLevel2GuideHud({ force = false, silent = false } = {}) {
        if (!force && !this._shouldShowLevel2GuideHud()) {
            this.stopLevel2GuideHud();
            return;
        }
        const hud = document.getElementById('level2-guide-hud');
        const video = document.getElementById('level2-guide-hud-video');
        const canvas = document.getElementById('level2-guide-hud-canvas');
        if (!hud || !canvas) return;

        this.applyLevel2GuidePlacementStyles();
        hud.hidden = false;
        hud.setAttribute('aria-hidden', 'false');
        requestAnimationFrame(() => hud.classList.add('is-visible'));

        // Stick first frame immediately (Navigate hard-cut often plays after gesture ends)
        this._stickLevel2GuidePoster(canvas);

        // Same VO rules as 360 guide — don't let both speak
        this._muteSceneGuideVideos();

        this._level2GuideSilent = !!silent;

        const needsRestart = !this._level2GuideKeying
            || (video && video.paused && !this._level2GuideIdleLoop && video.currentTime < 0.05);
        if (this._level2GuideKeying && !needsRestart) {
            // Already running — keep paint; unmute only when leaving silent prime
            if (!silent && video) {
                video.muted = !!this.isAudioMuted;
                video.volume = 1;
                if (video.paused) video.play().catch(() => {});
            }
            if (!this._level2GuideRaf) {
                const keepPaint = () => {
                    if (!this._level2GuideKeying) return;
                    if (video) this._paintGuideVideoFrame(video, canvas);
                    this._level2GuideRaf = requestAnimationFrame(keepPaint);
                };
                keepPaint();
            }
            return;
        }

        this._level2GuideKeying = true;
        this._level2GuideIdleLoop = false;
        this._level2GuideSeeking = false;

        const paintLoop = () => {
            if (!this._level2GuideKeying) return;
            if (video) {
                // Keep poster until a real video frame is available
                if (!this._paintGuideVideoFrame(video, canvas)) {
                    this._stickLevel2GuidePoster(canvas);
                }
            }
            this._level2GuideRaf = requestAnimationFrame(paintLoop);
        };

        if (video) {
            const src = this._guideCharacterUrl();
            if (!video.getAttribute('src') || !String(video.src || '').includes('guide_character')) {
                video.src = src;
            }
            video.loop = false;
            video.removeAttribute('loop');
            video.playsInline = true;
            video.volume = 1;

            const LAST_LOOP_SEC = 1;
            const IDLE_RATE = 0.5;

            const tryPlayFull = () => {
                if (!this._level2GuideKeying) return;
                // Don't restart VO if we already entered idle loop
                if (this._level2GuideIdleLoop) {
                    this._seekLevel2GuideToIdle(video);
                    paintLoop();
                    return;
                }
                this._level2GuideIdleLoop = false;
                try { video.playbackRate = 1; } catch (_) { /* ignore */ }
                // Only seek when not already near start — seek can wipe the decoded frame
                if (video.currentTime > 0.08) {
                    try { video.currentTime = 0; } catch (_) { /* ignore */ }
                }
                // Silent prime during Navigate transition — unmute after 360 lands
                video.muted = !!this._level2GuideSilent || !!this.isAudioMuted;
                const p = video.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => {
                        // Autoplay blocked after Navigate async load — mute-play then unmute
                        video.muted = true;
                        video.play().then(() => {
                            if (!this._level2GuideSilent && !this.isAudioMuted) video.muted = false;
                        }).catch(() => {
                            const unlock = () => {
                                if (!this._level2GuideSilent && !this.isAudioMuted) video.muted = false;
                                video.play().catch(() => {});
                                window.removeEventListener('pointerdown', unlock, true);
                            };
                            window.addEventListener('pointerdown', unlock, true);
                        });
                    });
                }
                paintLoop();
            };

            if (!video._l2GuidePlaybackBound) {
                video._l2GuidePlaybackBound = true;

                // Wrap BEFORE natural end so we never hit ended→play()→start-from-0
                video.addEventListener('timeupdate', () => {
                    if (!this._level2GuideKeying || this._level2GuideSeeking) return;
                    const dur = Number(video.duration);
                    if (!Number.isFinite(dur) || dur <= LAST_LOOP_SEC + 0.2) return;
                    const idleStart = dur - LAST_LOOP_SEC;

                    if (!this._level2GuideIdleLoop) {
                        // Full VO almost done → enter last-2s idle
                        if (video.currentTime >= dur - 0.2) {
                            this._level2GuideIdleLoop = true;
                            try { video.playbackRate = IDLE_RATE; } catch (_) { /* ignore */ }
                            try { video.currentTime = idleStart; } catch (_) { /* ignore */ }
                        }
                        return;
                    }

                    // Idle wrap: stay inside last 2 seconds
                    if (video.currentTime >= dur - 0.12 || video.currentTime < idleStart - 0.2) {
                        try { video.currentTime = idleStart; } catch (_) { /* ignore */ }
                        try { video.playbackRate = IDLE_RATE; } catch (_) { /* ignore */ }
                        if (video.paused) video.play().catch(() => {});
                    }
                });

                // Safety net if ended still fires
                video.addEventListener('ended', () => {
                    if (!this._level2GuideKeying) return;
                    this._seekLevel2GuideToIdle(video);
                });
            }

            if (video.readyState >= 2) tryPlayFull();
            else video.addEventListener('loadeddata', tryPlayFull, { once: true });
            // Poster + paint even while decode catches up
            paintLoop();
        } else {
            paintLoop();
        }
    }

    _syncGuideCharacterForFlow() {
        // Level 2 on-screen HUD vs tip-stack avatar (mutually exclusive in normal flow)
        if (this._shouldShowLevel2GuideHud()) {
            this.hideReceptionTip();
            this.startLevel2GuideHud();
            return;
        }
        this.stopLevel2GuideHud();
    }

    keyBlackBackground(ctx, w, h) {
        // Same pipeline as viewer._keyBlackPixels (green key + cloth fringe, keep shoes)
        if (this.viewer && typeof this.viewer._keyBlackPixels === 'function') {
            this.viewer._keyBlackPixels(ctx, w, h);
            return;
        }
        let frame;
        try {
            frame = ctx.getImageData(0, 0, w, h);
        } catch (err) {
            console.warn('Guide-background key failed:', err);
            return;
        }
        const data = frame.data;
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const dom = Math.min(g - r, g - b);
            if (g > 70 && dom > 28) {
                data[i + 3] = dom > 48 && g > 110 ? 0 : Math.round(data[i + 3] * Math.max(0, 1 - (dom - 15) / 45));
            } else if (g > r + 10 && g > b + 10 && Math.max(r, b) > 35) {
                data[i + 1] = Math.max(r, b);
            }
        }
        ctx.putImageData(frame, 0, 0);
    }

    stopChroIntroAudio() {
        if (this._chroIntroAudio) {
            this._lipsyncStopClip(this._chroIntroAudio);
            this._chroIntroAudio.pause();
            this._chroIntroAudio.onended = null;
            this._chroIntroAudio.onerror = null;
            this._chroIntroAudio = null;
        }
        if (this._receptionTipTimer) {
            clearTimeout(this._receptionTipTimer);
            this._receptionTipTimer = null;
        }
    }

    stopWelcomeEnterAudio() {
        if (this._welcomeEnterAudio) {
            this._welcomeEnterAudio.pause();
            this._welcomeEnterAudio.onended = null;
            this._welcomeEnterAudio.onerror = null;
            this._welcomeEnterAudio = null;
        }
    }

    playWelcomeEnterAudio() {
        this.stopWelcomeEnterAudio();
        const audio = new Audio(this.resolveMediaUrl('Audios/Welcome_Enter.mp3'));
        this._welcomeEnterAudio = audio;
        audio.preload = 'auto';
        audio.muted = !!this.isAudioMuted;
        audio.play().catch(() => {
            // Autoplay may be blocked until a further gesture
        });
    }

    /** Lip-sync the Welcome Guide to a narration clip (reception only). */
    _lipsyncClip(audio, url) {
        const lip = this.viewer && this.viewer.lipsync;
        if (lip && this.currentSceneId === 'reception') lip.attachClip(audio, url);
    }

    _lipsyncStopClip(audio) {
        const lip = this.viewer && this.viewer.lipsync;
        if (lip) lip.stopClip(audio);
    }

    stopCeoIntroAudio() {
        if (this._ceoIntroAudio) {
            this._lipsyncStopClip(this._ceoIntroAudio);
            this._ceoIntroAudio.pause();
            this._ceoIntroAudio.onended = null;
            this._ceoIntroAudio.onerror = null;
            this._ceoIntroAudio = null;
        }
    }

    playCeoIntroAudio() {
        this.stopCeoIntroAudio();
        const url = this.resolveMediaUrl('Audios/Welcome Notes.mp3');
        const audio = new Audio(url);
        this._ceoIntroAudio = audio;
        audio.preload = 'auto';
        audio.muted = !!this.isAudioMuted;
        this._lipsyncClip(audio, url);
        audio.play().catch(() => {
            // Autoplay may be blocked until a further gesture
        });
    }

    /** Tip + VO on 60_D land — does not unlock another arrow. */
    startChroIntroSequence() {
        this.stopCeoIntroAudio();
        this.showReceptionTip('And now, a personal welcome from our CHRO.', {
            showAvatar: false
        });
        this.stopChroIntroAudio();

        const chroUrl = this.resolveMediaUrl('Audios/CHRO_Intro.mp3');
        const audio = new Audio(chroUrl);
        this._chroIntroAudio = audio;
        audio.preload = 'auto';
        audio.muted = !!this.isAudioMuted;
        this._lipsyncClip(audio, chroUrl);

        const finish = () => {
            if (this._chroIntroAudio !== audio) return;
            this._chroIntroAudio = null;
        };

        audio.addEventListener('ended', finish);
        audio.addEventListener('error', finish);
        audio.play().catch(() => {
            // Autoplay may be blocked until a further gesture
        });
    }

    /** After CEO close — reveal Follow the arrow to 60_D (no CHRO tip yet). */
    unlockChroHotspot() {
        if (this.receptionChroUnlocked) return;
        this.receptionChroUnlocked = true;
        this.stopCeoIntroAudio();
        this.hideReceptionTip();
        if (this.currentSceneId !== 'reception' || !this.hotspots) return;

        const scene = window.COURSE_DATA.scenes.reception;
        if (scene) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
            }
        }
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
    }

    updateHUD(scene) {
        const welcomeOverlay = document.getElementById('welcome-modal-overlay');
        const assessmentOverlay = document.getElementById('assessment-modal-overlay');
        const completionOverlay = document.getElementById('completion-modal-overlay');
        const sceneCard = document.getElementById('scene-info-card');
        const envBadge = document.getElementById('env-progress-badge');

        // Hide overlays by default
        welcomeOverlay.classList.remove('active');
        assessmentOverlay.classList.remove('active');
        completionOverlay.classList.remove('active');

        // Progress badge
        if (scene.envIndex) {
            envBadge.textContent = `Environment ${scene.envIndex} of 4: ${scene.title}`;
            envBadge.style.display = 'block';
        } else {
            envBadge.style.display = 'none';
        }

        // Scene Card (frosted card in bottom right) — hide on intro / Level 3 lobby
        // Level 2 Lobby / Product-exit cards sync via showLevel2SceneCard
        const isIntroScene = scene.id === 'welcome' || scene.id === 'reception' || scene.id === 'level3';
        if (scene.id === 'reception') {
            this.showLevel2SceneCard();
        } else if (scene.cardText && !isIntroScene) {
            const lines = scene.cardText.split('\n');
            sceneCard.className = 'scene-info-card';
            sceneCard.innerHTML = `
                <div class="card-headline">${lines[0]}</div>
                <div class="card-subline">${lines[1] || ''}</div>
            `;
            sceneCard.style.display = 'block';
        } else if (sceneCard) {
            sceneCard.style.display = 'none';
            sceneCard.innerHTML = '';
        }

        const hudLayer = document.getElementById('hud-layer');
        if (hudLayer) {
            // Always show title + fullscreen (HUD stripped to those only)
            hudLayer.style.visibility = 'visible';
        }

        // Keep DEV panel state across scenes; refresh hotspot list when open
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.syncDevOrientationPanel();
        }

        // Reception welcome glass tip
        this.stopChroIntroAudio();
        this.stopCeoIntroAudio();
        if (scene.id === 'reception') {
            if (this.receptionLevel2Active) {
                this.hideReceptionTip();
            } else if (!this.receptionLeftArrived) {
                // 04 Reception — 3D guide only
                this.stopLevel2GuideHud();
                this.hideReceptionTip();
            } else if (!this.receptionChroUnlocked) {
                // 05 CEO Welcome — 3D guide only
                this.stopCeoIntroAudio();
                this.stopLevel2GuideHud();
                this.hideReceptionTip();
            } else if (!this.receptionChroArrived) {
                // Follow the arrow to 60_D — CHRO tip waits until land
                this.hideReceptionTip();
            } else if (!this.receptionRightUnlocked) {
                this.showReceptionTip(
                    'And now, a personal welcome from our CHRO.',
                    { animate: true, showAvatar: false }
                );
            } else {
                this.hideReceptionTip();
            }
            this._syncGuideCharacterForFlow();
        } else {
            this.hideReceptionTip();
            this.stopLevel2GuideHud();
            // Reset reception progress when leaving so revisit starts with CEO again
            this._resetReceptionFlowGates();
        }

        // Welcome / ENTER TABUK screen narration
        this.stopWelcomeEnterAudio();
        if (scene.id === 'welcome') {
            // Portal stays hidden until ENTER TABUK; popup shows on each visit
            this.welcomePortalUnlocked = false;
            welcomeOverlay.classList.add('active');
            this.playWelcomeEnterAudio();
        } else {
            this.welcomePortalUnlocked = false;
            if (scene.isAssessment) {
                assessmentOverlay.classList.add('active');
                this.assessment.start();
            } else if (scene.isCompletion) {
                completionOverlay.classList.add('active');
                this.renderCompletionScreen();
            }
        }
    }

    _alignTimelineLine() {
        const overlay = document.getElementById('timeline-cinematic-overlay');
        const beats = document.querySelector('.timeline-beats');
        const line = document.querySelector('.timeline-line-draw');
        const dots = overlay ? [...overlay.querySelectorAll('.timeline-node-dot')] : [];
        if (!overlay || overlay.hidden || !beats || !line || dots.length < 2) return;
        const br = beats.getBoundingClientRect();
        const first = dots[0].getBoundingClientRect();
        const last = dots[dots.length - 1].getBoundingClientRect();
        if (br.width < 2 || first.width < 2 || last.width < 2) return;
        const x1 = first.left + first.width / 2 - br.left;
        const x2 = last.left + last.width / 2 - br.left;
        line.style.left = `${Math.round(x1)}px`;
        line.style.right = 'auto';
        line.style.width = `${Math.max(0, Math.round(x2 - x1))}px`;
        line.style.top = '';
    }

    _alignTimelineLineSoon() {
        this._alignTimelineLine();
        requestAnimationFrame(() => {
            this._alignTimelineLine();
            requestAnimationFrame(() => this._alignTimelineLine());
        });
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => this._alignTimelineLine());
        }
        clearTimeout(this._timelineLineAlignTimer);
        this._timelineLineAlignTimer = setTimeout(() => this._alignTimelineLine(), 120);
    }

    showTimelineCinematic() {
        const overlay = document.getElementById('timeline-cinematic-overlay');
        if (!overlay) return;

        this._clearTimelineBeats();
        this._stopCinematicSpeech();
        this.hideReceptionTip();
        this.stopCeoIntroAudio();
        this.stopChroIntroAudio();
        this.stopTipAvatar();

        const valuesEntry = document.getElementById('values-entry-arrow');
        if (valuesEntry) valuesEntry.hidden = true;
        const posterHotspot = document.getElementById('vmv-poster-hotspot');
        if (posterHotspot) posterHotspot.hidden = true;

        // 09–12 animations removed — show WIP, then bridge VO → continue journey
        overlay.hidden = false;
        overlay.className = 'timeline-cinematic is-wip';
        document.body.classList.add('is-who-we-are-open');
        this.closeFlowNavigator();
        this._syncDevFootprintClass();
        requestAnimationFrame(() => overlay.classList.add('is-open'));

        this._speakCinematicLine(
            'You have now had a glimpse of who we are. Look around and follow the directional arrows to continue your learning journey!',
            () => this._returnToWhoWeAreForVmvEntry()
        );
    }

    /** Level 3 panorama + look for a stay-in-scene step (1–4). */
    _level3MediaForStep(step) {
        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.level3;
        if (!scene) return null;
        const hotspots = scene.hotspots || [];
        const findArrive = (n) => hotspots.find((h) => h.arriveLevel3Step === n);
        const orient = this._sceneOrientation(scene);
        if (!step || step <= 1) {
            return {
                mediaUrl: scene.bgImage,
                lookPitch: orient.pitch,
                lookYaw: orient.yaw,
                sphereYaw: orient.sphereYaw
            };
        }
        const portal = findArrive(step);
        if (!portal || !portal.transitionImage) {
            return {
                mediaUrl: scene.bgImage,
                lookPitch: orient.pitch,
                lookYaw: orient.yaw,
                sphereYaw: orient.sphereYaw
            };
        }
        const out = {
            mediaUrl: portal.transitionImage,
            lookPitch: typeof portal.lookPitch === 'number' ? portal.lookPitch : 0,
            lookYaw: typeof portal.lookYaw === 'number' ? portal.lookYaw : 0,
            sphereYaw: typeof portal.sphereYaw === 'number' ? portal.sphereYaw : 0
        };
        if (typeof portal.lookFov === 'number') out.lookFov = portal.lookFov;
        return out;
    }

    /** Level 2 tour — land on a Scene 2 still (screens 18–22) */
    revealLevel2Step(step) {
        this.receptionLevel2Active = true;
        this.receptionLevel2Step = step;
        this.receptionLiftUnlocked = true;
        this.receptionReturnFromVmv = false;
        this.receptionEntranceRightArrived = false;
        // Exit copy is only for post-infographic step 25 — clear on every other land
        if (step !== 25) this.receptionLevel2ProductDone = false;
        this.hideReceptionTip();
        this.closeLevel2WhoWeArePopup({ restoreScene: false });
        this.closeLevel2ProductAreasPopup({ restoreScene: false });
        this.showLevel2SceneCard();

        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        if (!scene || this.currentSceneId !== 'reception' || !this.hotspots) return;

        // Keep Navigate / flow media signature aligned with this tour still
        const resolvedMedia = this._resolveReceptionFlowMedia({
            ...this._receptionGatesSnapshot(),
            level2: true,
            level2Step: step
        });
        if (resolvedMedia && resolvedMedia.mediaUrl && this.viewer) {
            const resolved = (this.assets && typeof this.assets.getUrl === 'function')
                ? this.assets.getUrl(resolvedMedia.mediaUrl)
                : resolvedMedia.mediaUrl;
            const { sphereYaw, lookPitch, lookYaw } = resolvedMedia;
            this._flowMediaKey = `image|${resolved}`;
            this._flowMediaSig = `${this._flowMediaKey}|${sphereYaw}|${lookPitch}|${lookYaw}`;
        }

        this._restoreHotspotsHudVisibility();
        // Drop Level 1 Who We Are / VMV / white TVs — Level 2 only mounts step overlays
        if (this.whoWeAreStandee) this.whoWeAreStandee.setVisible(false);
        this._forceHideVmvBoard();
        this.hotspots.setHotspots(this._buildHotspotList(scene));
        if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
            this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
        }
        this._syncGuideCharacterForFlow();
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        this.syncDevOrientationPanel();

        const slideId = step >= 18 ? `level2_screen${step}` : 'reception_level2';
        const slideIdx = (this._devSlides || []).findIndex((s) => s.id === slideId);
        if (slideIdx >= 0) {
            this._devSlideIndex = slideIdx;
            this._updateDevSlideLabel();
            this._syncFlowNavigatorCurrent();
        }
    }

    /** Level 2 Who We Are popup — map image (Our Work In Action) */
    showLevel2WhoWeArePopup() {
        const overlay = document.getElementById('level2-who-overlay');
        if (!overlay) return;

        this.hideReceptionTip();
        this.closeFlowNavigator();

        overlay.hidden = false;
        overlay.className = 'timeline-cinematic level2-who-cinematic';
        document.body.classList.add('is-who-we-are-open');
        requestAnimationFrame(() => overlay.classList.add('is-open'));
    }

    closeLevel2WhoWeArePopup(options = {}) {
        const restoreScene = options.restoreScene !== false;
        const overlay = document.getElementById('level2-who-overlay');
        if (overlay) {
            overlay.className = 'timeline-cinematic level2-who-cinematic';
            overlay.hidden = true;
        }
        document.body.classList.remove('is-who-we-are-open');
        if (!restoreScene) return;

        const hotspotsLayer = document.getElementById('hotspots-layer');
        const hud = document.getElementById('hud-layer');
        if (hotspotsLayer) hotspotsLayer.style.visibility = '';
        if (hud) hud.style.visibility = '';

        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
            }
        }
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        // Same as Who We Are → Guides: smooth pan to Follow the arrow
        if (this.receptionLevel2Active
            && this.receptionLevel2Step === 21
            && this.currentSceneId === 'reception') {
            this._smoothLookToHotspotAfterVideo('level2_follow_22');
        }
    }

    /** Level 2 Product and Therapeutic Areas — anatomy infographic on TV popup */
    showLevel2ProductAreasPopup() {
        const overlay = document.getElementById('level2-product-overlay');
        if (!overlay) return;

        this.hideReceptionTip();
        this.closeFlowNavigator();
        this.closeLevel2WhoWeArePopup({ restoreScene: false });
        const therapeutic = document.getElementById('level2-therapeutic-overlay');
        if (therapeutic) {
            therapeutic.classList.remove('is-open');
            therapeutic.hidden = true;
        }
        this._activeTherapeuticArea = null;

        // Hide exit card while the infographic is open
        const sceneCard = document.getElementById('scene-info-card');
        if (sceneCard) {
            sceneCard.style.display = 'none';
        }

        overlay.hidden = false;
        overlay.className = 'timeline-cinematic level2-who-cinematic level2-product-cinematic';
        document.body.classList.add('is-who-we-are-open');
        document.body.classList.add('is-level2-anatomy-open');
        const sceneForHide = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        if (sceneForHide && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(sceneForHide));
        }
        const img = overlay.querySelector('.level2-product-anatomy');
        if (img) img.style.opacity = '1';
        const bgPct = typeof this._productAnatomyOpacity === 'number' ? this._productAnatomyOpacity : 25;
        document.documentElement.style.setProperty('--level2-product-bg-opacity', String(bgPct / 100));
        const stage = overlay.querySelector('#level2-product-stage');
        if (stage) stage.classList.remove('has-anatomy-selection');
        overlay.querySelectorAll('.level2-anatomy-hotspot.is-active, .level2-anatomy-line.is-active').forEach((el) => {
            el.classList.remove('is-active');
        });
        this._selectedAnatomyArea = null;
        requestAnimationFrame(() => {
            overlay.classList.add('is-open');
            this._ensureAnatomyTipAnchor();
            this.syncProductAnatomyStageScale();
            this.layoutAnatomyConnectors();
        });
    }

    closeLevel2ProductAreasPopup(options = {}) {
        const restoreScene = options.restoreScene !== false;
        const overlay = document.getElementById('level2-product-overlay');
        if (overlay) {
            overlay.className = 'timeline-cinematic level2-who-cinematic level2-product-cinematic';
            overlay.hidden = true;
        }
        // Keep therapeutic HUD open if we're transitioning into it
        const therapeutic = document.getElementById('level2-therapeutic-overlay');
        const therapeuticOpen = therapeutic && !therapeutic.hidden;
        if (!therapeuticOpen) {
            document.body.classList.remove('is-who-we-are-open');
            document.body.classList.remove('is-level2-anatomy-open');
        }
        if (!restoreScene) return;

        // Closing the infographic unlocks Follow the arrow + bottom-right exit copy
        this.receptionLevel2ProductDone = true;

        const hotspotsLayer = document.getElementById('hotspots-layer');
        const hud = document.getElementById('hud-layer');
        if (hotspotsLayer) hotspotsLayer.style.visibility = '';
        if (hud) hud.style.visibility = '';

        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
            }
        }
        this.showLevel2SceneCard();
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }
        // Same as Manufacturing close → Follow the arrow: smooth pan to HQ exit arrow
        if (this.receptionLevel2Active
            && this.receptionLevel2Step === 25
            && this.currentSceneId === 'reception') {
            this._smoothLookToHotspotAfterVideo('level2_follow_hq');
        }
    }

    /** Bottom-right frosted Level 2 cards — Lobby label + post-infographic exit copy */
    showLevel2SceneCard() {
        const sceneCard = document.getElementById('scene-info-card');
        if (!sceneCard) return;

        const step = typeof this.receptionLevel2Step === 'number' ? this.receptionLevel2Step : 0;
        const active = !!this.receptionLevel2Active;

        // Lobby (step 19) — Our Work in Action
        if (active && step === 19) {
            sceneCard.className = 'scene-info-card';
            sceneCard.innerHTML = `
                <div class="card-headline">Our Work in Action</div>
            `;
            sceneCard.style.display = 'block';
            return;
        }

        // After Product/Therapeutic close on screen 25 — Follow the arrow to Riyadh
        if (active && this.receptionLevel2ProductDone && step === 25) {
            sceneCard.className = 'scene-info-card';
            sceneCard.innerHTML = `
                <div class="card-headline">Behind every medicine are the people who make it possible.</div>
                <div class="card-subline">Let's meet Our Leaders &amp; Explore Your Tabuk Journey</div>
            `;
            sceneCard.style.display = 'block';
            return;
        }

        sceneCard.style.display = 'none';
        sceneCard.innerHTML = '';
    }

    /** @deprecated Use showLevel2SceneCard */
    showLevel2ProductExitCard() {
        this.showLevel2SceneCard();
    }

    /** Level 2 CTA — drop onto 57_D reception with Level 2 kiosk / standee */
    enterLevel2Reception() {
        this.receptionLevel2Active = true;
        this.receptionLevel2Step = 0;
        this.receptionLevel2ProductDone = false;
        this.receptionLiftUnlocked = true;
        this.receptionLiftAreaArrived = true;
        this.receptionReturnFromVmv = false;
        this.receptionEntranceRightArrived = false;
        this._sceneTransitioning = false;
        if (this.viewer) this.viewer._transitioning = false;

        // Drop VMV board immediately — before look/media swap (avoids board flash mid-cut)
        if (this.vmvPosterPanel && typeof this.vmvPosterPanel.setVisible === 'function') {
            this.vmvPosterPanel.setVisible(false);
        }
        if (this.whoWeAreStandee && typeof this.whoWeAreStandee.setVisible === 'function') {
            this.whoWeAreStandee.setVisible(false);
        }

        this.hideReceptionTip();
        this.stopTipAvatar();
        this.stopCeoIntroAudio();
        this.stopChroIntroAudio();
        this.closeLevel2WhoWeArePopup({ restoreScene: false });
        this.closeLevel2ProductAreasPopup({ restoreScene: false });
        const exitCard = document.getElementById('scene-info-card');
        if (exitCard) {
            exitCard.style.display = 'none';
            exitCard.innerHTML = '';
        }

        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes.reception;
        if (!scene || !this.viewer) {
            this.goToScene('reception');
            return;
        }

        this.currentSceneId = 'reception';
        this.visitedScenes.add('reception');

        // 57_D arrival from Main entrance (26→27) uses portal lookPitch/Yaw.
        const portal = (scene.hotspots || []).find((h) => h.id === 'follow_to_level2_reception');
        const kiosk = (scene.hotspots || []).find((h) => h.id === 'level2_kiosk');
        const sceneOrient = this._sceneOrientation(scene);
        const lookPitch = (portal && typeof portal.lookPitch === 'number')
            ? portal.lookPitch
            : (kiosk && typeof kiosk.revealPitch === 'number' ? kiosk.revealPitch : sceneOrient.pitch);
        const lookYaw = (portal && typeof portal.lookYaw === 'number')
            ? portal.lookYaw
            : (kiosk && typeof kiosk.revealYaw === 'number' ? kiosk.revealYaw : sceneOrient.yaw);
        const sphereYaw = (portal && typeof portal.sphereYaw === 'number')
            ? portal.sphereYaw
            : (kiosk && typeof kiosk.sphereYaw === 'number' ? kiosk.sphereYaw : sceneOrient.sphereYaw);
        const mediaUrl = scene.bgImage || 'assets/images/CAM_20261123095205_0057_D.jpg?v=45';

        if (this.viewer && typeof this.viewer.preloadTexture === 'function') {
            this.viewer.preloadTexture(mediaUrl);
        }

        // Don't mount the map TV on the outgoing 0059 — dissolve fades overlays to 0
        // and never remounts them. Hold CTAs until 57_D is ready (same as Navigate).
        this._hideFlowInteractiveContent();

        this.viewer.setMinZoom();
        const onReceptionReady = () => {
            this._applySceneMediaReady(scene);
            this._finishSceneUI(scene);
            this.hideGuideCharacter(false);
            if (this.viewer && typeof this.viewer.setScreenOverlaysOpacity === 'function') {
                this.viewer.setScreenOverlaysOpacity(1);
            }
        };
        const receptionOpts = {
            sphereYaw,
            targetPitch: lookPitch,
            targetYaw: lookYaw,
            targetFov: this.viewer.maxFov,
            hardCut: true
        };
        if (scene.bgVideo) {
            this.viewer.loadVideo(scene.bgVideo, onReceptionReady, receptionOpts);
        } else {
            this.viewer.loadTexture(mediaUrl, onReceptionReady, receptionOpts);
        }

        // Keep Navigate / flow media signature in sync with 57_D Level 2
        const resolved = (this.assets && typeof this.assets.getUrl === 'function')
            ? this.assets.getUrl(mediaUrl)
            : mediaUrl;
        this._flowMediaKey = `image|${resolved}`;
        this._flowMediaSig = `${this._flowMediaKey}|${sphereYaw}|${lookPitch}|${lookYaw}`;
        this._applyReceptionFlowOrientation(sphereYaw, lookPitch, lookYaw);

        const slideIdx = (this._devSlides || []).findIndex((s) => s.id === 'reception_level2');
        if (slideIdx >= 0) {
            this._devSlideIndex = slideIdx;
            this._updateDevSlideLabel();
            this._syncFlowNavLevelFromCurrent();
            this._syncFlowNavigatorCurrent();
        }
    }

    /** Hide / show Tariq 3D guide + name tag (HTML pin + GLB) */
    hideGuideCharacter(hidden) {
        if (!this.hotspots) return;
        ['welcome_guide', 'welcome_guide_name', 'dammam_guide', 'dammam_guide_name'].forEach((id) => {
            this.hotspots.setHotspotHidden(id, !!hidden);
        });
        if (hidden) {
            this.stopTipAvatar();
            this.stopLevel2GuideHud();
        }
        this.stopCeoIntroAudio();
        this.stopChroIntroAudio();
    }

    /** Close Who We Are (X) — return to 360, then ease to Discover guides arrow */
    closeWhoWeAreCinematic() {
        if (this._openedFromMapSelect) {
            this.hideTimelineCinematic({ restoreScene: true });
            this._finishMapSelectContentClose();
            return;
        }
        this._unlockGuidesAfterWhoWeAre({ panToGuides: true });
    }

    /**
     * After Who We Are (X or VO end): unlock guides arrow, remount CTAs.
     * panToGuides — smooth ease to discover_what_guides reveal angle.
     */
    _unlockGuidesAfterWhoWeAre({ panToGuides = true } = {}) {
        if (this._openedFromMapSelect) {
            this.hideTimelineCinematic({ restoreScene: true });
            this._finishMapSelectContentClose();
            return;
        }

        // Hold the view the user had under the popup (pan start), then ease to arrow
        const keepPitch = this.viewer ? this.viewer.targetPitch : undefined;
        const keepYaw = this.viewer ? this.viewer.targetYaw : undefined;
        const keepSphere = this.viewer && typeof this.viewer.sphereRotationY === 'number'
            ? this.viewer.sphereRotationY
            : undefined;

        if (this._postVideoLookTimer) {
            clearTimeout(this._postVideoLookTimer);
            this._postVideoLookTimer = null;
        }
        if (this.viewer && typeof this.viewer._cancelCameraAnim === 'function') {
            this.viewer._cancelCameraAnim();
        }

        this.receptionVmvEntryUnlocked = true;
        this.receptionRightArrived = true;
        this.receptionGuidesCorridorArrived = false;
        this.receptionLiftAreaArrived = false;

        this.hideTimelineCinematic({ restoreScene: true });

        if (this.currentSceneId !== 'reception') {
            this.goToScene('reception');
        } else if (this.hotspots && window.COURSE_DATA) {
            const scene = window.COURSE_DATA.scenes.reception;
            if (scene) {
                this.hotspots.setHotspots(this._buildHotspotList(scene));
                if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                    this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
                }
            }
        }

        // Restore popup-open look first so the ease starts from here (not a snap)
        if (this.viewer && typeof keepPitch === 'number' && typeof keepYaw === 'number') {
            if (typeof keepSphere === 'number' && typeof this.viewer.setSphereRotationY === 'function') {
                this.viewer.setSphereRotationY(keepSphere);
            }
            if (typeof this.viewer.setLookAt === 'function') {
                this.viewer.setLookAt(keepPitch, keepYaw);
            }
        }

        this.hideReceptionTip();
        if (this.devPanelOpen) {
            this.refreshDevHotspotList();
            this.refreshDevScreenOverlayList();
        }

        if (panToGuides) {
            // Smooth pan to Follow-the-arrow (discover what guides us) reveal angle
            this._smoothLookToHotspotAfterVideo('discover_what_guides');
        }
    }

    /** Snap to Discover guides reveal (DEV / Navigate). Live close uses smooth pan. */
    _lookAtGuidesHotspotReveal(scene) {
        if (!this.viewer || typeof this.viewer.setLookAt !== 'function') return;
        const guides = (scene && scene.hotspots || []).find((h) => h.id === 'discover_what_guides');
        const pitch = guides && typeof guides.revealPitch === 'number' ? guides.revealPitch : 1;
        const yaw = guides && typeof guides.revealYaw === 'number' ? guides.revealYaw : 188;
        this.viewer.setLookAt(pitch, yaw);
        this.syncDevOrientationPanel();
    }

    hideTimelineCinematic(options = {}) {
        const restoreScene = options.restoreScene !== false;
        const overlay = document.getElementById('timeline-cinematic-overlay');
        this._clearTimelineBeats();
        this._stopCinematicSpeech();
        const valuesEntry = document.getElementById('values-entry-arrow');
        if (valuesEntry) valuesEntry.hidden = true;
        const posterHotspot = document.getElementById('vmv-poster-hotspot');
        if (posterHotspot) posterHotspot.hidden = true;
        if (overlay) {
            overlay.className = 'timeline-cinematic';
            overlay.hidden = true;
        }
        document.body.classList.remove('is-who-we-are-open');
        this._syncDevFootprintClass();
        if (!restoreScene) return;

        const hotspotsLayer = document.getElementById('hotspots-layer');
        const hud = document.getElementById('hud-layer');
        if (hotspotsLayer) hotspotsLayer.style.visibility = '';
        if (hud) hud.style.visibility = '';

        const scene = window.COURSE_DATA && window.COURSE_DATA.scenes[this.currentSceneId];
        if (scene && this.hotspots) {
            this.hotspots.setHotspots(this._buildHotspotList(scene));
            if (this.viewer && typeof this.viewer.syncScreenOverlays === 'function') {
                this.viewer.syncScreenOverlays(this._visibleScreenOverlays(scene));
            }
        }
    }

    _clearTimelineBeats() {
        (this._timelineBeatTimers || []).forEach((id) => clearTimeout(id));
        this._timelineBeatTimers = [];
    }

    _revealPeoplePurposeScreen(overlay) {
        if (!overlay || overlay.hidden) return;
        overlay.classList.add('is-people', 'is-people-beat-1');
        this._speakCinematicLine(
            'Every role here contributes to something bigger.',
            () => {
                if (!overlay || overlay.hidden) return;
                overlay.classList.add('is-people-beat-2');
                this._speakCinematicLine(
                    'Supporting patients, communities, and each other.',
                    () => this._revealFootprintScreen(overlay)
                );
            }
        );
    }

    _revealFootprintScreen(overlay) {
        if (!overlay || overlay.hidden) return;
        overlay.classList.add('is-footprint', 'is-foot-ksa');
        this.applyFootprintPins();
        this._syncDevFootprintClass();
        this._playFootprintTone(0);
        const lines = [
            {
                cls: 'is-foot-ksa',
                text: 'In Saudi Arabia, our core market, we have a strong operational presence across key cities like Riyadh, Jeddah, Dammam, and Tabuk.'
            },
            {
                cls: 'is-foot-gulf',
                text: 'Across the Gulf, we serve key markets through a growing regional footprint.'
            },
            {
                cls: 'is-foot-nafrica',
                text: 'In North Africa, our presence spans multiple countries across the region.'
            },
            {
                cls: 'is-foot-out',
                text: 'Beyond these, we extend our reach through a network of distribution partners.'
            }
        ];
        const footBeats = ['is-foot-ksa', 'is-foot-gulf', 'is-foot-nafrica', 'is-foot-out'];
        const speakStep = (index) => {
            if (!overlay || overlay.hidden) return;
            const step = lines[index];
            overlay.classList.remove(...footBeats);
            overlay.classList.add(step.cls);
            this._playFootprintTone(index);
            this._speakCinematicLine(step.text, () => {
                if (index < lines.length - 1) speakStep(index + 1);
                else this._revealScaleImpactScreen(overlay);
            });
        };
        speakStep(0);
    }

    _revealScaleImpactScreen(overlay) {
        if (!overlay || overlay.hidden) return;
        overlay.classList.remove('is-foot-ksa', 'is-foot-gulf', 'is-foot-nafrica', 'is-foot-out');
        overlay.classList.add('is-scale');
        this._runScaleImpactCounts();
        this._speakCinematicLine(
            'Tabuk now operates across 17 plus countries, helping improve access to trusted medicines across the Middle East and North Africa. With 280 plus registered products, Tabuk addresses diverse therapeutic needs that support patients across multiple health conditions. A team of 2,400 plus employees works across functions and locations, ensuring every product meets the highest standards of quality and care.',
            () => this._revealWhoClosingScreen(overlay)
        );
    }

    _runScaleImpactCounts() {
        const cards = [
            { sel: '[data-scale-card="countries"] [data-scale-count]', target: 17, duration: 1200 },
            { sel: '[data-scale-card="products"] [data-scale-count]', target: 280, duration: 1400 },
            { sel: '[data-scale-card="employees"] [data-scale-count]', target: 2400, duration: 1600 }
        ];
        cards.forEach((card, index) => {
            const el = document.querySelector(card.sel);
            if (!el) return;
            el.textContent = '0';
            const startAt = 180 + index * 420;
            const id = setTimeout(() => this._animateScaleCount(el, card.target, card.duration), startAt);
            this._timelineBeatTimers.push(id);
        });
    }

    _animateScaleCount(el, target, duration) {
        const started = performance.now();
        const format = (value) => {
            if (target >= 1000) return value.toLocaleString('en-US');
            return String(value);
        };
        const tick = (now) => {
            const overlay = document.getElementById('timeline-cinematic-overlay');
            if (!overlay || overlay.hidden || !overlay.classList.contains('is-scale')) return;
            const t = Math.min(1, (now - started) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = format(Math.round(target * eased));
            if (t < 1) requestAnimationFrame(tick);
            else el.textContent = format(target);
        };
        requestAnimationFrame(tick);
    }

    _revealWhoClosingScreen(overlay) {
        // Slide 14 OST capsule removed — keep bridge VO, then return to Who We Are 360 hotspot
        if (!overlay || overlay.hidden) return;
        this._speakCinematicLine(
            'You have now had a glimpse of who we are, where we operate, and the difference we strive to make. However, what guides us as we continue to grow? What is the purpose that brings us together and shapes the work we do? Let\'s explore our Vision and Mission to discover what we stand for and where we are headed. Look around and follow the directional arrows to continue your learning journey!',
            () => this._returnToWhoWeAreForVmvEntry()
        );
    }

    _returnToWhoWeAreForVmvEntry() {
        // VO finished — unlock guides, then ease to Follow-the-arrow reveal
        this._unlockGuidesAfterWhoWeAre({ panToGuides: true });
    }

    _offerValuesExperience() {
        // Dev / cinematic preview fallback — live flow uses the 360 discover arrow
        const overlay = document.getElementById('timeline-cinematic-overlay');
        const arrow = document.getElementById('values-entry-arrow');
        const poster = document.getElementById('vmv-poster-hotspot');
        if (!overlay || overlay.hidden) return;
        if (poster) poster.hidden = false;
        if (arrow) arrow.hidden = false;
    }

    _playFootprintTone(step) {
        const freqs = [523, 587, 659, 784];
        this.playTone(freqs[step] || 523, 'sine', 0.16);
    }

    _primeCinematicVoices() {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.getVoices();
        if (typeof window.speechSynthesis.addEventListener === 'function') {
            window.speechSynthesis.addEventListener('voiceschanged', () => {
                window.speechSynthesis.getVoices();
            }, { once: true });
        }
    }

    _stopCinematicSpeech() {
        this._cinematicSpeechGen += 1;
        if (this._speechKeepAlive) {
            clearInterval(this._speechKeepAlive);
            this._speechKeepAlive = null;
        }
        this._cinematicSpeech = null;
        if (this.viewer && this.viewer.lipsync) this.viewer.lipsync.stopSpeech();
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    }

    _pickCinematicVoice() {
        if (!('speechSynthesis' in window)) return null;
        const voices = window.speechSynthesis.getVoices() || [];
        const arabicMale = /hamdan|maged|naayf|shakir|fahed|hamed|omar|taim|bassel|moaz|\bali\b|rami|\bmale\b/i;
        const tests = [
            (v) => /^ar[-_]AE/i.test(v.lang) && arabicMale.test(v.name) && !/female/i.test(v.name),
            (v) => /^ar[-_]/i.test(v.lang) && arabicMale.test(v.name) && !/female/i.test(v.name),
            (v) => /en-GB/i.test(v.lang) && /\bmale\b|daniel|arthur|oliver|george|ryan|thomas|google uk english male/i.test(v.name),
            (v) => /^en[-_]/i.test(v.lang) && /\bmale\b|daniel|arthur|oliver|george|ryan|thomas|alex|fred|aaron|guy|david|mark|christopher|eric|rishi/i.test(v.name),
            (v) => /\bmale\b|daniel|arthur|oliver|george|ryan|thomas|alex|fred|aaron|guy|david|mark|christopher|eric|rishi/i.test(v.name) && !/female/i.test(v.name)
        ];
        for (let i = 0; i < tests.length; i += 1) {
            const found = voices.find(tests[i]);
            if (found) return found;
        }
        return null;
    }

    /**
     * @param {string} text
     * @param {Function} [onEnd]
     * @param {{ avatar?: boolean }} [opts] avatar: true → lip-sync the Welcome Guide
     */
    _speakCinematicLine(text, onEnd, opts = {}) {
        this._stopCinematicSpeech();
        const finish = () => {
            if (typeof onEnd === 'function') onEnd();
        };
        // System-generated TTS disabled — the avatar video carries the spoken audio.
        const canSpeak = false;
        if (canSpeak && window.speechSynthesis.getVoices().length === 0 && !opts._waitedForVoices) {
            const gen0 = this._cinematicSpeechGen;
            let done = false;
            const retry = () => {
                if (done) return;
                done = true;
                window.speechSynthesis.removeEventListener('voiceschanged', retry);
                if (gen0 !== this._cinematicSpeechGen) return;
                this._speakCinematicLine(text, onEnd, { ...opts, _waitedForVoices: true });
            };
            window.speechSynthesis.addEventListener('voiceschanged', retry);
            this._timelineBeatTimers.push(setTimeout(retry, 1500));
            return;
        }
        const voice = canSpeak ? this._pickCinematicVoice() : null;
        if (canSpeak && !voice) {
            console.warn('[TTS] No male voice found. Available voices:',
                window.speechSynthesis.getVoices().map((v) => `${v.name} (${v.lang})`));
        }
        if (!voice) {
            const id = setTimeout(finish, Math.max(1600, text.split(/\s+/).length * 380));
            this._timelineBeatTimers.push(id);
            return;
        }

        const gen = this._cinematicSpeechGen;
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-GB';
        utter.rate = 0.92;
        utter.pitch = 1;
        utter.volume = 1;
        utter.voice = voice;
        if (voice.lang) utter.lang = voice.lang;
        utter.onend = () => {
            if (gen !== this._cinematicSpeechGen) return;
            this._stopCinematicSpeech();
            finish();
        };
        utter.onerror = (event) => {
            if (gen !== this._cinematicSpeechGen) return;
            const err = event && event.error;
            if (err === 'interrupted' || err === 'canceled') return;
            const waitMs = Math.max(1600, text.split(/\s+/).length * 380);
            const waitId = setTimeout(() => {
                if (gen !== this._cinematicSpeechGen) return;
                this._stopCinematicSpeech();
                finish();
            }, waitMs);
            this._timelineBeatTimers.push(waitId);
        };
        this._cinematicSpeech = utter;
        if (opts && opts.avatar && this.currentSceneId === 'reception'
            && this.viewer && this.viewer.lipsync) {
            this.viewer.lipsync.attachSpeech(utter, text);
        }
        // Chrome drops the next utterance if speak() follows cancel() in the same tick
        const id = setTimeout(() => {
            if (gen !== this._cinematicSpeechGen) return;
            window.speechSynthesis.speak(utter);
        }, 40);
        this._timelineBeatTimers.push(id);
        this._speechKeepAlive = setInterval(() => {
            if (!window.speechSynthesis.speaking) return;
            if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        }, 4000);
    }

    handleHotspotClick(hotspot) {
        // Locked portals stay visible but do not navigate
        if (hotspot.locked) {
            this.playTone(220, 'sine', 0.08);
            return;
        }

        // Background hotspots stay visible under popups but must not fire
        if (document.body.classList.contains('is-who-we-are-open')
            || document.body.classList.contains('is-vmv-open')
            || document.body.classList.contains('is-level3-popup-open')) {
            return;
        }

        if (this._sceneTransitioning || (this.viewer && this.viewer.isTransitioning())) {
            return;
        }

        this.playTone(660, 'sine', 0.15);
        this.visitedHotspots.add(hotspot.id);
        if (this.hotspots && typeof this.hotspots.markVisited === 'function') {
            this.hotspots.markVisited(hotspot.id);
        }

        if (hotspot.type === 'portal') {
            // CEO / CHRO message arrows open a video modal instead of navigating
            if (hotspot.modalId) {
                if (hotspot.modalId === 'modal_video_welcome' || hotspot.modalId === 'modal_video_chro') {
                    this.stopCeoIntroAudio();
                    this.stopChroIntroAudio();
                    this.stopTipAvatar();
                    this._pauseSceneGuideVideosForModal();
                    // Cancel any pending post-close pan — next look only after this panel closes
                    if (this._postVideoLookTimer) {
                        clearTimeout(this._postVideoLookTimer);
                        this._postVideoLookTimer = null;
                    }
                    if (this.viewer && typeof this.viewer._cancelCameraAnim === 'function') {
                        this.viewer._cancelCameraAnim();
                    }
                    this._rememberVideoModalLook(hotspot);
                }
                window.modalManager.showComplexModal(hotspot.modalId);
                return;
            }
            // At lift area — open Vision → Mission → Values experience
            if (hotspot.id === 'vision_mission_values' || hotspot.openValuesExperience) {
                this.hideReceptionTip();
                this.hideGuideCharacter(true);
                if (this.valuesExperience) this.valuesExperience.open({ start: 'vision' });
                return;
            }
            // After Values — Return lands straight on Level 2 (skip mid 0062 / 0059)
            if (hotspot.id === 'follow_arrow_level2' || hotspot.arriveReturnFromVmv) {
                this.enterLevel2Reception();
                return;
            }
            // On 0059_D entrance — Follow the arrow → Level 2 reception (57_D)
            if (hotspot.id === 'follow_to_level2_reception' || hotspot.arriveLevel2Reception) {
                this.enterLevel2Reception();
                return;
            }
            // Legacy mid path (DEV): 0062 → 0059 entrance
            if (hotspot.id === 'follow_to_reception_right'
                || hotspot.arriveReceptionRightFromVmv) {
                this.playPortalTransitionVideo(hotspot);
                return;
            }
            // Guides corridor (0062) or near-lift (0063) still-360 transitions
            if (hotspot.id === 'discover_what_guides'
                || hotspot.id === 'near_lift_for_vmv'
                || hotspot.arriveGuidesCorridor
                || hotspot.arriveLiftVmv) {
                this.playPortalTransitionVideo(hotspot);
                return;
            }
            // Stay in reception (right Who We Are / left 65_D / still transitions)
            if (hotspot.stayInScene || hotspot.transitionVideo || hotspot.transitionImage) {
                this.playPortalTransitionVideo(hotspot);
                return;
            }
            if (hotspot.targetScene) {
                this.goToScene(hotspot.targetScene, { fromHotspot: hotspot });
            }
        } else if (hotspot.type === 'modal') {
            this._markOpenedFromMapSelect(hotspot);
            // Stop reception tip VO/avatar when opening CEO/CHRO video players
            if (hotspot.modalId === 'modal_video_welcome' || hotspot.modalId === 'modal_video_chro') {
                this.stopCeoIntroAudio();
                this.stopChroIntroAudio();
                this.stopTipAvatar();
                this._pauseSceneGuideVideosForModal();
                // Cancel any pending post-close pan — next look only after this panel closes
                if (this._postVideoLookTimer) {
                    clearTimeout(this._postVideoLookTimer);
                    this._postVideoLookTimer = null;
                }
                if (this.viewer && typeof this.viewer._cancelCameraAnim === 'function') {
                    this.viewer._cancelCameraAnim();
                }
                this._rememberVideoModalLook(hotspot);
            }
            // 57_D last — Who We Are / VMV in place (no navigation)
            if (hotspot.openWhoWeAre || hotspot.id === 'map_who_play') {
                this.showTimelineCinematic();
                return;
            }
            if (hotspot.openValuesExperience || hotspot.id === 'map_vmv_play') {
                this.hideReceptionTip();
                this.hideGuideCharacter(true);
                if (this.valuesExperience) this.valuesExperience.open({ start: 'vision' });
                return;
            }
            if (hotspot.id === 'reception_right_video') {
                // Play → Who We Are popup (timeline → people → footprint → scale)
                this.showTimelineCinematic();
                return;
            }
            // Level 2 kiosk → screen 18 exterior tour
            if (hotspot.id === 'level2_kiosk') {
                this.playPortalTransitionVideo(hotspot);
                return;
            }
            // Level 2 · 03 Reception — Manufacturing and Distribution popup
            if (hotspot.id === 'level2_who_we_are') {
                this.showLevel2WhoWeArePopup();
                return;
            }
            // Level 2 screen 25 — Product and Therapeutic Areas anatomy TV popup
            if (hotspot.id === 'level2_product_areas') {
                this.showLevel2ProductAreasPopup();
                return;
            }
            // Level 3 — Leadership / HR / Next Steps
            if (hotspot.id === 'level3_leadership') {
                if (typeof this.showLevel3LeadershipPopup === 'function') {
                    this.showLevel3LeadershipPopup();
                }
                return;
            }
            if (hotspot.id === 'level3_hr_services') {
                if (typeof this.toggleLevel3HrHubExpanded === 'function') {
                    this.toggleLevel3HrHubExpanded();
                }
                return;
            }
            if (hotspot.id === 'level3_hr_onboarding') {
                if (typeof this.openLevel3OnboardingPopup === 'function') this.openLevel3OnboardingPopup();
                return;
            }
            if (hotspot.id === 'level3_hr_growing') {
                if (typeof this.openLevel3GrowingPopup === 'function') this.openLevel3GrowingPopup();
                return;
            }
            if (hotspot.id === 'level3_hr_peopletech') {
                if (typeof this.openLevel3PeopleTechPopup === 'function') this.openLevel3PeopleTechPopup();
                return;
            }
            if (hotspot.id === 'level3_next_steps') {
                if (typeof this.showLevel3NextStepsPopup === 'function') {
                    this.showLevel3NextStepsPopup();
                }
                return;
            }
            if (!hotspot.modalId) return;
            window.modalManager.showComplexModal(hotspot.modalId);
        } else if (hotspot.type === 'info') {
            window.modalManager.showInfo(hotspot.title, hotspot.text, hotspot.icon || 'building', hotspot.bullets || null);
        }
    }

    renderCompletionScreen() {
        const container = document.getElementById('completion-overlay-content');
        const rawScore = window.scorm ? window.scorm.get('cmi.core.score.raw') : '100';
        const studentName = window.scorm ? window.scorm.get('cmi.core.student_name') : 'Tabuk Colleague';
        const sessionTime = window.scorm ? window.scorm.formatSessionTime(new Date() - window.scorm.startTime) : '00:15:30';

        container.innerHTML = `
            <div class="completion-card">
                <div class="completion-logo">
                    <img class="completion-aperture-logo" src="assets/images/tabuk_aperture_logo.png" alt="Tabuk" width="56" height="56">
                    <div class="completion-brand-text">
                        <span class="tabuk-brand">tabuk</span>
                        <span class="pharma-text">pharmaceuticals</span>
                    </div>
                </div>
                <h1 class="completion-title">Welcome to the Team!</h1>
                <p class="completion-subtitle">You have successfully completed the Tabuk WebXR Induction Experience.</p>
                
                <div class="certificate-preview">
                    <div class="cert-border">
                        <div class="cert-header">CERTIFICATE OF INDUCTION</div>
                        <div class="cert-recipient">${studentName}</div>
                        <div class="cert-body">has thoroughly completed the interactive induction journey through Riyadh HQ, Dammam Plant, and Tabuk Flagship Facilities.</div>
                        <div class="cert-meta">
                            <span>Score: <strong>${rawScore || 100}%</strong></span>
                            <span>Status: <strong class="text-green">PASSED</strong></span>
                            <span>Duration: <strong>${sessionTime}</strong></span>
                        </div>
                    </div>
                </div>

                <div class="completion-actions">
                    <button class="btn btn-primary" onclick="window.app.goToScene('riyadh_hq')">
                        Revisit Environments
                    </button>
                    <button class="btn btn-secondary" onclick="if (window.scorm) { window.scorm.terminate(); } alert('Module completed. You may now close this window.');">
                        Exit Induction
                    </button>
                </div>
            </div>
        `;
    }
}

// Expose for level3Flow / DEV helpers (class declarations are not window properties)
window.WebXRApp = WebXRApp;

window.addEventListener('DOMContentLoaded', () => {
    window.app = new WebXRApp();
    window.app.init();
});
