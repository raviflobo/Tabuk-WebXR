/**
 * Three.js WebXR Panoramic Engine
 * Features:
 * - 360-degree equirectangular panorama sphere
 * - Drag/touch look controls with dampening
 * - DeviceOrientation / Gyroscope toggle
 * - WebXR VR session support (Meta Quest, Vision Pro, Cardboard)
 * - 3D spherical coordinates (pitch/yaw) to 2D screen projection
 * - Smooth texture transition animations
 */

class PanoramaViewer {
    constructor(canvasContainerId) {
        this.container = document.getElementById(canvasContainerId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.sphere = null;
        this.textureLoader = new THREE.TextureLoader();
        this.gltfLoader = (typeof THREE !== 'undefined' && THREE.GLTFLoader)
            ? new THREE.GLTFLoader()
            : null;
        this._avatarClock = new THREE.Clock();
        // Mouth animation for the Welcome Guide's narration (clip + TTS)
        this.lipsync = window.AvatarLipSync ? new window.AvatarLipSync(this) : null;
        this.gestures = window.AvatarGestures ? new window.AvatarGestures(this) : null;
        this.activeVideo = null;
        this.activeVideoTexture = null;
        
        // Angles in degrees
        this.pitch = 0;
        this.yaw = 0;
        this.targetPitch = 0;
        this.targetYaw = 0;
        // Limit look up/down so tall HTML standees stay aligned and floor/ceiling stay out of view
        this.minPitch = -40;
        this.maxPitch = 32;
        this.minFov = 60;  // max zoom
        this.maxFov = 95;  // min zoom (default / widest)
        this.fov = 95;
        this.targetFov = 95;

        // Interaction state
        this.isUserInteracting = false;
        this._lookMoved = false;
        this.onPointerDownPointerX = 0;
        this.onPointerDownPointerY = 0;
        this.onPointerDownYaw = 0;
        this.onPointerDownPitch = 0;

        // Gyroscope
        this.gyroEnabled = false;
        this.deviceOrientation = { alpha: 0, beta: 0, gamma: 0 };
        this.hasGyroSupport = window.DeviceOrientationEvent !== undefined;

        this.onSceneRendered = null;
        this._transitioning = false;
        this._lookInputLocked = false;
        this._mediaLoadSeq = 0;
        this._dissolveGen = 0;
        this._dissolveRaf = null;
        this._cameraAnimRaf = null;
        this._sceneAvatars = [];
        this._parkedVideoAvatars = [];
        // resolvedUrl → { promise, video, ready } — decode warm for guide plates
        this._avatarVideoWarm = new Map();
        // resolvedUrl → keyed first-frame canvas (stuck before play / before 360 ready)
        this._avatarPosterCache = new Map();
        this._screenOverlays = [];
        // resolvedUrl → prepared THREE.Texture (kept across overlay remounts)
        this._screenOverlayTexCache = new Map();
        this._screenOverlayTexPending = new Map();
        this._raycaster = new THREE.Raycaster();
        this._pointerNdc = new THREE.Vector2();
        this.avatarDragEnabled = false;
        this._avatarDragId = null;
        this.onAvatarDrag = null;     // (id, pitch, yaw) while dragging
        this.onAvatarDragEnd = null;  // (id, pitch, yaw) on release
        this.init();
    }

    /**
     * Paint a keyed first-frame poster from a ready <video> (no half-body cut —
     * that is applied per avatar when sticking the plate).
     */
    _captureAvatarPosterCanvas(video) {
        if (!video || video.readyState < 2) return null;
        const vw = video.videoWidth || 360;
        const vh = video.videoHeight || 640;
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(vw, vh));
        const w = Math.max(2, Math.round(vw * scale));
        const h = Math.max(2, Math.round(vh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;
        try {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(video, 0, 0, w, h);
            this._keyBlackPixels(ctx, w, h);
            return canvas;
        } catch (_) {
            return null;
        }
    }

    /**
     * Decode-warm a guide video AND cache its first keyed frame so the plate can
     * be stuck in place before the 360 finishes loading / before playback starts.
     */
    preloadSceneAvatarVideo(videoUrl) {
        if (!videoUrl) return Promise.resolve(null);
        const resolved = this._resolveMediaUrl(videoUrl);
        if (!resolved) return Promise.resolve(null);
        const cache = this._avatarVideoWarm || (this._avatarVideoWarm = new Map());
        const hit = cache.get(resolved);
        if (hit) {
            if (hit.ready && hit.video && hit.video.readyState >= 2) return Promise.resolve(hit.video);
            return hit.promise;
        }

        const entry = { video: null, ready: false, promise: null };
        entry.promise = new Promise((resolve) => {
            const video = document.createElement('video');
            video.src = resolved;
            video.muted = true;
            video.loop = false;
            video.playsInline = true;
            video.setAttribute('playsinline', '');
            video.preload = 'auto';
            video.crossOrigin = 'anonymous';
            video.volume = 1;
            entry.video = video;

            let settled = false;
            const finish = (ok) => {
                if (settled) return;
                settled = true;
                entry.ready = !!ok;
                if (ok) {
                    const poster = this._captureAvatarPosterCanvas(video);
                    if (poster) this._storeAvatarPoster(videoUrl, poster);
                }
                resolve(ok ? video : null);
            };

            const captureAtStart = () => {
                // Ensure we are on frame 0 before capturing the stuck poster
                try { video.pause(); } catch (_) { /* ignore */ }
                if (video.currentTime > 0.05) {
                    const onSeeked = () => {
                        video.removeEventListener('seeked', onSeeked);
                        finish(true);
                    };
                    video.addEventListener('seeked', onSeeked);
                    try {
                        video.currentTime = 0;
                    } catch (_) {
                        video.removeEventListener('seeked', onSeeked);
                        finish(true);
                    }
                    setTimeout(() => {
                        video.removeEventListener('seeked', onSeeked);
                        finish(true);
                    }, 280);
                } else {
                    finish(true);
                }
            };

            video.addEventListener('loadeddata', captureAtStart, { once: true });
            video.addEventListener('error', () => finish(false), { once: true });
            try {
                video.load();
            } catch (_) {
                finish(false);
            }
        });
        cache.set(resolved, entry);
        return entry.promise;
    }

    /** Warm every visible video avatar in a hotspot list (run beside 360 preload). */
    preloadSceneAvatarsFromHotspots(hotspotList = []) {
        const urls = new Set();
        (hotspotList || []).forEach((h) => {
            if (!h || h.hidden) return;
            if ((h.type === 'avatar' || h.glue) && h.video) urls.add(h.video);
        });
        if (!urls.size) return Promise.resolve([]);
        return Promise.all([...urls].map((u) => this.preloadSceneAvatarVideo(u)));
    }

    /** Stable poster cache keys (path + resolved blob) so lookups never miss. */
    _avatarPosterKeys(videoUrl) {
        const raw = String(videoUrl || '').trim();
        if (!raw) return [];
        const keys = new Set([raw]);
        const bare = raw.split('?')[0];
        if (bare) keys.add(bare);
        try {
            const resolved = this._resolveMediaUrl(raw);
            if (resolved) {
                keys.add(resolved);
                keys.add(String(resolved).split('?')[0]);
            }
        } catch (_) { /* ignore */ }
        return [...keys].filter(Boolean);
    }

    _storeAvatarPoster(videoUrl, posterCanvas) {
        if (!posterCanvas) return;
        const posters = this._avatarPosterCache || (this._avatarPosterCache = new Map());
        this._avatarPosterKeys(videoUrl).forEach((k) => posters.set(k, posterCanvas));
    }

    _getWarmedAvatarPoster(videoUrl) {
        const posters = this._avatarPosterCache;
        if (!posters) return null;
        for (const k of this._avatarPosterKeys(videoUrl)) {
            const hit = posters.get(k);
            if (hit) return hit;
        }
        return null;
    }

    _guidePosterImageUrl() {
        return 'assets/video/guide_character_poster.png?v=3';
    }

    /**
     * Paint a source image/canvas onto the avatar plate (keyed + optional half-body).
     * Shows the mesh immediately — defer only blocks playback, not the stuck still.
     */
    _paintAvatarPlateFromSource(entry, source) {
        if (!entry || !entry.canvas || !entry.canvasCtx || !source) return false;
        const sw = source.videoWidth || source.naturalWidth || source.width || 0;
        const sh = source.videoHeight || source.naturalHeight || source.height || 0;
        if (!sw || !sh) return false;
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(sw, sh));
        const w = Math.max(2, Math.round(sw * scale));
        const h = Math.max(2, Math.round(sh * scale));
        const canvas = entry.canvas;
        const ctx = entry.canvasCtx;
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        try {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(source, 0, 0, w, h);
            this._keyBlackPixels(ctx, w, h);
            if (entry.halfBody) {
                this._applyHalfBodyCurveCut(
                    ctx, w, h, entry.curveCut, entry.curveSoft, entry.curveRadius
                );
            }
            if (entry.canvasTex) entry.canvasTex.needsUpdate = true;
            entry._hasPoster = true;
            if (entry.mesh && entry._wantVisible !== false) {
                entry.mesh.visible = true;
            }
            return true;
        } catch (_) {
            return false;
        }
    }

    /**
     * Stick the first frame onto the plate immediately (before 360 ready / before play).
     * Priority: warmed video poster → static PNG → live video frame 0.
     */
    _stickAvatarFirstFrame(entry, videoUrl) {
        if (!entry || !entry.canvas || !entry.canvasCtx) return false;

        const warmed = videoUrl ? this._getWarmedAvatarPoster(videoUrl) : null;
        if (warmed && this._paintAvatarPlateFromSource(entry, warmed)) return true;

        // Static green-screen poster PNG (always available after asset preload)
        const posterUrl = this._guidePosterImageUrl();
        const imgs = this._avatarPosterImages || (this._avatarPosterImages = new Map());
        const resolvedPoster = this._resolveMediaUrl(posterUrl);
        let img = imgs.get(resolvedPoster);
        if (img && img.complete && img.naturalWidth > 0) {
            if (this._paintAvatarPlateFromSource(entry, img)) return true;
        } else if (!img) {
            img = new Image();
            img.crossOrigin = 'anonymous';
            imgs.set(resolvedPoster, img);
            imgs.set(posterUrl, img);
            img.onload = () => {
                if (!entry.mesh) return;
                this._paintAvatarPlateFromSource(entry, img);
            };
            img.src = resolvedPoster;
        }

        if (entry.videoEl && entry.videoEl.readyState >= 2) {
            try { entry.videoEl.pause(); } catch (_) { /* ignore */ }
            try {
                if (entry.videoEl.currentTime > 0.05) entry.videoEl.currentTime = 0;
            } catch (_) { /* ignore */ }
            if (this._paintAvatarPlateFromSource(entry, entry.videoEl)) return true;
        }

        return false;
    }

    /** Take a warmed <video> for an avatar plate (poster cache kept separately). */
    _takeWarmedAvatarVideo(videoUrl) {
        const resolved = this._resolveMediaUrl(videoUrl);
        const cache = this._avatarVideoWarm;
        const hit = cache && cache.get(resolved);
        let video = null;
        if (hit && hit.video && hit.video.readyState >= 2) {
            video = hit.video;
            cache.delete(resolved);
        }
        // Spare decode for the next switch (first-frame poster already in _avatarPosterCache)
        this.preloadSceneAvatarVideo(videoUrl);
        return video;
    }

    _parkVideoAvatar(entry) {
        if (!entry || !entry.isVideo) return;
        if (entry._videoLoopTimer) {
            clearTimeout(entry._videoLoopTimer);
            entry._videoLoopTimer = null;
        }
        entry._videoIdleLoop = false;
        if (entry.videoEl) {
            try {
                entry.videoEl.pause();
                entry.videoEl.muted = true;
            } catch (_) { /* ignore */ }
        }
        if (entry.mesh) {
            entry.mesh.visible = false;
            if (entry.mesh.parent) entry.mesh.parent.remove(entry.mesh);
        }
        const parked = this._parkedVideoAvatars || (this._parkedVideoAvatars = []);
        if (!parked.includes(entry)) parked.push(entry);
    }

    _takeParkedVideoAvatar(data) {
        const parked = this._parkedVideoAvatars || [];
        if (!parked.length || !data) return null;
        const wantUrl = data.video ? this._resolveMediaUrl(data.video) : null;
        let idx = parked.findIndex((e) => e && e.id === data.id);
        if (idx < 0 && wantUrl) {
            idx = parked.findIndex((e) => e && e.videoEl
                && this._resolveMediaUrl(e._videoSrc || '') === wantUrl);
        }
        if (idx < 0) return null;
        return parked.splice(idx, 1)[0];
    }

    _reviveParkedVideoAvatar(entry, data, sig) {
        if (!entry || !data) return null;
        const pitch = typeof data.pitch === 'number' ? data.pitch : 0;
        const yaw = typeof data.yaw === 'number' ? data.yaw : 0;
        const radius = typeof data.radius === 'number' ? data.radius : 320;
        const height = typeof data.worldHeight === 'number' ? data.worldHeight : 150;
        const width = typeof data.worldWidth === 'number' ? data.worldWidth : height * 0.38;

        entry.id = data.id;
        entry.pitch = pitch;
        entry.yaw = yaw;
        entry.radius = radius;
        entry.height = height;
        entry.width = width;
        entry.halfBody = !!data.halfBody;
        entry.curveCut = typeof data.curveCut === 'number' ? data.curveCut : 38;
        entry.curveSoft = typeof data.curveSoft === 'number' ? data.curveSoft : 55;
        entry.curveRadius = typeof data.curveRadius === 'number' ? data.curveRadius : 50;
        entry.anchor = data.anchor || 'feet';
        entry.faceCamera = data.faceCamera !== false;
        entry.worldRot = typeof data.worldRot === 'number' ? data.worldRot : 0;
        entry.worldRotX = typeof data.worldRotX === 'number' ? data.worldRotX : 0;
        entry.worldRotZ = typeof data.worldRotZ === 'number' ? data.worldRotZ : 0;
        entry.offsetX = typeof data.offsetX === 'number' ? data.offsetX : 0;
        entry.offsetY = typeof data.offsetY === 'number' ? data.offsetY : 0;
        entry.flipX = !!data.flipX;
        entry.flipY = !!data.flipY;
        entry.sig = sig;
        entry._videoIdleLoop = false;

        if (entry.mesh && entry.mesh.geometry
            && (Math.abs((entry.mesh.geometry.parameters && entry.mesh.geometry.parameters.width) - width) > 0.5
                || Math.abs((entry.mesh.geometry.parameters && entry.mesh.geometry.parameters.height) - height) > 0.5)) {
            entry.mesh.geometry.dispose();
            entry.mesh.geometry = new THREE.PlaneGeometry(width, height);
        }

        // Keep canvas texture mirror in sync when reviving a parked guide
        if (entry.canvasTex) {
            const tex = entry.canvasTex;
            if (entry.flipX) {
                tex.wrapS = THREE.RepeatWrapping;
                tex.repeat.x = -1;
                tex.offset.x = 1;
            } else {
                tex.wrapS = THREE.ClampToEdgeWrapping;
                tex.repeat.x = 1;
                tex.offset.x = 0;
            }
            if (entry.flipY) {
                tex.wrapT = THREE.RepeatWrapping;
                tex.repeat.y = -1;
                tex.offset.y = 1;
            } else {
                tex.wrapT = THREE.ClampToEdgeWrapping;
                tex.repeat.y = 1;
                tex.offset.y = 0;
            }
            tex.needsUpdate = true;
        }

        if (entry.mesh && !entry.mesh.parent) this.scene.add(entry.mesh);
        this._placeSceneAvatar(entry);

        const video = entry.videoEl;
        entry._wantVisible = !data.hidden;
        // Stick first frame in place before play / before 360 reveal
        this._stickAvatarFirstFrame(entry, data.video);

        const startPlay = () => {
            if (!entry.mesh || !entry._wantVisible || !video) return;
            entry.mesh.visible = true;
            if (this._deferVideoAvatarReveal) {
                entry._videoPlaying = false;
                entry._posterHold = true;
                video.muted = true;
                try { video.pause(); } catch (_) { /* ignore */ }
                return;
            }
            this._startVideoAvatarPlayback(entry);
        };

        if (video && video.readyState >= 2) {
            startPlay();
        } else if (video) {
            video.addEventListener('loadeddata', () => {
                this._stickAvatarFirstFrame(entry, data.video);
                startPlay();
            }, { once: true });
            try { video.load(); } catch (_) { /* ignore */ }
        }

        this._sceneAvatars.push(entry);
        return entry;
    }

    init() {
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;

        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(this.fov, width / height, 1, 1100);
        this.camera.target = new THREE.Vector3(0, 0, 0);

        // Geometry (Inverted sphere for interior 360 view)
        const geometry = new THREE.SphereGeometry(500, 60, 40);
        geometry.scale(-1, 1, 1);

        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 1
        });

        this.sphere = new THREE.Mesh(geometry, material);
        this.sphereRotationY = 0;
        this.scene.add(this.sphere);

        // Soft lights for cloth/shoes + lit props (skin stays MeshBasic / unlit)
        this.avatarAmbient = new THREE.AmbientLight(0xfff6ee, 0.45);
        this.avatarHemi = new THREE.HemisphereLight(0xfff2e4, 0x2c3544, 0.55);
        this.avatarKeyLight = new THREE.DirectionalLight(0xfff5e8, 0.95);
        this.avatarKeyLight.position.set(0.25, 1.8, 0.9);
        this.avatarFillLight = new THREE.DirectionalLight(0xe8f0ff, 0.28);
        this.avatarFillLight.position.set(-0.55, 0.6, -0.35);
        // Rim for standee/prop edges (avoids flat black silhouettes)
        this.avatarRimLight = new THREE.DirectionalLight(0xe8f2ff, 0.4);
        this.avatarRimLight.position.set(-0.8, 1.2, -0.6);
        this.scene.add(this.avatarAmbient);
        this.scene.add(this.avatarHemi);
        this.scene.add(this.avatarKeyLight);
        this.scene.add(this.avatarFillLight);
        this.scene.add(this.avatarRimLight);
        this.scene.add(this.avatarKeyLight.target);
        this.scene.add(this.avatarFillLight.target);
        this.scene.add(this.avatarRimLight.target);

        // WebGL Renderer — original video colors, no tone-mapping darkening
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(width, height);
        this.renderer.setClearColor(0x000000, 1);
        if ('toneMapping' in this.renderer && THREE.NoToneMapping !== undefined) {
            this.renderer.toneMapping = THREE.NoToneMapping;
        }
        
        // WebXR support
        if ('xr' in navigator) {
            this.renderer.xr.enabled = true;
        }

        this.container.appendChild(this.renderer.domElement);

        // Event listeners
        this.bindEvents();

        // Start render loop
        this.animate = this.animate.bind(this);
        this.renderer.setAnimationLoop(this.animate);
    }

    stopVideo() {
        if (this.activeVideo) {
            this.activeVideo.pause();
            this.activeVideo.removeAttribute('src');
            this.activeVideo.load();
            this.activeVideo = null;
        }
        if (this.activeVideoTexture) {
            this.activeVideoTexture.dispose();
            this.activeVideoTexture = null;
        }
    }

    isTransitioning() {
        return !!this._transitioning;
    }

    _easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    _easeInCubic(t) {
        return t * t * t;
    }

    _easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    _cancelCameraAnim() {
        if (this._cameraAnimRaf) {
            cancelAnimationFrame(this._cameraAnimRaf);
            this._cameraAnimRaf = null;
            // Keep lock if a sphere teleport is still running
            if (!this._transitioning) this._setLookInputLocked(false);
        }
    }

    /**
     * Block look-drag / zoom / hotspot clicks during camera pans and teleports.
     * Used by animateCamera, smooth post-popup pans, and transitionSphere.
     */
    _setLookInputLocked(locked) {
        this._lookInputLocked = !!locked;
        this._syncLookInputUi();
        if (locked) {
            this.isUserInteracting = false;
            this._lookMoved = false;
            if (this._avatarDragId) {
                this._avatarDragId = null;
                document.body.classList.remove('is-dragging-avatar');
            }
        }
    }

    _syncLookInputUi() {
        const locked = !!(this._lookInputLocked || this._transitioning);
        document.body.classList.toggle('is-camera-panning', locked);
    }

    isLookInputLocked() {
        return !!(this._lookInputLocked || this._transitioning);
    }

    _setSphereScale(scale) {
        const s = Math.max(0.85, Number(scale) || 1);
        this.sphere.scale.set(s, s, s);
    }

    /**
     * Smoothly animate look direction + FOV (+ optional sphere scale for forward rush).
     * Mouse look / zoom / hotspot clicks are locked until the animation finishes.
     */
    animateCamera({ pitch, yaw, fov, sphereScale, duration = 700, easing = 'inOut' } = {}) {
        this._cancelCameraAnim();

        const easeFn = easing === 'in'
            ? this._easeInCubic.bind(this)
            : easing === 'out'
                ? this._easeOutCubic.bind(this)
                : this._easeInOutCubic.bind(this);

        const startPitch = this.targetPitch;
        const startYaw = this.targetYaw;
        const startFov = this.camera.fov;
        const startScale = this.sphere.scale.x || 1;
        const endPitch = typeof pitch === 'number' ? this.clampPitch(pitch) : startPitch;
        const endYaw = typeof yaw === 'number' ? yaw : startYaw;
        const endFov = typeof fov === 'number'
            ? Math.max(this.minFov, Math.min(this.maxFov, fov))
            : startFov;
        const endScale = typeof sphereScale === 'number' ? sphereScale : startScale;

        // Shortest yaw path
        let deltaYaw = endYaw - startYaw;
        while (deltaYaw > 180) deltaYaw -= 360;
        while (deltaYaw < -180) deltaYaw += 360;

        return new Promise((resolve) => {
            if (duration <= 0) {
                this.setLookAt(endPitch, endYaw);
                this.setFov(endFov, true);
                this._setSphereScale(endScale);
                resolve();
                return;
            }

            this._setLookInputLocked(true);
            const startTime = performance.now();
            const step = (now) => {
                const t = Math.min(1, (now - startTime) / duration);
                const e = easeFn(t);
                this.targetPitch = this.clampPitch(startPitch + (endPitch - startPitch) * e);
                this.targetYaw = startYaw + deltaYaw * e;
                this.pitch = this.targetPitch;
                this.yaw = this.targetYaw;
                const nextFov = startFov + (endFov - startFov) * e;
                this.fov = nextFov;
                this.targetFov = nextFov;
                this.camera.fov = nextFov;
                this.camera.updateProjectionMatrix();
                this._setSphereScale(startScale + (endScale - startScale) * e);

                if (t < 1) {
                    this._cameraAnimRaf = requestAnimationFrame(step);
                } else {
                    this._cameraAnimRaf = null;
                    this.setLookAt(endPitch, endYaw);
                    this.setFov(endFov, true);
                    this._setSphereScale(endScale);
                    this._setLookInputLocked(false);
                    resolve();
                }
            };
            this._cameraAnimRaf = requestAnimationFrame(step);
        });
    }

    _resolveMediaUrl(url) {
        // GLB: keep path for GLTFLoader (no blob:). Preserve ?v= cache-bust query.
        const raw = String(url || '');
        // Pass through already-resolved object URLs (app often getUrl()s then
        // loadTexture()s — a second getUrl must not append ?_r= onto blob:).
        if (/^(blob:|data:)/i.test(raw)) return raw;
        const bare = raw.split('?')[0];
        if (/\.glb$/i.test(bare) || /\.gltf$/i.test(bare)) return raw;
        let resolved = (window.app && window.app.assets) ? window.app.assets.getUrl(url) : url;
        // Encode spaces in paths like "Scene 2/Card 360 Content" for <video> / XHR
        if (resolved && !/^blob:|^data:/i.test(resolved) && /\s/.test(resolved)) {
            try { resolved = encodeURI(resolved); } catch (_) { /* keep raw */ }
        }
        return resolved;
    }

    _getSphereMap() {
        const mat = this.sphere && this.sphere.material;
        if (!mat) return null;
        if (mat.isShaderMaterial && mat.uniforms) {
            if (mat.uniforms.uTex2 && mat.uniforms.uTex2.value) return mat.uniforms.uTex2.value;
            if (mat.uniforms.uTex1 && mat.uniforms.uTex1.value) return mat.uniforms.uTex1.value;
        }
        return mat.map || null;
    }

    _disposeCurrentMap(keepVideoTexture = false) {
        const map = this._getSphereMap();
        if (!map) return;
        if (keepVideoTexture && map === this.activeVideoTexture) return;
        if (map !== this.activeVideoTexture) {
            map.dispose();
        }
    }

    /** Dual-texture teleport blend: uProgress 0 = current, 1 = next (same UVs / mesh yaw). */
    _createTeleportShaderMaterial(tex1, tex2) {
        const prepare = (tex) => {
            if (!tex) return null;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            tex.needsUpdate = true;
            return tex;
        };
        return new THREE.ShaderMaterial({
            uniforms: {
                uTex1: { value: prepare(tex1) },
                uTex2: { value: prepare(tex2) },
                uProgress: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D uTex1;
                uniform sampler2D uTex2;
                uniform float uProgress;
                varying vec2 vUv;
                void main() {
                    vec4 c1 = texture2D(uTex1, vUv);
                    vec4 c2 = texture2D(uTex2, vUv);
                    gl_FragColor = mix(c1, c2, clamp(uProgress, 0.0, 1.0));
                }
            `,
            depthWrite: true,
            depthTest: true,
            side: THREE.FrontSide,
            transparent: false
        });
    }

    _restoreBasicSphereMaterial(texture, { opacity = 1 } = {}) {
        const prev = this.sphere.material;
        if (texture) {
            texture.minFilter = THREE.LinearFilter;
            texture.generateMipmaps = false;
        }
        const material = new THREE.MeshBasicMaterial({
            map: texture || null,
            color: 0xffffff,
            transparent: opacity < 1,
            opacity,
            depthWrite: opacity >= 1,
            depthTest: true,
            side: THREE.FrontSide
        });
        this.sphere.material = material;
        if (prev && prev !== material) {
            if (prev.isShaderMaterial) {
                // Don't dispose shared textures here — caller owns lifecycle
                prev.dispose();
            } else {
                prev.dispose();
            }
        }
    }

    _applyTexture(texture, { opacity = 1, keepOldMedia = false } = {}) {
        texture.minFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        if (!keepOldMedia) {
            this.stopVideo();
            this._disposeCurrentMap();
        }
        if (!this.sphere.material || this.sphere.material.isShaderMaterial || !this.sphere.material.isMeshBasicMaterial) {
            this._restoreBasicSphereMaterial(texture, { opacity });
            return;
        }
        this.sphere.material.map = texture;
        this.sphere.material.color.setHex(0xffffff);
        this.sphere.material.transparent = opacity < 1;
        this.sphere.material.opacity = opacity;
        this.sphere.material.depthWrite = opacity >= 1;
        this.sphere.material.needsUpdate = true;
    }

    _applyVideo(video, { opacity = 1, keepOldMedia = false } = {}) {
        if (!keepOldMedia) {
            const curMap = this._getSphereMap();
            if (curMap && curMap !== this.activeVideoTexture) {
                curMap.dispose();
            }
            if (this.activeVideo && this.activeVideo !== video) {
                this.activeVideo.pause();
                this.activeVideo.removeAttribute('src');
                this.activeVideo.load();
            }
            if (this.activeVideoTexture) {
                this.activeVideoTexture.dispose();
                this.activeVideoTexture = null;
            }
        }

        const texture = new THREE.VideoTexture(video);
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;

        this.activeVideo = video;
        this.activeVideoTexture = texture;
        if (!this.sphere.material || this.sphere.material.isShaderMaterial || !this.sphere.material.isMeshBasicMaterial) {
            this._restoreBasicSphereMaterial(texture, { opacity });
        } else {
            this.sphere.material.map = texture;
            this.sphere.material.color.setHex(0xffffff);
            this.sphere.material.transparent = opacity < 1;
            this.sphere.material.opacity = opacity;
            this.sphere.material.depthWrite = opacity >= 1;
            this.sphere.material.needsUpdate = true;
        }

        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch((err) => console.warn('360 video autoplay blocked:', err));
        }
    }

    _animateMaterialOpacity(from, to, duration, easing = 'inOut') {
        const easeFn = easing === 'in'
            ? this._easeInCubic.bind(this)
            : easing === 'out'
                ? this._easeOutCubic.bind(this)
                : this._easeInOutCubic.bind(this);

        return new Promise((resolve) => {
            this.sphere.material.transparent = true;
            this.sphere.material.depthWrite = false;
            this.sphere.material.opacity = from;

            if (duration <= 0) {
                this.sphere.material.opacity = to;
                this.sphere.material.transparent = to < 1;
                this.sphere.material.depthWrite = to >= 1;
                resolve();
                return;
            }

            const start = performance.now();
            const step = (now) => {
                const t = Math.min(1, (now - start) / duration);
                const e = easeFn(t);
                const op = from + (to - from) * e;
                this.sphere.material.opacity = op;
                this.sphere.material.transparent = op < 1;
                this.sphere.material.depthWrite = op >= 1;
                if (t < 1) {
                    requestAnimationFrame(step);
                } else {
                    this.sphere.material.opacity = to;
                    this.sphere.material.transparent = to < 1;
                    this.sphere.material.depthWrite = to >= 1;
                    resolve();
                }
            };
            requestAnimationFrame(step);
        });
    }

    /**
     * Teleport crossfade:
     * - Capture a freeze of the current view (first angle stays put).
     * - First sphere fades out through translucent environment color, then clears to the next.
     * - Next media + destination orientation are ready underneath (not late).
     * HTML/mesh elements fade with the outgoing (first) sphere.
     */
    _finishSphereOpaque() {
        if (!this.sphere || !this.sphere.material) return;
        if (this.sphere.material.isShaderMaterial) return;
        this.sphere.material.opacity = 1;
        this.sphere.material.transparent = false;
        this.sphere.material.depthWrite = true;
        this.sphere.material.depthTest = true;
        this.sphere.material.needsUpdate = true;
    }

    _cleanupDissolveOutgoing() {
        if (!this._dissolveOutgoing) return;
        try {
            if (this._dissolveOutgoing.parent) {
                this._dissolveOutgoing.parent.remove(this._dissolveOutgoing);
            }
            if (this._dissolveOutgoing.material) {
                this._dissolveOutgoing.material.map = null;
                this._dissolveOutgoing.material.dispose();
            }
            // Geometry is shared with this.sphere — do not dispose
        } catch (_) { /* ignore */ }
        this._dissolveOutgoing = null;
    }

    async dissolveToMedia({
        mediaType = 'video',
        media,
        sphereYaw = 0,
        duration = 900,
        targetPitch = null,
        targetYaw = null,
        targetFov = null,
        resetScale = false,
        keepLookDuringFade = false,
        onDissolveStart = null,
        onDissolveProgress = null,
        /** After destination 360/look are under the freeze — mount guides before fade. */
        onDestinationReady = null,
        /** Re-snapshot freeze with destination + stuck guide so zoom shows the first frame. */
        recaptureFreezeAfterDestination = false,
        /** Cap env veil so destination + guide stay readable during zoom (0–1). */
        veilStrength = 1
    } = {}) {
        if (!media) {
            this._finishSphereOpaque();
            return;
        }

        // Cancel any in-flight dissolve
        const gen = ++this._dissolveGen;
        if (this._dissolveRaf) {
            cancelAnimationFrame(this._dissolveRaf);
            this._dissolveRaf = null;
        }
        this._cleanupDissolveOutgoing();
        this._removeFreezeOverlay();

        const oldVideo = this.activeVideo;
        const oldVideoTexture = this.activeVideoTexture;
        const oldMap = this._getSphereMap();
        const blendMs = Math.max(600, Number(duration) || 1800);
        const nextSphereYaw = typeof sphereYaw === 'number' ? sphereYaw : this.sphereRotationY;
        const holdPitch = this.targetPitch;
        const holdYaw = this.targetYaw;
        const holdSphereYaw = this.sphereRotationY;

        if (resetScale) this._setSphereScale(1);

        // Destination texture (already preloaded by transitionSphere)
        let nextTex = null;
        if (mediaType === 'video') {
            nextTex = new THREE.VideoTexture(media);
            nextTex.minFilter = THREE.LinearFilter;
            nextTex.magFilter = THREE.LinearFilter;
            nextTex.generateMipmaps = false;
            this.activeVideo = media;
            this.activeVideoTexture = nextTex;
            const playPromise = media.play();
            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch((err) => console.warn('360 video autoplay blocked:', err));
            }
        } else {
            nextTex = media;
            nextTex.minFilter = THREE.LinearFilter;
            nextTex.generateMipmaps = false;
        }

        // Freeze HTML standees at the current view before any camera/sphere move
        if (typeof onDissolveStart === 'function') {
            try { onDissolveStart(); } catch (err) { console.warn('onDissolveStart failed:', err); }
        }

        // Snapshot current view so the outgoing angle never rotates while fading
        let freeze = null;
        try {
            freeze = this._captureFreezeOverlay();
            if (freeze) {
                freeze.style.opacity = '1';
                freeze.style.filter = 'brightness(1)';
            }
        } catch (err) {
            console.warn('Freeze capture failed, falling back to mesh ghost:', err);
        }

        // Environment-colored veil — first sphere fades through translucent --dark-bg
        this._ensureFadeEnvVeil();

        // Fallback ghost if canvas capture unavailable
        if (!freeze && oldMap) {
            const outMat = new THREE.MeshBasicMaterial({
                map: oldMap,
                color: 0xffffff,
                transparent: true,
                opacity: 1,
                depthWrite: false,
                depthTest: false,
                side: THREE.FrontSide
            });
            const outgoing = new THREE.Mesh(this.sphere.geometry, outMat);
            outgoing.position.copy(this.sphere.position);
            outgoing.scale.copy(this.sphere.scale);
            outgoing.rotation.y = THREE.MathUtils.degToRad(holdSphereYaw);
            outgoing.renderOrder = 10;
            this.scene.add(outgoing);
            this._dissolveOutgoing = outgoing;
        }

        // Destination ready on frame 1 under the black fade (not after fade ends)
        this._restoreBasicSphereMaterial(nextTex, { opacity: 1 });
        if (!keepLookDuringFade) {
            this.setSphereRotationY(nextSphereYaw);
            if (typeof targetPitch === 'number' && typeof targetYaw === 'number') {
                this.setLookAt(targetPitch, targetYaw);
            } else {
                this._applyCameraFromLook();
            }
        } else {
            this.setSphereRotationY(holdSphereYaw);
            this.pitch = holdPitch;
            this.yaw = holdYaw;
            this.targetPitch = holdPitch;
            this.targetYaw = holdYaw;
            this._applyCameraFromLook();
        }

        // Mount destination guides under freeze, then optionally re-freeze so the
        // zoom fade shows next 360 + stuck first frame (not the previous room).
        if (typeof onDestinationReady === 'function') {
            try {
                const destReady = onDestinationReady();
                if (destReady && typeof destReady.then === 'function') {
                    await destReady;
                }
            } catch (err) {
                console.warn('onDestinationReady failed:', err);
            }
        }
        if (recaptureFreezeAfterDestination) {
            try {
                this.renderer.render(this.scene, this.camera);
                freeze = this._captureFreezeOverlay();
                if (freeze) {
                    freeze.style.opacity = '1';
                    freeze.style.filter = 'brightness(1)';
                }
            } catch (err) {
                console.warn('Destination freeze recapture failed:', err);
            }
        }

        const endFov = typeof targetFov === 'number' ? targetFov : this.fov;
        // Start from the destination lookFov (never drag the previous screen's zoom in)
        const startFov = endFov;
        const peakFov = Math.max(this.minFov, endFov - 4);
        // First half: outgoing → env veil; second half: veil → next sphere
        const veilPeakAt = 0.48;
        const veilCap = Math.max(0, Math.min(1,
            Number.isFinite(Number(veilStrength)) ? Number(veilStrength) : 1));

        const start = performance.now();
        await new Promise((resolve) => {
            const step = (now) => {
                if (gen !== this._dissolveGen) {
                    resolve();
                    return;
                }
                const t = Math.min(1, (now - start) / blendMs);
                const progress = t * t * (3 - 2 * t);

                let outgoingOp;
                let veilNorm;
                if (progress <= veilPeakAt) {
                    const u = progress / veilPeakAt;
                    const e = u * u * (3 - 2 * u);
                    outgoingOp = 1 - e;
                    veilNorm = e;
                } else {
                    const u = (progress - veilPeakAt) / (1 - veilPeakAt);
                    const e = u * u * (3 - 2 * u);
                    outgoingOp = 0;
                    veilNorm = 1 - e;
                }
                const veilOp = veilNorm * veilCap;

                // Subtle stepping-forward zoom, then settle on destination FOV
                let fovNow;
                let zoomE = 0;
                if (t < 0.55) {
                    const z = t / 0.55;
                    zoomE = z * z * (3 - 2 * z);
                    fovNow = startFov + (peakFov - startFov) * zoomE;
                } else {
                    const z = (t - 0.55) / 0.45;
                    const ze = z * z * (3 - 2 * z);
                    zoomE = 1 - ze;
                    fovNow = peakFov + (endFov - peakFov) * ze;
                }
                this.setFov(fovNow, true);

                if (this._freezeOverlay) {
                    this._freezeOverlay.style.opacity = String(outgoingOp);
                    if (recaptureFreezeAfterDestination) {
                        // Freeze already shows next 360 + stuck guide — zoom it, don't crush to black
                        this._freezeOverlay.style.filter = 'brightness(1)';
                        this._freezeOverlay.style.transform = `scale(${1 + 0.14 * zoomE})`;
                    } else {
                        // Soften toward environment dark as the first sphere fades
                        const bright = 0.55 + outgoingOp * 0.45;
                        this._freezeOverlay.style.filter = `brightness(${bright})`;
                    }
                }
                if (this._fadeEnvVeil) {
                    this._fadeEnvVeil.style.opacity = String(veilOp);
                }
                if (this._dissolveOutgoing && this._dissolveOutgoing.material) {
                    this._dissolveOutgoing.material.opacity = outgoingOp;
                    // Tint toward environment dark (#0b1522 ≈ 0.04, 0.08, 0.13)
                    const k = outgoingOp;
                    this._dissolveOutgoing.material.color.setRGB(
                        0.04 + k * 0.96,
                        0.08 + k * 0.92,
                        0.13 + k * 0.87
                    );
                    this._dissolveOutgoing.rotation.y = THREE.MathUtils.degToRad(holdSphereYaw);
                }

                // Keep destination orientation locked under the fade
                if (!keepLookDuringFade) {
                    this.setSphereRotationY(nextSphereYaw);
                    if (typeof targetPitch === 'number' && typeof targetYaw === 'number') {
                        this.pitch = targetPitch;
                        this.yaw = targetYaw;
                        this.targetPitch = targetPitch;
                        this.targetYaw = targetYaw;
                    }
                    this._applyCameraFromLook();
                } else {
                    this.setSphereRotationY(holdSphereYaw);
                    this.pitch = holdPitch;
                    this.yaw = holdYaw;
                    this.targetPitch = holdPitch;
                    this.targetYaw = holdYaw;
                    this._applyCameraFromLook();
                }

                // Outgoing elements only while first sphere is visible; next elements
                // stay at 0 until blackout clears (driven by app via incomingOp).
                // incomingOp uses uncapped veilNorm so soft veil still reveals CTAs 0→1.
                const incomingOp = progress <= veilPeakAt ? 0 : (1 - veilNorm);
                const phase = progress <= veilPeakAt ? 'out' : 'in';
                if (phase === 'out') {
                    this.setScreenOverlaysOpacity(outgoingOp);
                } else {
                    // Hold next-sphere overlays at whatever the app set (usually incomingOp)
                    // — do not restore outgoing overlays under the clearing veil.
                }
                if (typeof onDissolveProgress === 'function') {
                    try {
                        onDissolveProgress(progress, outgoingOp, {
                            veilOp,
                            incomingOp,
                            phase,
                            blackoutDone: veilNorm <= 0.02 && phase === 'in'
                        });
                    } catch (_) { /* ignore */ }
                }

                if (t < 1) {
                    this._dissolveRaf = requestAnimationFrame(step);
                } else {
                    this._dissolveRaf = null;
                    resolve();
                }
            };
            this._dissolveRaf = requestAnimationFrame(step);
        });

        if (gen !== this._dissolveGen) return;

        this._cleanupDissolveOutgoing();
        this._removeFreezeOverlay();
        // Final beat: next 360 is fully clear — allow incoming elements at full opacity
        if (typeof onDissolveProgress === 'function') {
            try {
                onDissolveProgress(1, 0, {
                    veilOp: 0,
                    incomingOp: 1,
                    phase: 'in',
                    blackoutDone: true
                });
            } catch (_) { /* ignore */ }
        } else {
            // Paths that mounted overlays before dissolve (no app opacity driver)
            // left them at 0 after the outgoing fade — restore so map/TV plates show.
            this.setScreenOverlaysOpacity(1);
        }

        if (!keepLookDuringFade) {
            this.setSphereRotationY(nextSphereYaw);
            if (typeof targetPitch === 'number' && typeof targetYaw === 'number') {
                this.setLookAt(targetPitch, targetYaw);
            }
        }
        this._finishSphereOpaque();
        this.setFov(endFov, true);
        this._applyCameraFromLook();

        if (oldVideo && oldVideo !== this.activeVideo) {
            oldVideo.pause();
            oldVideo.removeAttribute('src');
            oldVideo.load();
        }
        if (oldVideoTexture && oldVideoTexture !== this.activeVideoTexture && oldVideoTexture !== nextTex) {
            oldVideoTexture.dispose();
        } else if (oldMap && oldMap !== this.activeVideoTexture && oldMap !== nextTex) {
            try { oldMap.dispose(); } catch (_) { /* ignore */ }
        }
    }

    preloadVideo(videoUrl, options = {}) {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.src = this._resolveMediaUrl(videoUrl);
            video.crossOrigin = 'anonymous';
            // Ambient 360 loops by default; one-shot transitions set loop: false
            video.loop = options.loop !== false;
            video.muted = options.muted !== false;
            video.playsInline = true;
            video.setAttribute('playsinline', '');
            video.setAttribute('webkit-playsinline', '');
            video.preload = 'auto';

            const onReady = () => {
                video.removeEventListener('loadeddata', onReady);
                video.removeEventListener('error', onError);
                resolve(video);
            };
            const onError = () => {
                video.removeEventListener('loadeddata', onReady);
                video.removeEventListener('error', onError);
                reject(new Error('Error loading 360 video: ' + videoUrl));
            };

            video.addEventListener('loadeddata', onReady);
            video.addEventListener('error', onError);
            video.load();
        });
    }

    /**
     * Clamp sphere stills to GPU maxTextureSize (preserve aspect).
     * Oversized maps (e.g. 15520×7760) cause rotate shimmer / hitch when uploaded raw.
     */
    _clampTextureToGpuLimit(texture) {
        if (!texture || !texture.image || !this.renderer) return texture;
        const img = texture.image;
        const srcW = img.naturalWidth || img.width || 0;
        const srcH = img.naturalHeight || img.height || 0;
        if (!srcW || !srcH) return texture;

        const gpuMax = (this.renderer.capabilities
            && this.renderer.capabilities.maxTextureSize)
            ? this.renderer.capabilities.maxTextureSize
            : 8192;
        // Soft cap 8192 — huge equirects (15k+) shimmer/hitch on rotate even when GPU allows more
        const maxSize = Math.min(gpuMax, 8192);
        if (srcW <= maxSize && srcH <= maxSize) return texture;

        const scale = Math.min(maxSize / srcW, maxSize / srcH);
        const dstW = Math.max(1, Math.floor(srcW * scale));
        const dstH = Math.max(1, Math.floor(srcH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = dstW;
        canvas.height = dstH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return texture;
        ctx.drawImage(img, 0, 0, dstW, dstH);

        const clamped = new THREE.CanvasTexture(canvas);
        clamped.minFilter = THREE.LinearFilter;
        clamped.magFilter = THREE.LinearFilter;
        clamped.generateMipmaps = false;
        clamped.needsUpdate = true;
        if (THREE.LinearEncoding !== undefined) {
            clamped.encoding = THREE.LinearEncoding;
        }
        if ('colorSpace' in clamped && THREE.NoColorSpace !== undefined) {
            clamped.colorSpace = THREE.NoColorSpace;
        } else if ('colorSpace' in clamped && THREE.LinearSRGBColorSpace !== undefined) {
            clamped.colorSpace = THREE.LinearSRGBColorSpace;
        }
        try { texture.dispose(); } catch (_) { /* ignore */ }
        return clamped;
    }

    preloadTexture(imageUrl) {
        const resolved = this._resolveMediaUrl(imageUrl);
        return new Promise((resolve, reject) => {
            this.textureLoader.load(
                resolved,
                (texture) => resolve(this._clampTextureToGpuLimit(texture)),
                undefined,
                (err) => reject(err || new Error('Error loading texture: ' + imageUrl))
            );
        });
    }

    _removeFreezeOverlay() {
        if (this._freezeOverlay && this._freezeOverlay.parentNode) {
            this._freezeOverlay.parentNode.removeChild(this._freezeOverlay);
        }
        this._freezeOverlay = null;
        if (this._fadeEnvVeil && this._fadeEnvVeil.parentNode) {
            this._fadeEnvVeil.parentNode.removeChild(this._fadeEnvVeil);
        }
        this._fadeEnvVeil = null;
        // Legacy cleanup
        if (this._fadeWhiteVeil && this._fadeWhiteVeil.parentNode) {
            this._fadeWhiteVeil.parentNode.removeChild(this._fadeWhiteVeil);
        }
        this._fadeWhiteVeil = null;
        if (this._fadeBlackVeil && this._fadeBlackVeil.parentNode) {
            this._fadeBlackVeil.parentNode.removeChild(this._fadeBlackVeil);
        }
        this._fadeBlackVeil = null;
    }

    /**
     * Hold the previous frame while the next 360 + guide avatar prepare,
     * then drop the hold so both appear in the same reveal.
     */
    beginPairedRevealHold() {
        this._pairedRevealGen = (this._pairedRevealGen || 0) + 1;
        // Defer PLAYBACK only — first-frame poster stays stuck & visible on the plate
        this._deferVideoAvatarReveal = true;
        try {
            this._captureFreezeOverlay();
        } catch (_) { /* ignore */ }
        return this._pairedRevealGen;
    }

    /**
     * Start guide playback without wiping the stuck first frame.
     * Seeking/play can briefly yield an empty video frame — hold the poster until
     * the first real frame is painted.
     */
    _startVideoAvatarPlayback(entry) {
        if (!entry || !entry.isVideo || !entry.videoEl) return;
        const video = entry.videoEl;
        if (entry.idleOnly) {
            entry.mesh && (entry.mesh.visible = entry._wantVisible !== false);
            entry._posterHold = false;
            entry._videoPlaying = false;
            this._restartVideoAvatarIdleLoop(entry);
            return;
        }
        if (!entry._hasPoster) {
            this._stickAvatarFirstFrame(entry, entry._videoSrc || entry._videoUrl);
        }
        entry.mesh && (entry.mesh.visible = entry._wantVisible !== false);
        entry._posterHold = true;
        entry._videoPlaying = false;
        entry._videoIdleLoop = false;
        try { video.playbackRate = 0.9; } catch (_) { /* ignore */ }
        // Only seek when not already at the start — seek clears the decoded frame
        const nearStart = !(video.currentTime > 0.08);
        if (!nearStart) {
            try { video.currentTime = 0; } catch (_) { /* ignore */ }
        }

        const releasePoster = () => {
            if (!entry._posterHold) return;
            this._updateVideoAvatarFrame(entry);
            entry._posterHold = false;
            entry._videoPlaying = true;
            // Unmute only once the stuck frame is replaced — never during a transition
            if (!this._deferVideoAvatarReveal && !this._transitioning && !this._isAppAudioMuted()) {
                video.muted = false;
                video.volume = 1;
            } else {
                video.muted = true;
            }
        };

        const onPlaying = () => {
            video.removeEventListener('playing', onPlaying);
            // Next painted frame after decode — keep poster until then
            requestAnimationFrame(() => {
                requestAnimationFrame(releasePoster);
            });
        };
        video.addEventListener('playing', onPlaying);
        // Decode/play muted until poster releases (avoids VO before transition/visual settle)
        video.muted = true;
        video.volume = 1;
        const p = video.play();
        if (p && typeof p.catch === 'function') {
            p.catch(() => {
                const unlock = () => {
                    video.muted = true;
                    video.play().then(() => onPlaying()).catch(() => {
                        entry._posterHold = false;
                        entry._videoPlaying = true;
                        if (!this._deferVideoAvatarReveal && !this._transitioning && !this._isAppAudioMuted()) {
                            video.muted = false;
                        }
                    });
                    window.removeEventListener('pointerdown', unlock, true);
                };
                window.addEventListener('pointerdown', unlock, true);
            });
        }
        // Safety: never leave poster-hold stuck forever
        setTimeout(() => {
            if (entry._posterHold) releasePoster();
        }, 700);
    }

    /** Unmute + play prepared video guides (poster already stuck & visible). */
    revealSceneVideoAvatars() {
        // Never start guide VO while a sphere dissolve / teleport is still running
        if (this._transitioning) {
            this._deferVideoAvatarReveal = true;
            this._pendingGuideReveal = true;
            return;
        }
        this._pendingGuideReveal = false;
        this._deferVideoAvatarReveal = false;
        (this._sceneAvatars || []).forEach((entry) => {
            if (!entry || !entry.isVideo || !entry.mesh) return;
            if (entry._wantVisible === false) {
                entry.mesh.visible = false;
                return;
            }
            if (!entry._hasPoster) {
                this._stickAvatarFirstFrame(entry, entry._videoSrc || entry._videoUrl);
            }
            entry.mesh.visible = true;
            if (entry.videoEl && entry.videoEl.readyState >= 2) {
                this._startVideoAvatarPlayback(entry);
            } else {
                entry._videoPlaying = true;
            }
        });
        this._syncVideoAvatarAudio();
    }

    /**
     * Resolves when each visible guide has a stuck first frame (poster), not merely video readyState.
     */
    whenSceneVideoAvatarsReady(timeoutMs = 900) {
        const start = performance.now();
        return new Promise((resolve) => {
            const tick = () => {
                const list = (this._sceneAvatars || []).filter((e) => e && e.isVideo && e._wantVisible !== false);
                list.forEach((e) => {
                    if (!e._hasPoster) this._stickAvatarFirstFrame(e, e._videoSrc);
                });
                const pending = list.filter((e) => !e._hasPoster);
                if (!pending.length || (performance.now() - start) >= timeoutMs) {
                    resolve();
                    return;
                }
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }

    endPairedRevealHold(gen = null) {
        if (gen != null && this._pairedRevealGen !== gen) return;
        // Ensure poster is stuck before freeze drops, then start play (poster held)
        (this._sceneAvatars || []).forEach((e) => {
            if (e && e.isVideo && e._wantVisible !== false) {
                if (!e._hasPoster) this._stickAvatarFirstFrame(e, e._videoSrc);
                if (e.mesh) e.mesh.visible = true;
                e._posterHold = true;
            }
        });
        this._removeFreezeOverlay();
        this.revealSceneVideoAvatars();
    }

    _ensureFadeEnvVeil() {
        if (this._fadeEnvVeil && this._fadeEnvVeil.parentNode) {
            this._fadeEnvVeil.style.opacity = '0';
            return this._fadeEnvVeil;
        }
        const veil = document.createElement('div');
        veil.className = 'scene-fade-env';
        veil.setAttribute('aria-hidden', 'true');
        veil.style.opacity = '0';
        this.container.appendChild(veil);
        this._fadeEnvVeil = veil;
        return veil;
    }

    _captureFreezeOverlay() {
        // Keep any black veil; only replace the freeze image
        if (this._freezeOverlay && this._freezeOverlay.parentNode) {
            this._freezeOverlay.parentNode.removeChild(this._freezeOverlay);
        }
        this._freezeOverlay = null;
        // Force one render so the freeze frame matches the zoomed current view
        this.renderer.render(this.scene, this.camera);
        const dataUrl = this.renderer.domElement.toDataURL('image/jpeg', 0.92);
        const img = document.createElement('img');
        img.className = 'scene-freeze-overlay';
        img.alt = '';
        img.src = dataUrl;
        img.setAttribute('aria-hidden', 'true');
        // Sit above the WebGL canvas, below hotspots/HUD when those are cleared
        this.container.appendChild(img);
        this._freezeOverlay = img;
        return img;
    }

    _fadeFreezeOverlay(duration = 500, { continueZoom = true, peakScale = 1.22 } = {}) {
        const img = this._freezeOverlay;
        if (!img) return Promise.resolve();

        return new Promise((resolve) => {
            const start = performance.now();
            const step = (now) => {
                const t = Math.min(1, (now - start) / duration);
                // Start transparenting immediately from click; ease out near the end
                const fadeE = this._easeInCubic(t);
                const zoomE = this._easeOutCubic(t);
                img.style.opacity = String(1 - fadeE);
                if (continueZoom) {
                    img.style.transform = `scale(${1 + (peakScale - 1) * zoomE})`;
                }
                if (t < 1) {
                    requestAnimationFrame(step);
                } else {
                    this._removeFreezeOverlay();
                    resolve();
                }
            };
            requestAnimationFrame(step);
        });
    }

    /**
     * Sphere → sphere teleport: preload next panorama, then shader-blend uTex1→uTex2.
     */
    async transitionSphere({
        mediaType = 'image',
        url,
        targetPitch = 0,
        targetYaw = 0,
        targetFov = null,
        sphereYaw = 0,
        dissolveDuration = 1800,
        keepLookDuringFade = false,
        onSwapped = null,
        onDissolveStart = null,
        onDissolveProgress = null,
        onDestinationReady = null,
        recaptureFreezeAfterDestination = false,
        veilStrength = 1
    } = {}) {
        if (this._transitioning) return;
        this._transitioning = true;
        this._syncLookInputUi();
        this._setLookInputLocked(true);

        const endFov = typeof targetFov === 'number' ? targetFov : this.maxFov;

        try {
            this._cancelCameraAnim();
            this._setLookInputLocked(true);
            this._setSphereScale(1);

            // Preload + decode before blend — zero drop frames when dissolve starts
            let media = null;
            try {
                media = mediaType === 'video'
                    ? await this.preloadVideo(url)
                    : await this.preloadTexture(url);
            } catch (err) {
                console.error('transitionSphere media failed:', url, err);
            }

            if (media) {
                await this.dissolveToMedia({
                    mediaType,
                    media,
                    sphereYaw,
                    targetPitch,
                    targetYaw,
                    targetFov: endFov,
                    duration: dissolveDuration,
                    resetScale: true,
                    keepLookDuringFade,
                    onDissolveStart,
                    onDissolveProgress,
                    onDestinationReady,
                    recaptureFreezeAfterDestination,
                    veilStrength
                });
            } else {
                if (typeof onDissolveStart === 'function') {
                    try { onDissolveStart(); } catch (_) { /* ignore */ }
                }
                if (typeof onDestinationReady === 'function') {
                    try {
                        const destReady = onDestinationReady();
                        if (destReady && typeof destReady.then === 'function') {
                            await destReady;
                        }
                    } catch (_) { /* ignore */ }
                }
                if (typeof onDissolveProgress === 'function') {
                    try { onDissolveProgress(1, 0); } catch (_) { /* ignore */ }
                }
                this.setSphereRotationY(sphereYaw || 0);
                this.setLookAt(targetPitch, targetYaw);
                this.setFov(endFov, true);
            }

            this._setSphereScale(1);
            if (typeof onSwapped === 'function') onSwapped();
        } finally {
            this._setSphereScale(1);
            // Safe after shader teleport — only MeshBasicMaterial uses these flags
            const mat = this.sphere && this.sphere.material;
            if (mat && !mat.isShaderMaterial) {
                mat.opacity = 1;
                mat.transparent = false;
                mat.depthWrite = true;
                mat.depthTest = true;
                mat.needsUpdate = true;
            }
            this._transitioning = false;
            this._setLookInputLocked(false);
            // Guide VO was deferred mid-dissolve — start it now that the cut is done
            if (this._pendingGuideReveal) {
                this._pendingGuideReveal = false;
                try { this.revealSceneVideoAvatars(); } catch (_) { /* ignore */ }
            }
        }
    }

    /**
     * Portal / scene handoff — crossfade only (no camera move).
     */
    async transitionForward({
        mediaType = 'video',
        url,
        targetPitch = 0,
        targetYaw = 0,
        targetFov = 75,
        sphereYaw = 0,
        duration = 900,
        onSwapped = null,
        onDissolveStart = null,
        onDissolveProgress = null,
        onDestinationReady = null,
        recaptureFreezeAfterDestination = false,
        veilStrength = 1
    } = {}) {
        return this.transitionSphere({
            mediaType,
            url,
            targetPitch,
            targetYaw,
            targetFov,
            sphereYaw,
            dissolveDuration: Math.max(900, Number(duration) || 1800),
            onSwapped,
            onDissolveStart,
            onDissolveProgress,
            onDestinationReady,
            recaptureFreezeAfterDestination,
            veilStrength
        });
    }

    loadTexture(imageUrl, onComplete, options = {}) {
        const sphereYaw = typeof options.sphereYaw === 'number' ? options.sphereYaw : this.sphereRotationY;
        const targetPitch = typeof options.targetPitch === 'number' ? options.targetPitch : null;
        const targetYaw = typeof options.targetYaw === 'number' ? options.targetYaw : null;
        const targetFov = typeof options.targetFov === 'number' ? options.targetFov : null;
        const keepLookDuringFade = !!options.keepLookDuringFade;
        const hardCut = !!options.hardCut;
        const dissolveDuration = typeof options.dissolveDuration === 'number' ? options.dissolveDuration : 900;
        const loadId = ++this._mediaLoadSeq;

        this.preloadTexture(imageUrl)
            .then(async (texture) => {
                // A newer Navigate / scene load superseded this one — don't clobber look or media
                if (loadId !== this._mediaLoadSeq) return;
                if (hardCut) {
                    // Cancel any in-flight fade that could leave opacity at 0
                    this._dissolveGen += 1;
                    if (this._dissolveRaf) {
                        cancelAnimationFrame(this._dissolveRaf);
                        this._dissolveRaf = null;
                    }
                    if (typeof sphereYaw === 'number') this.setSphereRotationY(sphereYaw);
                    if (!keepLookDuringFade && typeof targetPitch === 'number' && typeof targetYaw === 'number') {
                        this.setLookAt(targetPitch, targetYaw);
                    }
                    if (typeof targetFov === 'number') this.setFov(targetFov, true);
                    this._applyTexture(texture, { opacity: 1, keepOldMedia: false });
                    this._finishSphereOpaque();
                } else {
                    await this.dissolveToMedia({
                        mediaType: 'image',
                        media: texture,
                        sphereYaw,
                        targetPitch: keepLookDuringFade ? null : targetPitch,
                        targetYaw: keepLookDuringFade ? null : targetYaw,
                        targetFov,
                        duration: dissolveDuration
                    });
                }
                if (loadId !== this._mediaLoadSeq) return;
                this._finishSphereOpaque();
                if (onComplete) onComplete();
            })
            .catch((err) => {
                console.error("Error loading texture:", imageUrl, err);
                if (loadId !== this._mediaLoadSeq) return;
                this._finishSphereOpaque();
                if (onComplete) onComplete();
            });
    }

    setSphereRotationY(degrees) {
        this.sphereRotationY = ((Number(degrees) % 360) + 360) % 360;
        this.sphere.rotation.y = THREE.MathUtils.degToRad(this.sphereRotationY);
    }

    /**
     * Stick avatar images onto the 360 sphere (true 3D — moves with look like gum on glass).
     * Parent to sphere so sphereYaw keeps them glued to the panorama.
     */
    _disposeSceneAvatar(entry) {
        if (!entry) return;
        if (entry.mixer) {
            try { entry.mixer.stopAllAction(); } catch (e) { /* ignore */ }
            entry.mixer = null;
        }
        if (entry._videoLoopTimer) {
            clearTimeout(entry._videoLoopTimer);
            entry._videoLoopTimer = null;
        }
        if (entry.videoEl) {
            try {
                entry.videoEl.pause();
                // Return decoded guide to the warm pool instead of killing the buffer
                const src = entry._videoSrc || entry.videoEl.getAttribute('src');
                if (src && entry.isVideo) {
                    entry.videoEl.muted = true;
                    const cache = this._avatarVideoWarm || (this._avatarVideoWarm = new Map());
                    const resolved = this._resolveMediaUrl(src);
                    if (!cache.has(resolved) || !cache.get(resolved).ready) {
                        cache.set(resolved, {
                            video: entry.videoEl,
                            ready: entry.videoEl.readyState >= 2,
                            promise: Promise.resolve(entry.videoEl)
                        });
                    } else {
                        entry.videoEl.removeAttribute('src');
                        entry.videoEl.load();
                    }
                } else {
                    entry.videoEl.removeAttribute('src');
                    entry.videoEl.load();
                }
            } catch (e) { /* ignore */ }
            entry.videoEl = null;
        }
        if (entry.canvas) entry.canvas = null;
        if (entry.mesh && entry.mesh.parent) {
            entry.mesh.parent.remove(entry.mesh);
        }
        if (entry.mesh) {
            entry.mesh.traverse((child) => {
                if (child.geometry) child.geometry.dispose();
                const mats = child.material
                    ? (Array.isArray(child.material) ? child.material : [child.material])
                    : [];
                mats.forEach((mat) => {
                    if (!mat) return;
                    if (mat.map) mat.map.dispose();
                    mat.dispose();
                });
            });
        }
    }

    clearSceneAvatars() {
        (this._sceneAvatars || []).forEach((entry) => {
            if (entry && entry.isVideo) this._parkVideoAvatar(entry);
            else this._disposeSceneAvatar(entry);
        });
        this._sceneAvatars = [];
    }

    /** Placement/appearance fingerprint — identical → the live avatar can be kept as is. */
    _avatarSignature(h) {
        return JSON.stringify([
            h.type, h.model || null, h.image || null, h.video || null, h.glue || null, h.anchor || null,
            h.pitch, h.yaw, h.radius, h.worldHeight, h.worldWidth, h.modelScale,
            h.worldRot, h.worldRotX, h.worldRotZ, h.offsetX, h.offsetY, !!h.flipX, !!h.flipY, !!h.lit,
            !!h.metallicFrame, !!h.goldenFrame, !!h.emissiveDisplay,
            h.frameMetalness, h.frameRoughness, h.frameEmissive, h.frameLightWrap,
            h.posterBrightness, h.faceCamera !== false, !!h.compensateViewTilt,
            !!h.wallMount, h.displayImage || null, !!h.halfBody,
            typeof h.curveCut === 'number' ? h.curveCut : null,
            typeof h.curveSoft === 'number' ? h.curveSoft : null,
            typeof h.curveRadius === 'number' ? h.curveRadius : null
        ]);
    }

    /**
     * Diff-based sync: avatars whose data did not change are KEPT (no dispose / GLB
     * reload / idle restart), so unlocking hotspots mid-narration doesn't make the
     * guide vanish, T-pose or snap back to frame 0 of his animation.
     */
    syncSceneAvatars(hotspotList = []) {
        const wanted = (hotspotList || []).filter((h) => h && !h.hidden
            && (h.type === 'avatar' || (h.glue && h.image)));
        const existing = this._sceneAvatars || [];
        const kept = new Set();
        const toAdd = [];

        wanted.forEach((h) => {
            const sig = this._avatarSignature(h);
            const match = existing.find((e) => !kept.has(e) && e.id === h.id && e.sig === sig);
            if (match) {
                kept.add(match);
                const wasIdleOnly = !!match.idleOnly;
                match.idleOnly = !!h.idleOnly;
                const wantVisible = match.isModel
                    ? (!!match.modelRoot && !h.hidden)
                    : !h.hidden;
                if (match.isVideo) match._wantVisible = wantVisible;
                if (match.mesh) {
                    // Keep stuck first-frame visible; defer only blocks playback
                    match.mesh.visible = wantVisible;
                    if (match.isVideo && wantVisible && !match._hasPoster) {
                        this._stickAvatarFirstFrame(match, match._videoSrc);
                    }
                }
                // Pause + mute when deferred or hidden; play only when revealed.
                // If idleOnly just turned off (e.g. CEO video closed), play full video at 0.9x.
                // Otherwise if already speaking / idling, leave playback alone.
                if (match.isVideo && match.videoEl) {
                    if (match.mesh && match.mesh.visible && !this._deferVideoAvatarReveal) {
                        const alreadyLive = !!(match._videoPlaying || match._videoIdleLoop)
                            && !match.videoEl.paused;
                        if (!alreadyLive || (wasIdleOnly && !match.idleOnly)) {
                            this._startVideoAvatarPlayback(match);
                        }
                    } else {
                        match._videoPlaying = false;
                        match._posterHold = true;
                        match._videoIdleLoop = false;
                        if (match._videoLoopTimer) {
                            clearTimeout(match._videoLoopTimer);
                            match._videoLoopTimer = null;
                        }
                        match.videoEl.pause();
                        match.videoEl.muted = true;
                    }
                }
            } else {
                toAdd.push({ h, sig });
            }
        });

        existing.forEach((e) => {
            if (kept.has(e)) return;
            // Keep guide decode warm across 360 switches — park instead of dispose
            if (e && e.isVideo) this._parkVideoAvatar(e);
            else this._disposeSceneAvatar(e);
        });
        this._sceneAvatars = existing.filter((e) => kept.has(e));

        toAdd.forEach(({ h, sig }) => {
            const parked = this._takeParkedVideoAvatar(h);
            if (parked) {
                this._reviveParkedVideoAvatar(parked, h, sig);
                return;
            }
            const entry = this.addSceneAvatar(h);
            if (entry) entry.sig = sig;
        });
        // Only one video guide should speak at a time
        this._syncVideoAvatarAudio();
        // Rebuilt avatar → ease gestures in instead of popping to full pose
        if (toAdd.length && this.gestures && this.gestures.resetBlend) this.gestures.resetBlend();
    }

    /**
     * After full VO ends: seek to last 2s (wait for seeked) then play at half speed.
     * Calling play() while ended without a completed seek restarts from 0 in browsers.
     */
    _restartVideoAvatarIdleLoop(entry, { fromTimeupdate = false } = {}) {
        const video = entry && entry.videoEl;
        if (!video || !(entry.mesh && entry.mesh.visible)) return;
        const LAST_LOOP_SEC = (typeof entry.idleLoopSec === 'number' && entry.idleLoopSec > 0) ? entry.idleLoopSec : 4;
        const IDLE_RATE = 0.5;
        const dur = Number(video.duration);
        if (!Number.isFinite(dur) || dur <= 0) {
            if (!entry._idleMetaBound) {
                entry._idleMetaBound = true;
                video.addEventListener('loadedmetadata', () => {
                    entry._idleMetaBound = false;
                    if (entry._videoIdleLoop || entry.idleOnly) {
                        this._restartVideoAvatarIdleLoop(entry);
                    }
                }, { once: true });
            }
            return;
        }
        const start = Math.max(0, dur - LAST_LOOP_SEC);
        entry._videoIdleLoop = true;

        const playIdle = () => {
            if (!entry.videoEl || !(entry.mesh && entry.mesh.visible)) return;
            try { video.playbackRate = IDLE_RATE; } catch (_) { /* ignore */ }
            video.muted = entry.idleOnly ? true : !!this._isAppAudioMuted();
            video.volume = 1;
            video.play().catch(() => {});
        };

        // Already inside last-2s window (timeupdate wrap) — just snap back
        if (fromTimeupdate && video.currentTime >= start - 0.05) {
            try { video.currentTime = start; } catch (_) { /* ignore */ }
            try { video.playbackRate = IDLE_RATE; } catch (_) { /* ignore */ }
            if (video.paused) playIdle();
            return;
        }

        if (entry._videoLoopTimer) {
            clearTimeout(entry._videoLoopTimer);
            entry._videoLoopTimer = null;
        }
        try { video.pause(); } catch (_) { /* ignore */ }

        const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            if (entry._videoLoopTimer) {
                clearTimeout(entry._videoLoopTimer);
                entry._videoLoopTimer = null;
            }
            playIdle();
        };
        video.addEventListener('seeked', onSeeked);
        try {
            video.currentTime = start;
        } catch (_) {
            video.removeEventListener('seeked', onSeeked);
            playIdle();
            return;
        }
        // Fallback if seeked never fires (some browsers after ended)
        entry._videoLoopTimer = setTimeout(() => {
            video.removeEventListener('seeked', onSeeked);
            entry._videoLoopTimer = null;
            if (Math.abs(video.currentTime - start) > 0.35) {
                try { video.currentTime = start; } catch (_) { /* ignore */ }
            }
            playIdle();
        }, 300);
    }

    _isAppAudioMuted() {
        return !!(window.app && window.app.isAudioMuted);
    }

    /** Unmute + play the visible video guide; mute/pause all others. */
    _syncVideoAvatarAudio() {
        const list = this._sceneAvatars || [];
        const allowAudio = !this._deferVideoAvatarReveal && !this._transitioning && !this._isAppAudioMuted();
        list.forEach((entry) => {
            if (!entry || !entry.isVideo || !entry.videoEl) return;
            const on = !!(entry.mesh && entry.mesh.visible);
            if (on && allowAudio && !entry._posterHold && !entry.idleOnly) {
                entry.videoEl.muted = false;
                entry.videoEl.volume = 1;
                // Never bare play() after ended — that restarts from 0
                if (entry.videoEl.ended) {
                    this._restartVideoAvatarIdleLoop(entry);
                } else if (entry._videoIdleLoop) {
                    try { entry.videoEl.playbackRate = 0.5; } catch (_) { /* ignore */ }
                    if (entry.videoEl.paused) entry.videoEl.play().catch(() => {});
                } else if (entry.videoEl.paused) {
                    entry.videoEl.play().catch(() => {});
                }
            } else if (on && (!allowAudio || entry._posterHold)) {
                // Visible but not ready to speak — keep decode warm, stay muted
                entry.videoEl.muted = true;
            } else {
                entry._videoIdleLoop = false;
                if (entry._videoLoopTimer) {
                    clearTimeout(entry._videoLoopTimer);
                    entry._videoLoopTimer = null;
                }
                entry.videoEl.pause();
                entry.videoEl.muted = true;
            }
        });
    }

    addSceneAvatar(data) {
        const entry = this._addSceneAvatarImpl(data);
        if (entry && data) entry.sig = this._avatarSignature(data);
        return entry;
    }

    _addSceneAvatarImpl(data) {
        if (!data || !this.scene || !window.THREE) return null;

        const modelUrl = data.model
            ? this._resolveMediaUrl(data.model)
            : null;
        if (modelUrl) {
            return this._addSceneAvatarModel(data, modelUrl);
        }

        // Video plate (keyed + optional half-body curve) — sticks in 360 like image avatars
        if (data.video) {
            return this._addSceneAvatarVideo(data);
        }

        const imageUrl = this._resolveMediaUrl(data.image || 'assets/images/welcome_tip_avatar.png');
        const pitch = typeof data.pitch === 'number' ? data.pitch : 0;
        const yaw = typeof data.yaw === 'number' ? data.yaw : 0;
        const radius = typeof data.radius === 'number' ? data.radius : 430;
        const isGluedProp = !!data.glue && data.type !== 'avatar';
        // Tall full-body plate; aspect ~516×1458 — monitors use landscape worldWidth
        const height = typeof data.worldHeight === 'number'
            ? data.worldHeight
            : (isGluedProp ? 72 : 150);
        const width = typeof data.worldWidth === 'number'
            ? data.worldWidth
            : (isGluedProp ? height * 1.376 : height * 0.35);

        const geometry = new THREE.PlaneGeometry(width, height);
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            alphaTest: 0.05,
            depthWrite: false,
            // Must not depth-test against the panorama sphere or the plate vanishes
            depthTest: false,
            side: THREE.DoubleSide,
            opacity: 1
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.renderOrder = isGluedProp ? 9 : 10;
        mesh.frustumCulled = false;
        mesh.visible = !data.hidden;
        mesh.name = `scene-avatar-${data.id || 'unknown'}`;

        const entry = {
            id: data.id,
            pitch,
            yaw,
            radius,
            height,
            width,
            isModel: false,
            // Monitors / props: center on pitch/yaw. Avatars: feet on mark.
            anchor: data.anchor || (isGluedProp ? 'center' : 'feet'),
            worldRot: typeof data.worldRot === 'number' ? data.worldRot : 0,
            worldRotX: typeof data.worldRotX === 'number' ? data.worldRotX : 0,
            worldRotZ: typeof data.worldRotZ === 'number' ? data.worldRotZ : 0,
            offsetX: typeof data.offsetX === 'number' ? data.offsetX : 0,
            offsetY: typeof data.offsetY === 'number' ? data.offsetY : 0,
            flipX: !!data.flipX,
            flipY: !!data.flipY,
            mesh
        };

        // World space (same pitch/yaw as hotspots) — sticks in the 360 view
        this.scene.add(mesh);
        this._placeSceneAvatar(entry);
        this._sceneAvatars.push(entry);

        this.textureLoader.load(
            imageUrl,
            (texture) => {
                // Keep original PNG colors (same path as 360 video — no sRGB re-encode tint)
                texture.minFilter = THREE.LinearFilter;
                texture.magFilter = THREE.LinearFilter;
                texture.generateMipmaps = false;
                if (THREE.LinearEncoding !== undefined) {
                    texture.encoding = THREE.LinearEncoding;
                }
                if ('colorSpace' in texture && THREE.NoColorSpace !== undefined) {
                    texture.colorSpace = THREE.NoColorSpace;
                } else if ('colorSpace' in texture && THREE.LinearSRGBColorSpace !== undefined) {
                    texture.colorSpace = THREE.LinearSRGBColorSpace;
                }
                // Horizontal / vertical mirror for glued props (e.g. Level 2 kiosk)
                if (entry.flipX) {
                    texture.wrapS = THREE.RepeatWrapping;
                    texture.repeat.x = -1;
                    texture.offset.x = 1;
                }
                if (entry.flipY) {
                    texture.wrapT = THREE.RepeatWrapping;
                    texture.repeat.y = -1;
                    texture.offset.y = 1;
                }
                material.color.set(0xffffff);
                material.map = texture;
                material.needsUpdate = true;
                mesh.visible = !data.hidden;
            },
            undefined,
            (err) => console.warn('Scene avatar texture failed:', imageUrl, err)
        );

        return entry;
    }

    /**
     * Flat video avatar stuck in the 360 (canvas-keyed black BG + optional half-body curve).
     */
    _addSceneAvatarVideo(data) {
        const videoUrl = this._resolveMediaUrl(data.video);
        const pitch = typeof data.pitch === 'number' ? data.pitch : 0;
        const yaw = typeof data.yaw === 'number' ? data.yaw : 0;
        const radius = typeof data.radius === 'number' ? data.radius : 320;
        const height = typeof data.worldHeight === 'number' ? data.worldHeight : 150;
        const width = typeof data.worldWidth === 'number' ? data.worldWidth : height * 0.38;

        const geometry = new THREE.PlaneGeometry(width, height);
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            // No alphaTest — hard cut made a double black edge; soft alpha blends instead
            alphaTest: 0,
            depthWrite: false,
            depthTest: false,
            side: THREE.DoubleSide,
            opacity: 1
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.renderOrder = 11;
        mesh.frustumCulled = false;
        // Stay hidden until first keyed frame so it appears with the 360, not after a blank plate
        mesh.visible = false;
        mesh.name = `scene-avatar-video-${data.id || 'unknown'}`;

        const canvas = document.createElement('canvas');
        canvas.width = 360;
        canvas.height = 640;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        if (THREE.LinearEncoding !== undefined) texture.encoding = THREE.LinearEncoding;
        if ('colorSpace' in texture && THREE.NoColorSpace !== undefined) {
            texture.colorSpace = THREE.NoColorSpace;
        }
        // Mirror guide video horizontally / vertically when authored
        if (data.flipX) {
            texture.wrapS = THREE.RepeatWrapping;
            texture.repeat.x = -1;
            texture.offset.x = 1;
        }
        if (data.flipY) {
            texture.wrapT = THREE.RepeatWrapping;
            texture.repeat.y = -1;
            texture.offset.y = 1;
        }
        material.map = texture;

        // Prefer a decode-warmed element so first frame is ready with the environment
        let video = this._takeWarmedAvatarVideo(data.video);
        if (!video) {
            video = document.createElement('video');
            video.src = videoUrl;
            video.preload = 'auto';
            video.crossOrigin = 'anonymous';
            video.playsInline = true;
            video.setAttribute('playsinline', '');
        }
        video.muted = !!this._isAppAudioMuted();
        video.loop = false;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.volume = 1;

        const entry = {
            id: data.id,
            pitch,
            yaw,
            radius,
            height,
            width,
            isModel: false,
            isVideo: true,
            halfBody: !!data.halfBody,
            curveCut: typeof data.curveCut === 'number' ? data.curveCut : 38,
            curveSoft: typeof data.curveSoft === 'number' ? data.curveSoft : 55,
            curveRadius: typeof data.curveRadius === 'number' ? data.curveRadius : 50,
            anchor: data.anchor || 'feet',
            faceCamera: data.faceCamera !== false,
            worldRot: typeof data.worldRot === 'number' ? data.worldRot : 0,
            worldRotX: typeof data.worldRotX === 'number' ? data.worldRotX : 0,
            worldRotZ: typeof data.worldRotZ === 'number' ? data.worldRotZ : 0,
            offsetX: typeof data.offsetX === 'number' ? data.offsetX : 0,
            offsetY: typeof data.offsetY === 'number' ? data.offsetY : 0,
            flipX: !!data.flipX,
            flipY: !!data.flipY,
            mesh,
            videoEl: video,
            _videoSrc: videoUrl,
            canvas,
            canvasCtx: ctx,
            canvasTex: texture,
            _videoLoopTimer: null,
            _videoIdleLoop: false,
            idleOnly: !!data.idleOnly,
            idleLoopSec: typeof data.idleLoopSec === 'number' ? data.idleLoopSec : 4
        };

        this.scene.add(mesh);
        this._placeSceneAvatar(entry);
        this._sceneAvatars.push(entry);

        entry._wantVisible = !data.hidden;
        // Stick first keyed frame on the plate immediately (before 360 load / before play)
        this._stickAvatarFirstFrame(entry, data.video);

        const tryPlay = () => {
            if (!entry.mesh || !entry._wantVisible) return;
            if (!entry._hasPoster) this._stickAvatarFirstFrame(entry, data.video);
            entry.mesh.visible = true;
            if (this._deferVideoAvatarReveal) {
                entry._videoPlaying = false;
                entry._posterHold = true;
                video.muted = true;
                try { video.pause(); } catch (_) { /* ignore */ }
                return;
            }
            this._startVideoAvatarPlayback(entry);
        };
        // Full play once from start, then loop only the last 1 second at half speed
        video.addEventListener('ended', () => {
            this._restartVideoAvatarIdleLoop(entry);
        });
        video.addEventListener('timeupdate', () => {
            if (!entry._videoIdleLoop || !entry.videoEl) return;
            const dur = Number(video.duration);
            if (!Number.isFinite(dur) || dur <= 0) return;
            // Near end of idle segment → wrap to last 2s start (avoids ended gap)
            if (video.currentTime >= dur - 0.08) {
                this._restartVideoAvatarIdleLoop(entry, { fromTimeupdate: true });
            }
        });
        video.addEventListener('error', () => {
            console.warn('Scene video avatar failed:', videoUrl);
            // Fall back to static image plate if provided
            if (data.image) {
                this.textureLoader.load(this._resolveMediaUrl(data.image), (tex) => {
                    tex.minFilter = THREE.LinearFilter;
                    tex.magFilter = THREE.LinearFilter;
                    tex.generateMipmaps = false;
                    material.map = tex;
                    material.needsUpdate = true;
                    mesh.visible = !data.hidden;
                });
            }
        }, { once: true });
        if (video.readyState >= 2) {
            tryPlay();
        } else {
            video.addEventListener('loadeddata', () => {
                this._stickAvatarFirstFrame(entry, data.video);
                tryPlay();
            }, { once: true });
            try { video.load(); } catch (_) { /* ignore */ }
        }

        return entry;
    }

    /**
     * Soft matte for guide video: kill green hard, despill edges, fade black rim,
     * light alpha feather (no green halo).
     */
    _keyBlackPixels(ctx, w, h) {
        let frame;
        try {
            frame = ctx.getImageData(0, 0, w, h);
        } catch (err) {
            return;
        }
        const data = frame.data;
        let greenHits = 0;
        const probes = [0, (w - 1) * 4, ((h - 1) * w) * 4, (Math.floor(w / 2) * 4)];
        probes.forEach((i) => {
            if (i + 2 >= data.length) return;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            if (g > 100 && g > r + 35 && g > b + 35) greenHits += 1;
        });
        const useGreen = greenHits >= 1;
        const nPix = w * h;
        const alpha = new Float32Array(nPix);

        // Pass 1 — chromakey green aggressively, then soft keep on remainder
        for (let p = 0; p < nPix; p++) {
            const i = p * 4;
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];
            let a = 1;
            if (useGreen) {
                const dom = Math.min(g - r, g - b);
                // Strong plate green → fully gone (no soft green edge)
                if (g > 90 && dom > 40) {
                    a = 0;
                } else if (g > 60 && dom > 22) {
                    // Narrow soft band only
                    const t = Math.max(0, Math.min(1, (dom - 22) / 28));
                    a = 1 - t;
                }
                // Always despill remaining pixels (kills green fringe on white cloth)
                if (a > 0.02) {
                    const spill = Math.min(g - r, g - b);
                    if (spill > 4 && g > Math.max(r, b)) {
                        g = Math.max(r, b);
                        data[i + 1] = g;
                    }
                    // Extra: any leftover green cast toward plate
                    if (g > r + 6 && g > b + 6) {
                        data[i + 1] = Math.round((r + b) * 0.5);
                    }
                }
            } else {
                const mx = Math.max(r, g, b);
                if (mx < 28) a = Math.max(0, mx / 28);
            }
            alpha[p] = a;
            if (a <= 0) {
                data[i] = 0;
                data[i + 1] = 0;
                data[i + 2] = 0;
                data[i + 3] = 0;
            }
        }

        // Pass 2 — soft-remove black cloth rim (keep solid shoes)
        if (useGreen) {
            const rim = new Float32Array(nPix);
            for (let y = 1; y < h - 1; y++) {
                for (let x = 1; x < w - 1; x++) {
                    const p = y * w + x;
                    if (alpha[p] < 0.04) continue;
                    const i = p * 4;
                    const mx = Math.max(data[i], data[i + 1], data[i + 2]);
                    const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
                    if (mx > 55 || lum > 48) continue;
                    let clear = 0;
                    let solidDark = 0;
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            if (!dx && !dy) continue;
                            const np = (y + dy) * w + (x + dx);
                            if (alpha[np] < 0.12) clear += 1;
                            else if (Math.max(data[np * 4], data[np * 4 + 1], data[np * 4 + 2]) < 50) {
                                solidDark += 1;
                            }
                        }
                    }
                    if (solidDark >= 4) continue;
                    if (clear >= 2) rim[p] = Math.min(1, (clear - 1) / 5);
                }
            }
            for (let p = 0; p < nPix; p++) {
                if (rim[p] > 0) alpha[p] *= 1 - rim[p] * rim[p];
            }
        }

        // Pass 3 — light alpha feather (1px) so edge is soft without pulling green back
        const feathered = new Float32Array(nPix);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                let sum = 0;
                let count = 0;
                for (let dy = -1; dy <= 1; dy++) {
                    const yy = y + dy;
                    if (yy < 0 || yy >= h) continue;
                    for (let dx = -1; dx <= 1; dx++) {
                        const xx = x + dx;
                        if (xx < 0 || xx >= w) continue;
                        sum += alpha[yy * w + xx];
                        count += 1;
                    }
                }
                feathered[y * w + x] = sum / count;
            }
        }

        for (let p = 0; p < nPix; p++) {
            const i = p * 4;
            let a = feathered[p];
            // Final kill: if pixel is still green-dominant, force clear
            if (useGreen && a > 0) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                if (g > 85 && g > r + 30 && g > b + 30) a = 0;
                else if (g > Math.max(r, b) + 8) {
                    data[i + 1] = Math.max(r, b);
                }
            }
            if (a < 0.04) {
                data[i] = 0;
                data[i + 1] = 0;
                data[i + 2] = 0;
                data[i + 3] = 0;
            } else {
                data[i + 3] = Math.round(Math.min(1, a) * 255);
                if (a < 0.45) {
                    const k = a / 0.45;
                    data[i] = Math.round(data[i] * k);
                    data[i + 1] = Math.round(data[i + 1] * k);
                    data[i + 2] = Math.round(data[i + 2] * k);
                }
            }
        }
        ctx.putImageData(frame, 0, 0);
    }

    /**
     * Soft bottom curve cut (half-body).
     * cutPct = 0..70 of height removed from bottom.
     * softPct = how deep the bulge is (10..100) — only when radius > 0.
     * radiusPct = 0..100 — 0 = hard flat edge (ignores soft), 100 = round U.
     */
    _applyHalfBodyCurveCut(ctx, w, h, cutPct, softPct = 55, radiusPct = 0) {
        const cut = Math.max(0, Math.min(70, Number(cutPct) || 0)) / 100;
        if (cut <= 0.001) return;
        const radiusNum = Number(radiusPct);
        const radius = Number.isFinite(radiusNum)
            ? Math.max(0, Math.min(100, radiusNum)) / 100
            : 0;
        const keepH = h * (1 - cut);
        ctx.save();
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = '#000';
        // Radius 0 ⇒ always flat, even if cut is high / soft is high
        if (!(radius > 0)) {
            ctx.beginPath();
            ctx.rect(0, 0, w, keepH);
            ctx.fill();
            ctx.restore();
            return;
        }
        const soft = Math.max(0.1, Math.min(1, (Number(softPct) || 55) / 100));
        const curveDepth = h * cut * (0.55 + soft * 0.9) * radius;
        const inset = 0.08 + radius * 0.39;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, keepH);
        ctx.bezierCurveTo(
            w * (1 - inset), keepH + curveDepth * 0.45,
            w * inset, keepH + curveDepth * 0.45,
            0, keepH
        );
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    _updateVideoAvatarFrame(entry) {
        if (!entry || !entry.isVideo || !entry.videoEl || !entry.canvas || !entry.canvasCtx) return;
        const video = entry.videoEl;
        if (video.readyState < 2) return;
        const vw = video.videoWidth || 360;
        const vh = video.videoHeight || 640;
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(vw, vh));
        const w = Math.max(2, Math.round(vw * scale));
        const h = Math.max(2, Math.round(vh * scale));
        const canvas = entry.canvas;
        const ctx = entry.canvasCtx;
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(video, 0, 0, w, h);
        this._keyBlackPixels(ctx, w, h);
        if (entry.halfBody) {
            this._applyHalfBodyCurveCut(
                ctx, w, h, entry.curveCut, entry.curveSoft, entry.curveRadius
            );
        }
        if (entry.canvasTex) entry.canvasTex.needsUpdate = true;
    }

    /** Live-tune half-body curve on the stuck 04 reception guide. */
    setSceneAvatarCurveCut(id, curveCut, curveSoft, curveRadius) {
        const entry = (this._sceneAvatars || []).find((a) => a.id === id);
        if (!entry || !entry.isVideo) return false;
        if (typeof curveCut === 'number') entry.curveCut = curveCut;
        if (typeof curveSoft === 'number') entry.curveSoft = curveSoft;
        if (typeof curveRadius === 'number') entry.curveRadius = curveRadius;
        entry.halfBody = true;
        this._updateVideoAvatarFrame(entry);
        return true;
    }

    _addSceneAvatarModel(data, modelUrl) {
        if (!this.gltfLoader) {
            console.warn('GLTFLoader missing — falling back to image avatar');
            if (data.image) {
                const fallback = { ...data, model: null };
                return this.addSceneAvatar(fallback);
            }
            return null;
        }

        const pitch = typeof data.pitch === 'number' ? data.pitch : 0;
        const yaw = typeof data.yaw === 'number' ? data.yaw : 0;
        const radius = typeof data.radius === 'number' ? data.radius : 430;
        const height = typeof data.worldHeight === 'number' ? data.worldHeight : 162;
        const width = typeof data.worldWidth === 'number' ? data.worldWidth : height * 0.4;

        const root = new THREE.Group();
        root.name = `scene-avatar-${data.id || 'model'}`;
        root.frustumCulled = false;
        root.visible = false;
        root.renderOrder = 10;
        // Root faces the camera (and carries the perspective width fix);
        // the pivot holds the avatar's own worldRot turn.
        const pivot = new THREE.Group();
        pivot.rotation.order = 'YXZ';
        root.add(pivot);

        const wallMount = !!data.wallMount;
        const entry = {
            id: data.id,
            pitch,
            yaw,
            radius,
            height,
            width,
            isModel: true,
            // Ground = model feet sit on pitch/yaw mark (local y=0 after fit)
            anchor: data.anchor || 'ground',
            // Default: face camera (avatars). Props set faceCamera: false → worldRot = up-axis turn
            faceCamera: data.faceCamera !== false,
            // Counter object pitch so a standee looks upright when viewed front-on from center
            compensateViewTilt: !!data.compensateViewTilt,
            // Wall posters: lookAt center + parent to sphere so they stay glued while looking around
            wallMount,
            worldRot: typeof data.worldRot === 'number' ? data.worldRot : 0,
            worldRotX: typeof data.worldRotX === 'number' ? data.worldRotX : 0,
            worldRotZ: typeof data.worldRotZ === 'number' ? data.worldRotZ : 0,
            modelScale: typeof data.modelScale === 'number' ? data.modelScale : 1,
            offsetX: typeof data.offsetX === 'number' ? data.offsetX : 0,
            offsetY: typeof data.offsetY === 'number' ? data.offsetY : 0,
            mesh: root,
            pivot,
            modelRoot: null,
            mixer: null,
            baseModelHeight: 1
        };

        // Parent wall mounts to the pano sphere so sphereYaw + look keep them on the wall
        if (wallMount && this.sphere) this.sphere.add(root);
        else this.scene.add(root);
        this._placeSceneAvatar(entry);
        this._sceneAvatars.push(entry);

        this.gltfLoader.load(
            modelUrl,
            (gltf) => {
                // Drop if this avatar was cleared while loading
                if (!(this._sceneAvatars || []).includes(entry)) {
                    if (gltf.scene && gltf.scene.parent) gltf.scene.parent.remove(gltf.scene);
                    return;
                }
                const model = gltf.scene || gltf.scenes?.[0];
                if (!model) {
                    console.warn('GLB had no scene:', modelUrl);
                    return;
                }

                const forceLit = !!data.lit;
                const metallicFrame = !!data.metallicFrame;
                const goldenFrame = !!data.goldenFrame;
                const emissiveDisplay = !!data.emissiveDisplay;
                const hideGlass = data.hideGlass !== false;
                entry.lit = forceLit;
                entry.goldenFrame = goldenFrame;
                entry.frameMetalness = typeof data.frameMetalness === 'number' ? data.frameMetalness : 0.72;
                entry.frameRoughness = typeof data.frameRoughness === 'number' ? data.frameRoughness : 0.42;
                entry.frameEmissive = typeof data.frameEmissive === 'number' ? data.frameEmissive : 0.34;
                entry.frameLightWrap = typeof data.frameLightWrap === 'number' ? data.frameLightWrap : 1.7;
                // LED/displayImage defaults to 1 (natural unlit); emissive paper can lift above 1
                entry.posterBrightness = typeof data.posterBrightness === 'number'
                    ? data.posterBrightness
                    : (emissiveDisplay ? 1.25 : (data.displayImage || data.ledScreen ? 1 : 0.3));
                model.traverse((child) => {
                    if (!child.isMesh) return;
                    child.frustumCulled = false;
                    child.castShadow = false;
                    child.receiveShadow = false;
                    child.renderOrder = 10;
                    const meshHint = child.name || '';
                    // Photo-frame plexiglass reads as a soft tilted glow plate — hide it
                    if (hideGlass && /plexiglass|glass/i.test(meshHint)) {
                        child.visible = false;
                        return;
                    }
                    child.userData = child.userData || {};
                    child.userData.vmvPaper = /paper/i.test(meshHint);
                    child.userData.vmvGoldFrame = goldenFrame
                        && /frame/i.test(meshHint)
                        && !/wood|paper|plexiglass|glass/i.test(meshHint);
                    if (Array.isArray(child.material)) {
                        child.material = child.material.map((m) => this._prepareAvatarMaterial(m, meshHint, {
                            forceLit, metallicFrame, goldenFrame,
                            frameMetalness: entry.frameMetalness,
                            frameRoughness: entry.frameRoughness,
                            frameEmissive: entry.frameEmissive
                        }));
                    } else {
                        child.material = this._prepareAvatarMaterial(child.material, meshHint, {
                            forceLit, metallicFrame, goldenFrame,
                            frameMetalness: entry.frameMetalness,
                            frameRoughness: entry.frameRoughness,
                            frameEmissive: entry.frameEmissive
                        });
                    }
                    // Poster Paper — clear backlit print (not neon); readable on camera
                    if (!data.displayImage && child.userData.vmvPaper) {
                        child.material = this._paperToEmissive(child.material, entry.posterBrightness);
                    }
                });

                entry.modelRoot = model;
                pivot.add(model);
                this._fitAvatarModel(entry);
                this._placeSceneAvatar(entry);
                root.visible = !data.hidden;
                // Re-apply authored frame/poster look after materials are ready
                if (goldenFrame || entry.wallMount) {
                    this.setSceneAvatarFrameLook(entry.id, {
                        frameMetalness: entry.frameMetalness,
                        frameRoughness: entry.frameRoughness,
                        frameEmissive: entry.frameEmissive,
                        frameLightWrap: entry.frameLightWrap,
                        posterBrightness: entry.posterBrightness
                    });
                }
                if (data.displayImage) {
                    this._applyModelDisplayImage(model, data.displayImage, {
                        flipX: !!data.flipX,
                        flipY: !!data.flipY
                    });
                }

                if (gltf.animations && gltf.animations.length) {
                    entry.mixer = new THREE.AnimationMixer(model);
                    // Prefer a calm idle if named; otherwise first clip
                    const clip = gltf.animations.find((c) => /idle|stand|avaturn/i.test(c.name))
                        || gltf.animations[0];
                    const action = entry.mixer.clipAction(clip);
                    action.reset();
                    action.play();
                }
            },
            undefined,
            (err) => {
                console.warn('Scene avatar GLB failed:', modelUrl, err);
                // Fall back to PNG plate if provided
                if (data.image) {
                    const idx = (this._sceneAvatars || []).indexOf(entry);
                    if (idx >= 0) this._sceneAvatars.splice(idx, 1);
                    if (root.parent) root.parent.remove(root);
                    const fallback = { ...data };
                    delete fallback.model;
                    this.addSceneAvatar(fallback);
                }
            }
        );

        return entry;
    }

    /**
     * Photo-frame Paper — MeshBasic white = same look as the source JPG
     * (no cool tint / emissive bloom that shifts blues).
     */
    _paperToEmissive(mat, intensity = 1) {
        if (!mat) return mat;
        // Prefer authored albedo; fall back to emissiveMap from emissive screen GLBs
        const map = mat.map || mat.emissiveMap || null;
        if (map) {
            if (THREE.LinearEncoding !== undefined) map.encoding = THREE.LinearEncoding;
            if ('colorSpace' in map && THREE.NoColorSpace !== undefined) {
                map.colorSpace = THREE.NoColorSpace;
            } else if ('colorSpace' in map && THREE.LinearSRGBColorSpace !== undefined) {
                map.colorSpace = THREE.LinearSRGBColorSpace;
            }
            map.generateMipmaps = true;
            map.minFilter = THREE.LinearMipmapLinearFilter;
            map.magFilter = THREE.LinearFilter;
            if (this.renderer && this.renderer.capabilities) {
                map.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
            }
            map.needsUpdate = true;
        }
        // Brightness 1.0 = exact source; >1 soft lift without hue shift
        const b = Math.max(0.5, Math.min(1.6, Number(intensity) || 1));
        const paper = new THREE.MeshBasicMaterial({
            name: mat.name || 'paper-display',
            map,
            color: new THREE.Color(b, b, b),
            transparent: !!mat.transparent,
            opacity: typeof mat.opacity === 'number' ? mat.opacity : 1,
            side: THREE.DoubleSide,
            depthTest: true,
            depthWrite: true,
            toneMapped: false
        });
        try { mat.dispose(); } catch (e) { /* ignore */ }
        return paper;
    }

    /** Read TEXCOORD_0 bounds so a full image can fit a cropped screen UV island. */
    _meshUvBounds(mesh) {
        if (!mesh || !mesh.geometry) return null;
        const uvAttr = mesh.geometry.getAttribute('uv');
        if (!uvAttr || !uvAttr.count) return null;
        let uMin = Infinity;
        let uMax = -Infinity;
        let vMin = Infinity;
        let vMax = -Infinity;
        for (let i = 0; i < uvAttr.count; i += 1) {
            const u = uvAttr.getX(i);
            const v = uvAttr.getY(i);
            if (u < uMin) uMin = u;
            if (u > uMax) uMax = u;
            if (v < vMin) vMin = v;
            if (v > vMax) vMax = v;
        }
        if (!Number.isFinite(uMin) || uMax - uMin < 0.01 || vMax - vMin < 0.01) return null;
        return { uMin, uMax, vMin, vMax };
    }

    /**
     * Swap a GLB screen/display material map (e.g. standee Screen_2 → Who We Are portrait).
     * Fits the full image into the mesh UV island, then uses an unlit LED-style material
     * so the panel ignores scene lights. Optional brightness scales MeshBasic color.
     * Paper posters use aspect-preserving "contain" so HD art is not stretched.
     */
    _applyModelDisplayImage(model, imageUrl, opts = {}) {
        if (!model || !imageUrl || !this.textureLoader) return;
        const flipX = !!opts.flipX;
        const flipY = !!opts.flipY;
        const url = this._resolveMediaUrl(imageUrl);
        this.textureLoader.load(
            url,
            (texture) => {
                // Match GLTF UV orientation + same linear/NoColorSpace path as flat image props
                // (sRGB + NoToneMapping was darkening the standee poster)
                texture.flipY = false;
                texture.generateMipmaps = true;
                texture.minFilter = THREE.LinearMipmapLinearFilter;
                texture.magFilter = THREE.LinearFilter;
                // Negative repeat needs RepeatWrapping (e.g. kiosk panel flipX / flipY)
                texture.wrapS = flipX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
                texture.wrapT = flipY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
                if (this.renderer && this.renderer.capabilities) {
                    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
                }
                if (THREE.LinearEncoding !== undefined) {
                    texture.encoding = THREE.LinearEncoding;
                }
                if ('colorSpace' in texture && THREE.NoColorSpace !== undefined) {
                    texture.colorSpace = THREE.NoColorSpace;
                } else if ('colorSpace' in texture && THREE.LinearSRGBColorSpace !== undefined) {
                    texture.colorSpace = THREE.LinearSRGBColorSpace;
                }

                const imgW = (texture.image && (texture.image.naturalWidth || texture.image.width)) || 1;
                const imgH = (texture.image && (texture.image.naturalHeight || texture.image.height)) || 1;
                const imgAspect = imgW / Math.max(1, imgH);

                model.traverse((child) => {
                    if (!child.isMesh) return;
                    const mats = Array.isArray(child.material) ? child.material : [child.material];
                    const nextMats = mats.map((mat) => {
                        if (!mat) return mat;
                        const hint = `${mat.name || ''} ${child.name || ''}`;
                        // Standee Screen_* / photo-frame Paper mesh
                        if (!/screen|display|monitor|lcd|panel|paper/i.test(hint)) return mat;

                        const isPaper = /paper/i.test(hint);
                        const bounds = this._meshUvBounds(child);
                        const tex = texture.clone();
                        tex.needsUpdate = true;
                        if (flipX) tex.wrapS = THREE.RepeatWrapping;
                        if (flipY) tex.wrapT = THREE.RepeatWrapping;

                        if (bounds) {
                            const uSpan = bounds.uMax - bounds.uMin;
                            const vSpan = bounds.vMax - bounds.vMin;
                            if (isPaper) {
                                // Contain: keep HD portrait aspect (no stretch into UV island)
                                const uvAspect = uSpan / Math.max(1e-6, vSpan);
                                let ru = 1 / uSpan;
                                let rv = 1 / vSpan;
                                let uOff = -bounds.uMin * ru;
                                let vOff = -bounds.vMin * rv;
                                if (imgAspect > uvAspect) {
                                    // Image wider than UV — letterbox vertically
                                    const scaleV = uvAspect / imgAspect;
                                    rv *= scaleV;
                                    vOff = -bounds.vMin * (1 / vSpan) + (1 - scaleV) * 0.5 * (1 / vSpan);
                                } else {
                                    // Image taller — pillarbox horizontally
                                    const scaleU = imgAspect / uvAspect;
                                    ru *= scaleU;
                                    uOff = -bounds.uMin * (1 / uSpan) + (1 - scaleU) * 0.5 * (1 / uSpan);
                                }
                                if (flipX) {
                                    // Mirror U across the fitted island
                                    uOff = uOff + ru;
                                    ru = -ru;
                                }
                                if (flipY) {
                                    // Vertical flip across the fitted island
                                    vOff = vOff + rv;
                                    rv = -rv;
                                }
                                tex.repeat.set(ru, rv);
                                tex.offset.set(uOff, vOff);
                            } else {
                                // Standee / kiosk screens: fill UV island
                                let ru = 1 / uSpan;
                                let rv = 1 / vSpan;
                                let uOff = -bounds.uMin * ru;
                                let vOff = -bounds.vMin * rv;
                                if (flipX) {
                                    uOff = bounds.uMax * ru;
                                    ru = -ru;
                                }
                                if (flipY) {
                                    vOff = bounds.vMax * rv;
                                    rv = -rv;
                                }
                                tex.repeat.set(ru, rv);
                                tex.offset.set(uOff, vOff);
                            }
                        } else {
                            if (flipX) {
                                tex.repeat.x = -1;
                                tex.offset.x = 1;
                            }
                            if (flipY) {
                                tex.repeat.y = -1;
                                tex.offset.y = 1;
                            }
                        }

                        const hasAlpha = !!tex.format && tex.format !== THREE.RGBFormat;
                        const useAlpha = hasAlpha || /\.png(\?|$)/i.test(String(imageUrl));

                        // Pure unlit white MeshBasic — no emissive, no brightness tint, no lights
                        const led = new THREE.MeshBasicMaterial({
                            name: isPaper ? 'vmv-paper-display' : (mat.name || 'led-screen'),
                            map: tex,
                            color: 0xffffff,
                            transparent: useAlpha,
                            alphaTest: useAlpha ? 0.08 : 0,
                            depthWrite: !useAlpha,
                            depthTest: true,
                            side: THREE.DoubleSide,
                            toneMapped: false
                        });
                        if (isPaper) child.userData.vmvPaper = true;
                        else child.userData.ledScreen = true;
                        try { mat.dispose(); } catch (e) { /* ignore */ }
                        return led;
                    });
                    child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
                });
            },
            undefined,
            (err) => console.warn('Model display image failed:', url, err)
        );
    }

    /**
     * Body + cloth + shoes: lit Standard (keeps base/normal/metal/rough maps).
     * Head / eyes / teeth stay unlit MeshBasic.
     * Props with hotspot.lit keep PBR so scene lights shade them.
     */
    _prepareAvatarMaterial(mat, meshHint = '', opts = {}) {
        if (!mat) return mat;
        const needsSkin = !!mat.skinning;
        const needsMorph = !!mat.morphTargets;
        const map = mat.map || null;
        const color = mat.color ? mat.color.clone() : new THREE.Color(0xffffff);
        const opacity = typeof mat.opacity === 'number' ? mat.opacity : 1;
        const alphaTest = typeof mat.alphaTest === 'number' ? mat.alphaTest : 0;
        const nameHint = `${mat.name || ''} ${meshHint}`;
        const isCloth = /look|cloth|outfit|garment|shoe|avaturn_look|avaturn_shoes/i.test(nameHint);
        const isBody = /(^|[^a-z])body([^a-z]|$)|Body_Mesh/i.test(nameHint);
        const forceLit = !!opts.forceLit;
        const isDisplayPanel = /screen|display|monitor|lcd|panel|paper/i.test(nameHint);
        // Posters / LED panels stay unlit even when the chassis uses forceLit
        const useLit = !isDisplayPanel && (forceLit || isCloth || isBody);
        const isTransparent = !!mat.transparent || opacity < 0.98
            || /eyelash|eyeao|hair|alpha/i.test(nameHint);
        const isHair = /hair/i.test(nameHint);

        // Screen / poster: strip GLB emissive+clearcoat, MeshBasic + linear colors (no darkening)
        if (isDisplayPanel) {
            const panelMap = mat.map || mat.emissiveMap || map;
            if (panelMap) {
                if (THREE.LinearEncoding !== undefined) panelMap.encoding = THREE.LinearEncoding;
                if ('colorSpace' in panelMap && THREE.NoColorSpace !== undefined) {
                    panelMap.colorSpace = THREE.NoColorSpace;
                } else if ('colorSpace' in panelMap && THREE.LinearSRGBColorSpace !== undefined) {
                    panelMap.colorSpace = THREE.LinearSRGBColorSpace;
                }
                panelMap.needsUpdate = true;
            }
            const basicPanel = new THREE.MeshBasicMaterial({
                name: mat.name || 'led-screen',
                map: panelMap,
                color: 0xffffff,
                transparent: isTransparent,
                opacity,
                alphaTest,
                side: THREE.DoubleSide,
                depthTest: true,
                depthWrite: !isTransparent,
                toneMapped: false,
                skinning: needsSkin,
                morphTargets: needsMorph
            });
            try { mat.dispose(); } catch (e) { /* ignore */ }
            return basicPanel;
        }

        if (map) {
            if (THREE.sRGBEncoding !== undefined) map.encoding = THREE.sRGBEncoding;
            if (!isHair && !useLit) {
                map.generateMipmaps = false;
                map.minFilter = THREE.LinearFilter;
            }
            map.needsUpdate = true;
        }

        // Body / cloth / shoes / lit props — keep lit PBR so all authored maps are used
        if (useLit) {
            const metallicFrame = !!opts.metallicFrame;
            const goldenFrame = !!opts.goldenFrame;
            // Only the Frame rim gets gold; Wood stays dark backing (avoids neon yellow slab)
            const isGoldRim = goldenFrame && /frame/i.test(nameHint) && !/wood|paper|plexiglass|glass/i.test(nameHint);
            const isPropShell = forceLit && !isBody && !isCloth
                && !/screen|display|monitor|lcd|panel|paper|plexiglass|glass/i.test(nameHint);
            // Standee chassis: brushed gold rim / black metal / acrylic charcoal
            if (isPropShell && mat.color) {
                if (isGoldRim) {
                    mat.color.setRGB(0.72, 0.55, 0.22); // antique gold
                } else if (goldenFrame && /wood/i.test(nameHint)) {
                    mat.color.setRGB(0.12, 0.10, 0.08); // dark wood backing
                } else if (metallicFrame) {
                    mat.color.setRGB(0.039, 0.039, 0.039); // ~#0a0a0a
                } else {
                    const lum = mat.color.r * 0.2126 + mat.color.g * 0.7152 + mat.color.b * 0.0722;
                    if (lum < 0.1) mat.color.setRGB(0.22, 0.23, 0.25);
                }
            }
            if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
                // Skin / fabric should not read as metal; frame = gold / black metal / soft acrylic
                if (isPropShell) {
                    if (isGoldRim || metallicFrame) {
                        // Drop acrylic PBR maps so forced metal values stick
                        mat.map = null;
                        mat.metalnessMap = null;
                        mat.roughnessMap = null;
                        // Lower metal / higher rough = softer even gold (less one-sided specular)
                        const fm = typeof opts.frameMetalness === 'number' ? opts.frameMetalness : 0.72;
                        const fr = typeof opts.frameRoughness === 'number' ? opts.frameRoughness : 0.42;
                        const fe = typeof opts.frameEmissive === 'number' ? opts.frameEmissive : 0.28;
                        mat.metalness = isGoldRim ? fm : 0.92;
                        mat.roughness = isGoldRim ? fr : 0.34;
                        if (isGoldRim) {
                            // Even soft gold fill — no bright edge / dark edge
                            mat.emissive = new THREE.Color(0.28, 0.20, 0.06);
                            mat.emissiveIntensity = fe;
                        }
                    } else if (goldenFrame && /wood/i.test(nameHint)) {
                        mat.map = null;
                        mat.metalness = 0.15;
                        mat.roughness = 0.72;
                        mat.emissiveIntensity = 0;
                    } else {
                        mat.metalness = 0.08;
                        mat.roughness = 0.38;
                    }
                } else if (isBody) {
                    mat.metalness = 0;
                    mat.roughness = Math.max(typeof mat.roughness === 'number' ? mat.roughness : 0.85, 0.7);
                } else {
                    mat.metalness = Math.min(typeof mat.metalness === 'number' ? mat.metalness : 0, 0.15);
                    mat.roughness = Math.max(typeof mat.roughness === 'number' ? mat.roughness : 0.75, 0.55);
                }
                mat.envMapIntensity = isGoldRim ? 0.35 : 0;
                mat.depthTest = true;
                mat.depthWrite = !isTransparent;
                mat.side = isTransparent || forceLit ? THREE.DoubleSide : (isBody ? THREE.DoubleSide : THREE.FrontSide);
                mat.transparent = isTransparent;
                if (isTransparent && alphaTest < 0.01) mat.alphaTest = 0.12;
                mat.needsUpdate = true;
                return mat;
            }
            const propColor = isPropShell
                ? (isGoldRim
                    ? new THREE.Color(0.72, 0.55, 0.22)
                    : (goldenFrame && /wood/i.test(nameHint)
                        ? new THREE.Color(0.12, 0.10, 0.08)
                        : (metallicFrame
                            ? new THREE.Color(0.039, 0.039, 0.039)
                            : new THREE.Color(0.22, 0.23, 0.25))))
                : color;
            const usePropMaps = !(isPropShell && (metallicFrame || isGoldRim || (goldenFrame && /wood/i.test(nameHint))));
            const fm2 = typeof opts.frameMetalness === 'number' ? opts.frameMetalness : 0.72;
            const fr2 = typeof opts.frameRoughness === 'number' ? opts.frameRoughness : 0.42;
            const fe2 = typeof opts.frameEmissive === 'number' ? opts.frameEmissive : 0.28;
            const lit = new THREE.MeshStandardMaterial({
                map: usePropMaps ? map : null,
                color: propColor,
                emissive: isGoldRim ? new THREE.Color(0.28, 0.20, 0.06) : new THREE.Color(0, 0, 0),
                emissiveIntensity: isGoldRim ? fe2 : 0,
                metalness: isPropShell
                    ? (isGoldRim ? fm2 : (metallicFrame ? 0.92 : (goldenFrame && /wood/i.test(nameHint) ? 0.15 : 0.08)))
                    : (forceLit && !isBody ? 0.2 : 0),
                roughness: isBody
                    ? 0.85
                    : (isPropShell
                        ? (isGoldRim ? fr2 : (metallicFrame ? 0.34 : (goldenFrame && /wood/i.test(nameHint) ? 0.72 : 0.38)))
                        : (forceLit ? 0.55 : 0.78)),
                transparent: isTransparent,
                opacity,
                alphaTest: isTransparent ? Math.max(alphaTest, 0.12) : alphaTest,
                side: isTransparent || isBody || forceLit ? THREE.DoubleSide : THREE.FrontSide,
                depthTest: true,
                depthWrite: !isTransparent,
                skinning: needsSkin,
                morphTargets: needsMorph
            });
            if (usePropMaps && mat.normalMap) lit.normalMap = mat.normalMap;
            if (usePropMaps && mat.roughnessMap) lit.roughnessMap = mat.roughnessMap;
            if (usePropMaps && mat.metalnessMap) lit.metalnessMap = mat.metalnessMap;
            if (mat.aoMap) {
                lit.aoMap = mat.aoMap;
                lit.aoMapIntensity = typeof mat.aoMapIntensity === 'number' ? mat.aoMapIntensity : 1;
            }
            lit.name = mat.name || (forceLit ? 'prop-lit' : (isBody ? 'avatar-body-lit' : 'avatar-cloth-lit'));
            try { mat.dispose(); } catch (e) { /* ignore */ }
            return lit;
        }

        if (mat.isMeshBasicMaterial) {
            mat.depthTest = true;
            mat.depthWrite = !isTransparent;
            mat.side = isTransparent ? THREE.DoubleSide : THREE.FrontSide;
            mat.transparent = isTransparent;
            if (isTransparent && alphaTest < 0.01) mat.alphaTest = 0.12;
            mat.needsUpdate = true;
            return mat;
        }

        const basic = new THREE.MeshBasicMaterial({
            map,
            color,
            transparent: isTransparent,
            opacity,
            alphaTest: isTransparent ? Math.max(alphaTest, 0.12) : alphaTest,
            side: isTransparent ? THREE.DoubleSide : THREE.FrontSide,
            depthTest: true,
            depthWrite: !isTransparent,
            skinning: needsSkin,
            morphTargets: needsMorph
        });
        basic.name = mat.name || 'avatar-unlit';
        try { mat.dispose(); } catch (e) { /* ignore */ }
        return basic;
    }

    /** Aim cloth/prop key/fill at the mesh so PBR shading stays on-character. */
    _aimAvatarLights(entry) {
        if (!entry || !entry.mesh || !this.avatarKeyLight) return;
        // Always use WORLD position — wall mounts are parented to the sphere (local ≠ world)
        entry.mesh.updateMatrixWorld(true);
        const root = new THREE.Vector3();
        entry.mesh.getWorldPosition(root);
        const chest = root.clone();
        chest.y += (entry.height || 160) * 0.35;

        this.avatarKeyLight.target.position.copy(chest);
        this.avatarKeyLight.target.updateMatrixWorld();
        if (this.avatarFillLight) {
            this.avatarFillLight.target.position.copy(chest);
            this.avatarFillLight.target.updateMatrixWorld();
        }
        if (this.avatarRimLight) {
            this.avatarRimLight.target.position.copy(chest);
            this.avatarRimLight.target.updateMatrixWorld();
        }

        if (entry.wallMount) {
            // Even wrap light — soft equal wash from front / left / right (no one-sided gold)
            const toFrame = root.clone().normalize();
            const worldUp = new THREE.Vector3(0, 1, 0);
            let right = new THREE.Vector3().crossVectors(worldUp, toFrame);
            if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
            else right.normalize();
            const up = new THREE.Vector3().crossVectors(toFrame, right).normalize();
            // Front-center key (low intensity), balanced left/right fills
            this.avatarKeyLight.position.copy(root)
                .addScaledVector(toFrame, -80)
                .addScaledVector(up, 20);
            if (this.avatarFillLight) {
                this.avatarFillLight.position.copy(root)
                    .addScaledVector(toFrame, -55)
                    .addScaledVector(right, -55)
                    .addScaledVector(up, 15);
            }
            if (this.avatarRimLight) {
                this.avatarRimLight.position.copy(root)
                    .addScaledVector(toFrame, -55)
                    .addScaledVector(right, 55)
                    .addScaledVector(up, 15);
            }
            const wrap = typeof entry.frameLightWrap === 'number' ? entry.frameLightWrap : 1.55;
            if (this.avatarAmbient) {
                this.avatarAmbient.intensity = wrap;
                this.avatarAmbient.color.setHex(0xfff6e8);
            }
            if (this.avatarHemi) {
                this.avatarHemi.intensity = wrap * 0.87;
                this.avatarHemi.color.setHex(0xfff2e0);
                this.avatarHemi.groundColor.setHex(0x3a3228);
            }
            // Matched low directionals so left/right gold rim stay even
            const dirI = Math.max(0.35, wrap * 0.55);
            this.avatarKeyLight.intensity = dirI;
            this.avatarKeyLight.color.setHex(0xfff4e4);
            if (this.avatarFillLight) {
                this.avatarFillLight.intensity = dirI;
                this.avatarFillLight.color.setHex(0xfff4e4);
            }
            if (this.avatarRimLight) {
                this.avatarRimLight.intensity = dirI;
                this.avatarRimLight.color.setHex(0xfff4e4);
            }
            return;
        }

        // Standing avatars / standees
        this.avatarKeyLight.position.set(root.x + 55, root.y + 140, root.z + 85);
        if (this.avatarFillLight) this.avatarFillLight.position.set(root.x - 70, root.y + 60, root.z - 50);
        if (this.avatarRimLight) this.avatarRimLight.position.set(root.x - 90, root.y + 100, root.z - 75);
        this.avatarKeyLight.color.setHex(0xfff5e8);
        if (this.avatarFillLight) this.avatarFillLight.color.setHex(0xe8f0ff);
        if (this.avatarRimLight) this.avatarRimLight.color.setHex(0xe8f2ff);
        if (entry.lit) {
            if (this.avatarAmbient) this.avatarAmbient.intensity = 0.95;
            if (this.avatarHemi) this.avatarHemi.intensity = 1.05;
            this.avatarKeyLight.intensity = 1.55;
            if (this.avatarFillLight) this.avatarFillLight.intensity = 0.75;
            if (this.avatarRimLight) this.avatarRimLight.intensity = 0.85;
        } else {
            if (this.avatarAmbient) this.avatarAmbient.intensity = 0.45;
            if (this.avatarHemi) this.avatarHemi.intensity = 0.55;
            this.avatarKeyLight.intensity = 0.95;
            if (this.avatarFillLight) this.avatarFillLight.intensity = 0.28;
            if (this.avatarRimLight) this.avatarRimLight.intensity = 0.15;
        }
    }

    _fitAvatarModel(entry) {
        if (!entry || !entry.modelRoot || !entry.mesh) return;
        const model = entry.modelRoot;
        const root = entry.mesh;

        // Measure in root-local space. Root may already sit on the pin — never
        // subtract raw world XZ into model.position (that drifts the avatar off-pin).
        const prevPos = root.position.clone();
        const prevRot = root.rotation.clone();
        const prevScale = root.scale.clone();
        const pivot = entry.pivot;
        const prevPivotRot = pivot ? pivot.rotation.clone() : null;
        root.position.set(0, 0, 0);
        root.rotation.set(0, 0, 0);
        root.scale.set(1, 1, 1);
        if (pivot) pivot.rotation.set(0, 0, 0);
        model.position.set(0, 0, 0);
        model.rotation.set(0, 0, 0);
        model.scale.set(1, 1, 1);
        root.updateMatrixWorld(true);

        // Skinned Avaturn meshes: geometry AABB is bind-pose junk (~cube).
        // Prefer Hips height → standing height (~1.75–1.85 m).
        let srcH = 1.8;
        const hips = model.getObjectByName('Hips');
        if (hips) {
            const hp = new THREE.Vector3();
            hips.getWorldPosition(hp);
            if (hp.y > 0.3) srcH = Math.max(1.55, Math.min(2.05, hp.y / 0.55));
        } else {
            model.traverse((child) => {
                if (child.isSkinnedMesh && child.skeleton) child.skeleton.update();
            });
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            box.getSize(size);
            if (size.y > 0.8 && size.y < 2.6) srcH = size.y;
        }
        entry.baseModelHeight = srcH;

        const targetH = entry.height || 162;
        const scaleMul = typeof entry.modelScale === 'number' ? entry.modelScale : 1;
        const s = (targetH / srcH) * scaleMul;
        model.scale.setScalar(s);
        model.updateMatrixWorld(true);

        // Center on XZ using Hips; keep feet at local y=0 (Avaturn armature is already grounded)
        if (hips) {
            const hp = new THREE.Vector3();
            hips.getWorldPosition(hp);
            model.position.x -= hp.x;
            model.position.z -= hp.z;
        }
        model.updateMatrixWorld(true);

        root.position.copy(prevPos);
        root.rotation.copy(prevRot);
        root.scale.copy(prevScale);
        if (pivot) pivot.rotation.copy(prevPivotRot);
        root.updateMatrixWorld(true);
    }

    _placeSceneAvatar(entry) {
        if (!entry || !entry.mesh) return;
        const pos = this.coordsToVector3(entry.pitch, entry.yaw);
        const scale = (entry.radius || 430) / 500;
        pos.multiplyScalar(scale);

        // Feet/plate: lift so mark is under feet. Ground (GLB): position is feet.
        if (entry.anchor === 'feet') {
            pos.y += (entry.height || 150) * 0.48;
        } else if (entry.anchor !== 'center' && entry.anchor !== 'ground') {
            pos.y += (entry.height || 150) * 0.48;
        }

        // Offset X = along wall horizontally (sphere tangent); Offset Y = world up
        const ox = typeof entry.offsetX === 'number' ? entry.offsetX : 0;
        const oy = typeof entry.offsetY === 'number' ? entry.offsetY : 0;
        if (ox) {
            const radial = pos.clone().normalize();
            const worldUp = new THREE.Vector3(0, 1, 0);
            const right = new THREE.Vector3().crossVectors(worldUp, radial);
            if (right.lengthSq() > 1e-6) {
                right.normalize();
                pos.addScaledVector(right, ox);
            }
        }
        if (oy) pos.y += oy;

        // Sphere-parented wall mounts: store position in sphere-local space
        if (entry.wallMount && entry.mesh.parent === this.sphere && this.sphere) {
            const invYaw = -THREE.MathUtils.degToRad(this.sphereRotationY || 0);
            const cos = Math.cos(invYaw);
            const sin = Math.sin(invYaw);
            const x = pos.x;
            const z = pos.z;
            pos.x = x * cos - z * sin;
            pos.z = x * sin + z * cos;
        }
        entry.mesh.position.copy(pos);

        const rotX = typeof entry.worldRotX === 'number' ? entry.worldRotX : 0;
        const rotY = typeof entry.worldRot === 'number' ? entry.worldRot : 0;
        const rotZ = typeof entry.worldRotZ === 'number' ? entry.worldRotZ : 0;

        if (entry.isModel && entry.wallMount) {
            // Glue to wall like screen overlays — always face sphere center from every look angle
            entry.mesh.lookAt(0, 0, 0);
            entry.mesh.rotateY(Math.PI);
            if (entry.pivot) {
                entry.pivot.rotation.order = 'YXZ';
                entry.pivot.rotation.set(
                    THREE.MathUtils.degToRad(rotX),
                    THREE.MathUtils.degToRad(rotY),
                    THREE.MathUtils.degToRad(rotZ)
                );
            } else {
                if (rotX) entry.mesh.rotateX(THREE.MathUtils.degToRad(rotX));
                if (rotY) entry.mesh.rotateY(THREE.MathUtils.degToRad(rotY));
                if (rotZ) entry.mesh.rotateZ(THREE.MathUtils.degToRad(rotZ));
            }
            this._aimAvatarLights(entry);
        } else if (entry.isModel) {
            // Avatars: yaw toward camera. Fixed props (faceCamera: false): worldRot = up-axis turn only.
            // compensateViewTilt: nudge Rot X by -pitch so front-on view isn't keystone-tilted.
            const faceCamera = entry.faceCamera !== false;
            const faceYaw = faceCamera ? (Math.atan2(pos.x, pos.z) + Math.PI) : 0;
            const viewTilt = entry.compensateViewTilt ? -(entry.pitch || 0) : 0;
            entry.mesh.rotation.order = 'YXZ';
            const own = [
                THREE.MathUtils.degToRad(rotX + viewTilt),
                THREE.MathUtils.degToRad(rotY),
                THREE.MathUtils.degToRad(rotZ)
            ];
            if (entry.pivot) {
                entry.mesh.rotation.set(0, faceYaw, 0);
                entry.pivot.rotation.set(own[0], own[1], own[2]);
            } else {
                entry.mesh.rotation.set(own[0], faceYaw + own[1], own[2]);
            }
            this._aimAvatarLights(entry);
        } else {
            // Flat PNG / video avatars: initialize YXZ rotation (180° flipped to match lookAt+rotateY(PI))
            const baseFaceY = Math.atan2(-pos.x, -pos.z) + Math.PI + THREE.MathUtils.degToRad(rotY);
            entry.mesh.rotation.order = 'YXZ';
            entry._smoothFaceY = baseFaceY;
            entry.mesh.rotation.set(
                THREE.MathUtils.degToRad(rotX),
                baseFaceY,
                THREE.MathUtils.degToRad(rotZ)
            );
        }
        entry.mesh.updateMatrixWorld(true);
    }

    setSceneAvatarCoords(id, pitch, yaw) {
        const entry = (this._sceneAvatars || []).find((a) => a.id === id);
        if (!entry) return false;
        entry.pitch = pitch;
        entry.yaw = yaw;
        this._placeSceneAvatar(entry);
        return true;
    }

    setSceneAvatarSize(id, {
        worldHeight, worldWidth, radius, worldRot, worldRotX, worldRotZ, modelScale, offsetX, offsetY
    } = {}) {
        const entry = (this._sceneAvatars || []).find((a) => a.id === id);
        if (!entry || !entry.mesh) return false;

        if (typeof radius === 'number') entry.radius = radius;
        if (typeof worldHeight === 'number') entry.height = worldHeight;
        // Never auto-derive width from height — keep the set worldWidth as-is
        // (auto height×0.35 made plates look warped while looking around the 360).
        if (typeof worldWidth === 'number') {
            entry.width = worldWidth;
        }
        if (typeof worldRot === 'number') entry.worldRot = worldRot;
        if (typeof worldRotX === 'number') entry.worldRotX = worldRotX;
        if (typeof worldRotZ === 'number') entry.worldRotZ = worldRotZ;
        if (typeof modelScale === 'number') entry.modelScale = modelScale;
        if (typeof offsetX === 'number') entry.offsetX = offsetX;
        if (typeof offsetY === 'number') entry.offsetY = offsetY;

        if (entry.isModel) {
            // GLB uses uniform height/modelScale only — do not stretch by worldWidth
            if (entry.modelRoot) this._fitAvatarModel(entry);
            this._placeSceneAvatar(entry);
            return true;
        }

        const nextW = typeof entry.width === 'number' ? entry.width : (entry.height || 150) * 0.35;
        const nextH = entry.height || 150;
        const oldGeo = entry.mesh.geometry;
        entry.mesh.geometry = new THREE.PlaneGeometry(nextW, nextH);
        if (oldGeo) oldGeo.dispose();

        this._placeSceneAvatar(entry);
        return true;
    }

    setSceneAvatarTransform(id, opts = {}) {
        const entry = (this._sceneAvatars || []).find((a) => a.id === id);
        if (!entry || !entry.mesh) return false;
        if (typeof opts.pitch === 'number') entry.pitch = opts.pitch;
        if (typeof opts.yaw === 'number') entry.yaw = opts.yaw;
        return this.setSceneAvatarSize(id, opts);
    }

    setSceneAvatarRotation(id, worldRot) {
        const entry = (this._sceneAvatars || []).find((a) => a.id === id);
        if (!entry || !entry.mesh) return false;
        entry.worldRot = typeof worldRot === 'number' ? worldRot : 0;
        this._placeSceneAvatar(entry);
        return true;
    }

    getSceneAvatarSettings(id) {
        const entry = (this._sceneAvatars || []).find((a) => a.id === id);
        if (!entry) return null;
        return {
            id: entry.id,
            pitch: entry.pitch,
            yaw: entry.yaw,
            radius: entry.radius,
            worldHeight: entry.height,
            worldWidth: entry.width || entry.height * 0.35,
            worldRot: typeof entry.worldRot === 'number' ? entry.worldRot : 0,
            worldRotX: typeof entry.worldRotX === 'number' ? entry.worldRotX : 0,
            worldRotZ: typeof entry.worldRotZ === 'number' ? entry.worldRotZ : 0,
            modelScale: typeof entry.modelScale === 'number' ? entry.modelScale : 1,
            offsetX: typeof entry.offsetX === 'number' ? entry.offsetX : 0,
            offsetY: typeof entry.offsetY === 'number' ? entry.offsetY : 0,
            frameMetalness: typeof entry.frameMetalness === 'number' ? entry.frameMetalness : 0.72,
            frameRoughness: typeof entry.frameRoughness === 'number' ? entry.frameRoughness : 0.42,
            frameEmissive: typeof entry.frameEmissive === 'number' ? entry.frameEmissive : 0.34,
            frameLightWrap: typeof entry.frameLightWrap === 'number' ? entry.frameLightWrap : 1.7,
            posterBrightness: typeof entry.posterBrightness === 'number' ? entry.posterBrightness : 1.25,
            curveCut: typeof entry.curveCut === 'number' ? entry.curveCut : undefined,
            curveSoft: typeof entry.curveSoft === 'number' ? entry.curveSoft : undefined,
            curveRadius: typeof entry.curveRadius === 'number' ? entry.curveRadius : undefined,
            isModel: !!entry.isModel,
            wallMount: !!entry.wallMount,
            goldenFrame: !!entry.goldenFrame
        };
    }

    /** Prefer the live VMV photo-frame avatar for DEV look sliders. */
    findFrameLookAvatarId(preferredId) {
        const list = this._sceneAvatars || [];
        if (preferredId) {
            const hit = list.find((a) => a.id === preferredId && a.modelRoot);
            if (hit && (hit.wallMount || hit.goldenFrame || hit.id === 'vmv_board_frame')) return hit.id;
        }
        const vmv = list.find((a) => a.id === 'vmv_board_frame' && a.modelRoot);
        if (vmv) return vmv.id;
        const tagged = list.find((a) => a.modelRoot && (a.wallMount || a.goldenFrame));
        return tagged ? tagged.id : null;
    }

    /**
     * Live-tune gold frame + poster backlight (DEV Frame / Poster Look panel).
     */
    setSceneAvatarFrameLook(id, {
        frameMetalness, frameRoughness, frameEmissive, frameLightWrap, posterBrightness
    } = {}) {
        const resolvedId = this.findFrameLookAvatarId(id) || id;
        const entry = (this._sceneAvatars || []).find((a) => a.id === resolvedId);
        if (!entry || !entry.modelRoot) return false;
        if (typeof frameMetalness === 'number') entry.frameMetalness = frameMetalness;
        if (typeof frameRoughness === 'number') entry.frameRoughness = frameRoughness;
        if (typeof frameEmissive === 'number') entry.frameEmissive = frameEmissive;
        if (typeof frameLightWrap === 'number') entry.frameLightWrap = frameLightWrap;
        if (typeof posterBrightness === 'number') entry.posterBrightness = posterBrightness;

        const metal = typeof entry.frameMetalness === 'number' ? entry.frameMetalness : 0.72;
        const rough = typeof entry.frameRoughness === 'number' ? entry.frameRoughness : 0.42;
        const glow = typeof entry.frameEmissive === 'number' ? entry.frameEmissive : 0.34;
        const bright = typeof entry.posterBrightness === 'number' ? entry.posterBrightness : 1.25;
        const b = Math.max(0.5, Math.min(1.6, bright));

        const eachMat = (child, fn) => {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((mat) => { if (mat) fn(mat); });
        };

        entry.modelRoot.traverse((child) => {
            if (!child.isMesh || !child.material) return;
            const hint = `${child.name || ''}`;
            const matName = Array.isArray(child.material)
                ? (child.material[0] && child.material[0].name) || ''
                : (child.material && child.material.name) || '';
            const isPaper = !!(child.userData && child.userData.vmvPaper)
                || /paper|vmv-paper-display/i.test(`${hint} ${matName}`);
            const isLed = !!(child.userData && child.userData.ledScreen)
                || /screen|display|monitor|lcd|panel|led-screen/i.test(`${hint} ${matName}`);
            const isGold = !!(child.userData && child.userData.vmvGoldFrame)
                || (/frame/i.test(hint) && !/wood|paper|plexiglass|glass/i.test(hint));
            if (/plexiglass|glass/i.test(hint)) return;

            if (isPaper || isLed) {
                // Keep posters / LED panels on MeshBasic (unlit); only tint brightness
                eachMat(child, (mat) => {
                    if (mat.isMeshBasicMaterial) {
                        mat.color.setRGB(b, b, b);
                        mat.toneMapped = false;
                        mat.needsUpdate = true;
                    } else if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
                        // Convert any leftover lit poster to unlit
                        const map = mat.map || null;
                        const basic = new THREE.MeshBasicMaterial({
                            name: mat.name || (isLed ? 'led-screen' : 'paper-display'),
                            map,
                            color: new THREE.Color(b, b, b),
                            transparent: !!mat.transparent,
                            opacity: typeof mat.opacity === 'number' ? mat.opacity : 1,
                            side: THREE.FrontSide,
                            depthTest: true,
                            depthWrite: true,
                            toneMapped: false
                        });
                        try { mat.dispose(); } catch (e) { /* ignore */ }
                        if (Array.isArray(child.material)) {
                            const idx = child.material.indexOf(mat);
                            if (idx >= 0) child.material[idx] = basic;
                        } else {
                            child.material = basic;
                        }
                    }
                });
                return;
            }
            if (isGold) {
                eachMat(child, (mat) => {
                    if (!(mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial)) return;
                    mat.metalness = metal;
                    mat.roughness = rough;
                    if (!mat.emissive) mat.emissive = new THREE.Color(0.28, 0.20, 0.06);
                    else mat.emissive.setRGB(0.28, 0.20, 0.06);
                    mat.emissiveIntensity = glow;
                    mat.color.setRGB(0.72, 0.55, 0.22);
                    mat.needsUpdate = true;
                });
            }
        });

        if (entry.wallMount) this._aimAvatarLights(entry);
        return true;
    }

    setSceneAvatarHidden(id, hidden) {
        const entry = (this._sceneAvatars || []).find((a) => a.id === id);
        if (!entry || !entry.mesh) return false;
        entry.mesh.visible = !hidden;
        return true;
    }

    /**
     * Glue a flat image onto a TV / screen in the 360 by pinning four pitch/yaw corners.
     * Corners: tl, tr, br, bl — each { pitch, yaw }.
     */
    clearScreenOverlays() {
        if (!this._screenOverlays || !this._screenOverlays.length) {
            this._screenOverlays = [];
            return;
        }
        this._screenOverlays.forEach((entry) => {
            if (entry.mesh && entry.mesh.parent) entry.mesh.parent.remove(entry.mesh);
            if (entry.mesh) {
                if (entry.mesh.geometry) entry.mesh.geometry.dispose();
                if (entry.mesh.material) {
                    const map = entry.mesh.material.map;
                    entry.mesh.material.map = null;
                    // Cached maps stay alive for the next mount — disposing them
                    // forced a white untextured plate until the PNG decoded again.
                    if (map && !this._isCachedScreenOverlayTexture(map)) map.dispose();
                    entry.mesh.material.dispose();
                }
            }
        });
        this._screenOverlays = [];
    }

    _isCachedScreenOverlayTexture(texture) {
        if (!texture || !this._screenOverlayTexCache) return false;
        for (const cached of this._screenOverlayTexCache.values()) {
            if (cached === texture) return true;
        }
        return false;
    }

    _prepareScreenOverlayTexture(texture) {
        if (!texture) return texture;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        if (this.renderer && this.renderer.capabilities) {
            texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        }
        if (THREE.LinearEncoding !== undefined) {
            texture.encoding = THREE.LinearEncoding;
        }
        if ('colorSpace' in texture && THREE.NoColorSpace !== undefined) {
            texture.colorSpace = THREE.NoColorSpace;
        } else if ('colorSpace' in texture && THREE.LinearSRGBColorSpace !== undefined) {
            texture.colorSpace = THREE.LinearSRGBColorSpace;
        }
        texture.needsUpdate = true;
        return texture;
    }

    preloadScreenOverlayTexture(url) {
        if (!url) return Promise.resolve(null);
        const resolved = this._resolveMediaUrl(url);
        if (this._screenOverlayTexCache.has(resolved)) {
            return Promise.resolve(this._screenOverlayTexCache.get(resolved));
        }
        if (this._screenOverlayTexPending.has(resolved)) {
            return this._screenOverlayTexPending.get(resolved);
        }
        const pending = new Promise((resolve, reject) => {
            this.textureLoader.load(
                resolved,
                (texture) => {
                    this._prepareScreenOverlayTexture(texture);
                    this._screenOverlayTexCache.set(resolved, texture);
                    this._screenOverlayTexPending.delete(resolved);
                    resolve(texture);
                },
                undefined,
                (err) => {
                    this._screenOverlayTexPending.delete(resolved);
                    reject(err);
                }
            );
        });
        this._screenOverlayTexPending.set(resolved, pending);
        return pending;
    }

    whenScreenOverlaysReady(timeoutMs = 1500) {
        const pending = (this._screenOverlays || [])
            .map((entry) => entry && entry._mapReady)
            .filter(Boolean);
        if (!pending.length) return Promise.resolve();
        return Promise.race([
            Promise.all(pending.map((p) => Promise.resolve(p).catch(() => null))),
            new Promise((resolve) => setTimeout(resolve, timeoutMs))
        ]);
    }

    _screenOverlayMeshReady(entry) {
        if (!entry || !entry.mesh || !entry.mesh.material) return false;
        if (typeof entry.solidColor === 'number') return true;
        return !!entry.mesh.material.map;
    }

    /** Fade all mesh screen overlays with the outgoing sphere (same opacity). */
    setScreenOverlaysOpacity(opacity) {
        const op = Math.max(0, Math.min(1, Number(opacity)));
        (this._screenOverlays || []).forEach((entry) => {
            if (!entry || !entry.mesh || !entry.mesh.material) return;
            const mat = entry.mesh.material;
            mat.transparent = true;
            mat.opacity = op;
            mat.depthWrite = false;
            mat.needsUpdate = true;
            entry._wantOpacity = op;
            entry.mesh.visible = op > 0.001 && this._screenOverlayMeshReady(entry);
        });
    }

    syncScreenOverlays(overlayList = []) {
        this.clearScreenOverlays();
        (overlayList || []).forEach((data) => {
            if (data && (data.image || data.htmlPanel || typeof data.solidColor === 'number')) {
                this.addScreenOverlay(data);
            }
        });
    }

    addScreenOverlay(data) {
        if (!data || !this.scene || !window.THREE) return null;

        const corners = {
            tl: { ...(data.corners && data.corners.tl ? data.corners.tl : { pitch: 10, yaw: 0 }) },
            tr: { ...(data.corners && data.corners.tr ? data.corners.tr : { pitch: 10, yaw: 14 }) },
            br: { ...(data.corners && data.corners.br ? data.corners.br : { pitch: 2, yaw: 14 }) },
            bl: { ...(data.corners && data.corners.bl ? data.corners.bl : { pitch: 2, yaw: 0 }) }
        };
        const radius = typeof data.radius === 'number' ? data.radius : 480;
        const htmlPanel = !!data.htmlPanel;

        const entry = {
            id: data.id || 'screen',
            image: data.image || null,
            htmlPanel,
            corners,
            radius,
            // In-plane rotation (degrees) around overlay center — keeps art rectangular
            rot: typeof data.rot === 'number' ? data.rot : 0,
            // Pitch tilt (degrees): + = right side higher on that edge
            tiltTop: typeof data.tiltTop === 'number' ? data.tiltTop : 0,
            tiltBottom: typeof data.tiltBottom === 'number' ? data.tiltBottom : 0,
            mesh: null
        };

        // HTML standee / board: corner state only — never also spawn a texture mesh
        // (mesh + HTML on the same id looks like a second “extra” standee).
        if (htmlPanel) {
            this._screenOverlays.push(entry);
            return entry;
        }

        // Subdivide overlay into a 16x16 bilinear grid so trapezoidal TVs don't
        // suffer 2-triangle diagonal warping on text and straight lines.
        const segX = 16;
        const segY = 16;
        const vertCount = (segX + 1) * (segY + 1);
        const positions = new Float32Array(vertCount * 3);
        const uvs = new Float32Array(vertCount * 2);
        const indices = [];
        let uvIdx = 0;
        for (let iy = 0; iy <= segY; iy++) {
            const v = iy / segY; // 0 = top (tl→tr), 1 = bottom (bl→br)
            for (let ix = 0; ix <= segX; ix++) {
                const u = ix / segX; // 0 = left, 1 = right
                uvs[uvIdx++] = u;
                uvs[uvIdx++] = 1 - v;
            }
        }
        for (let iy = 0; iy < segY; iy++) {
            for (let ix = 0; ix < segX; ix++) {
                const a = iy * (segX + 1) + ix;
                const b = a + 1;
                const c = a + (segX + 1);
                const d = c + 1;
                indices.push(a, b, d, a, d, c);
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.userData.gridSegX = segX;
        geometry.userData.gridSegY = segY;

        const solidColor = typeof data.solidColor === 'number' ? data.solidColor : null;
        const material = new THREE.MeshBasicMaterial({
            color: solidColor != null ? solidColor : 0xffffff,
            map: null,
            transparent: solidColor == null,
            alphaTest: solidColor != null ? 0 : 0.05,
            depthWrite: false,
            depthTest: false,
            side: THREE.DoubleSide,
            opacity: 1
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.renderOrder = 8;
        mesh.frustumCulled = false;
        // Stay hidden until the map texture is on the material — a white MeshBasic
        // plate otherwise flashes over the lobby / reception wall display.
        mesh.visible = solidColor != null && !data.hidden;
        mesh.name = `screen-overlay-${data.id || 'unknown'}`;
        entry.mesh = mesh;
        entry.solidColor = solidColor;
        entry._wantHidden = !!data.hidden;
        entry._wantOpacity = 1;

        this.scene.add(mesh);
        this._updateScreenOverlayGeometry(entry);
        this._screenOverlays.push(entry);

        if (data.image && solidColor == null) {
            const applyMap = (texture) => {
                if (!entry.mesh || entry.mesh !== mesh) return;
                material.map = texture;
                material.needsUpdate = true;
                const op = typeof entry._wantOpacity === 'number' ? entry._wantOpacity : 1;
                mesh.visible = !entry._wantHidden && op > 0.001;
            };
            const resolved = this._resolveMediaUrl(data.image);
            const cached = this._screenOverlayTexCache.get(resolved);
            if (cached) {
                applyMap(cached);
                entry._mapReady = Promise.resolve(cached);
            } else {
                entry._mapReady = this.preloadScreenOverlayTexture(data.image)
                    .then((texture) => {
                        applyMap(texture);
                        return texture;
                    })
                    .catch((err) => {
                        console.warn('Screen overlay texture failed:', data.image, err);
                        return null;
                    });
            }
        }

        return entry;
    }

    _updateScreenOverlayGeometry(entry) {
        if (!entry || !entry.mesh || !entry.mesh.geometry || !window.THREE) return;
        const THREE = window.THREE;
        const scale = (entry.radius || 480) / 500;
        const order = ['tl', 'tr', 'br', 'bl'];
        const posAttr = entry.mesh.geometry.attributes.position;

        const tiltTop = Number(entry.tiltTop) || 0;
        const tiltBottom = Number(entry.tiltBottom) || 0;
        const pitched = {
            tl: {
                pitch: (entry.corners.tl?.pitch || 0) - tiltTop * 0.5,
                yaw: entry.corners.tl?.yaw || 0
            },
            tr: {
                pitch: (entry.corners.tr?.pitch || 0) + tiltTop * 0.5,
                yaw: entry.corners.tr?.yaw || 0
            },
            br: {
                pitch: (entry.corners.br?.pitch || 0) + tiltBottom * 0.5,
                yaw: entry.corners.br?.yaw || 0
            },
            bl: {
                pitch: (entry.corners.bl?.pitch || 0) - tiltBottom * 0.5,
                yaw: entry.corners.bl?.yaw || 0
            }
        };

        const vecs = order.map((key) => {
            const c = pitched[key];
            return this.coordsToVector3(c.pitch, c.yaw).multiplyScalar(scale);
        });

        const rotDeg = Number(entry.rot) || 0;
        if (Math.abs(rotDeg) > 0.01) {
            const center = new THREE.Vector3()
                .add(vecs[0]).add(vecs[1]).add(vecs[2]).add(vecs[3])
                .multiplyScalar(0.25);
            const edgeA = new THREE.Vector3().subVectors(vecs[1], vecs[0]);
            const edgeB = new THREE.Vector3().subVectors(vecs[3], vecs[0]);
            const normal = new THREE.Vector3().crossVectors(edgeA, edgeB).normalize();
            if (normal.lengthSq() > 1e-8) {
                const q = new THREE.Quaternion().setFromAxisAngle(
                    normal,
                    THREE.MathUtils.degToRad(rotDeg)
                );
                vecs.forEach((v) => {
                    v.sub(center).applyQuaternion(q).add(center);
                });
            }
        }

        const segX = entry.mesh.geometry.userData.gridSegX || 1;
        const segY = entry.mesh.geometry.userData.gridSegY || 1;
        const tl = vecs[0];
        const tr = vecs[1];
        const br = vecs[2];
        const bl = vecs[3];
        if (segX === 1 && segY === 1) {
            vecs.forEach((v, i) => posAttr.setXYZ(i, v.x, v.y, v.z));
        } else {
            // Bilinearly interpolate on the 3D planar quad (perspective-correct inside WebGL)
            let pIdx = 0;
            const topPt = new THREE.Vector3();
            const botPt = new THREE.Vector3();
            const pt = new THREE.Vector3();
            for (let iy = 0; iy <= segY; iy++) {
                const v = iy / segY;
                for (let ix = 0; ix <= segX; ix++) {
                    const u = ix / segX;
                    topPt.lerpVectors(tl, tr, u);
                    botPt.lerpVectors(bl, br, u);
                    pt.lerpVectors(topPt, botPt, v);
                    posAttr.setXYZ(pIdx++, pt.x, pt.y, pt.z);
                }
            }
        }
        posAttr.needsUpdate = true;
        entry.mesh.geometry.computeBoundingSphere();
    }

    getScreenOverlayCenter(id) {
        const entry = (this._screenOverlays || []).find((o) => o.id === id);
        if (!entry || !entry.corners) return null;
        const keys = ['tl', 'tr', 'br', 'bl'];
        let sumPitch = 0;
        let sumSin = 0;
        let sumCos = 0;
        keys.forEach((k) => {
            const c = entry.corners[k] || { pitch: 0, yaw: 0 };
            sumPitch += Number(c.pitch) || 0;
            const rad = ((Number(c.yaw) || 0) * Math.PI) / 180;
            sumSin += Math.sin(rad);
            sumCos += Math.cos(rad);
        });
        const round1 = (n) => Math.round(Number(n) * 10) / 10;
        const avgPitch = sumPitch / 4;
        const avgYaw = ((Math.atan2(sumSin, sumCos) * 180) / Math.PI + 360) % 360;
        return {
            pitch: round1(avgPitch),
            yaw: round1(avgYaw)
        };
    }

    setScreenOverlayCenter(id, targetPitch, targetYaw) {
        const entry = (this._screenOverlays || []).find((o) => o.id === id);
        if (!entry || !entry.corners) return false;
        const cur = this.getScreenOverlayCenter(id);
        if (!cur) return false;
        const keys = ['tl', 'tr', 'br', 'bl'];
        let dPitch = Number(targetPitch) - cur.pitch;
        const dYaw = ((Number(targetYaw) - cur.yaw + 540) % 360) - 180;
        // Clamp dPitch so all four corners stay inside [-89, 89] without squishing the quad
        keys.forEach((k) => {
            const p = Number(entry.corners[k]?.pitch) || 0;
            if (p + dPitch > 89) dPitch = 89 - p;
            if (p + dPitch < -89) dPitch = -89 - p;
        });
        const round1 = (n) => Math.round(Number(n) * 10) / 10;
        keys.forEach((k) => {
            const c = entry.corners[k] || { pitch: 0, yaw: 0 };
            entry.corners[k] = {
                pitch: round1((Number(c.pitch) || 0) + dPitch),
                yaw: round1((((Number(c.yaw) || 0) + dYaw) % 360 + 360) % 360)
            };
        });
        this._updateScreenOverlayGeometry(entry);
        return true;
    }

    setScreenOverlayCorner(id, cornerKey, pitch, yaw) {
        const entry = (this._screenOverlays || []).find((o) => o.id === id);
        if (!entry || !entry.corners[cornerKey]) return false;
        const round1 = (n) => Math.round(Number(n) * 10) / 10;
        entry.corners[cornerKey] = {
            pitch: round1(pitch),
            yaw: round1(((yaw % 360) + 360) % 360)
        };
        this._updateScreenOverlayGeometry(entry);
        return true;
    }

    setScreenOverlayRadius(id, radius) {
        const entry = (this._screenOverlays || []).find((o) => o.id === id);
        if (!entry) return false;
        entry.radius = Math.round(Number(radius) * 10) / 10;
        this._updateScreenOverlayGeometry(entry);
        return true;
    }

    setScreenOverlayRot(id, rot) {
        const entry = (this._screenOverlays || []).find((o) => o.id === id);
        if (!entry) return false;
        entry.rot = Math.round(Number(rot) * 10) / 10;
        this._updateScreenOverlayGeometry(entry);
        return true;
    }

    setScreenOverlayTilt(id, { tiltTop, tiltBottom } = {}) {
        const entry = (this._screenOverlays || []).find((o) => o.id === id);
        if (!entry) return false;
        const round1 = (n) => Math.round(Number(n) * 10) / 10;
        if (typeof tiltTop === 'number') entry.tiltTop = round1(tiltTop);
        if (typeof tiltBottom === 'number') entry.tiltBottom = round1(tiltBottom);
        this._updateScreenOverlayGeometry(entry);
        return true;
    }

    getScreenOverlaySettings(id) {
        const entry = (this._screenOverlays || []).find((o) => o.id === id);
        if (!entry) return null;
        const out = {
            id: entry.id,
            image: entry.image,
            htmlPanel: !!entry.htmlPanel,
            radius: entry.radius,
            rot: typeof entry.rot === 'number' ? entry.rot : 0,
            tiltTop: typeof entry.tiltTop === 'number' ? entry.tiltTop : 0,
            tiltBottom: typeof entry.tiltBottom === 'number' ? entry.tiltBottom : 0,
            corners: {
                tl: { ...entry.corners.tl },
                tr: { ...entry.corners.tr },
                br: { ...entry.corners.br },
                bl: { ...entry.corners.bl }
            }
        };
        if (typeof entry.solidColor === 'number') out.solidColor = entry.solidColor;
        return out;
    }

    listScreenOverlays() {
        return (this._screenOverlays || []).map((o) => o.id);
    }

    getOrientation() {
        const yaw = ((this.targetYaw % 360) + 360) % 360;
        return {
            sphereYaw: Math.round(this.sphereRotationY),
            initialPitch: Math.round(this.targetPitch),
            initialYaw: Math.round(yaw)
        };
    }

    loadVideo(videoUrl, onComplete, options = {}) {
        // Dissolve into the next video once it is ready (no black cut)
        const sphereYaw = typeof options.sphereYaw === 'number' ? options.sphereYaw : this.sphereRotationY;
        const targetPitch = typeof options.targetPitch === 'number' ? options.targetPitch : null;
        const targetYaw = typeof options.targetYaw === 'number' ? options.targetYaw : null;
        const targetFov = typeof options.targetFov === 'number' ? options.targetFov : null;
        const keepLookDuringFade = !!options.keepLookDuringFade;
        const hardCut = !!options.hardCut;
        const dissolveDuration = typeof options.dissolveDuration === 'number' ? options.dissolveDuration : 900;
        const loadId = ++this._mediaLoadSeq;

        this.preloadVideo(videoUrl, {
            loop: options.loop !== false,
            muted: options.muted !== false
        })
            .then(async (video) => {
                if (loadId !== this._mediaLoadSeq) return;
                if (hardCut) {
                    this._dissolveGen += 1;
                    if (this._dissolveRaf) {
                        cancelAnimationFrame(this._dissolveRaf);
                        this._dissolveRaf = null;
                    }
                    if (typeof sphereYaw === 'number') this.setSphereRotationY(sphereYaw);
                    if (!keepLookDuringFade && typeof targetPitch === 'number' && typeof targetYaw === 'number') {
                        this.setLookAt(targetPitch, targetYaw);
                    }
                    if (typeof targetFov === 'number') this.setFov(targetFov, true);
                    this._applyVideo(video, { opacity: 1, keepOldMedia: false });
                    this._finishSphereOpaque();
                } else {
                    await this.dissolveToMedia({
                        mediaType: 'video',
                        media: video,
                        sphereYaw,
                        targetPitch: keepLookDuringFade ? null : targetPitch,
                        targetYaw: keepLookDuringFade ? null : targetYaw,
                        targetFov,
                        duration: dissolveDuration
                    });
                }
                if (loadId !== this._mediaLoadSeq) return;
                this._finishSphereOpaque();
                if (onComplete) onComplete(video);
            })
            .catch((err) => {
                console.error(err);
                if (loadId !== this._mediaLoadSeq) return;
                this._finishSphereOpaque();
                if (onComplete) onComplete(null);
            });
    }

    bindEvents() {
        const dom = this.renderer.domElement;
        const startLook = (e) => this.onPointerDown(e);

        this.container.style.touchAction = 'none';
        if (dom) dom.style.touchAction = 'none';

        // Bind once on the canvas only — dual container+canvas listeners reset drag mid-gesture
        if (dom) dom.addEventListener('pointerdown', startLook);
        else this.container.addEventListener('pointerdown', startLook);
        window.addEventListener('pointermove', (e) => this.onPointerMove(e), { passive: false });
        window.addEventListener('pointerup', () => this.onPointerUp());
        window.addEventListener('pointercancel', () => this.onPointerUp());

        this.container.addEventListener('wheel', (e) => this.onWheel(e), { passive: true });
        window.addEventListener('resize', () => this.onWindowResize());

        // Gyroscope handler
        if (this.hasGyroSupport) {
            window.addEventListener('deviceorientation', (e) => this.onDeviceOrientation(e));
        }
    }

    /**
     * Raycast click against 3D scene avatars (GLB / plates).
     * Returns hotspot id or null.
     */
    pickSceneAvatar(clientX, clientY) {
        if (!this.camera || !this.renderer || !(this._sceneAvatars || []).length) return null;
        const rect = this.renderer.domElement.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return null;
        this._pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        this._pointerNdc.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
        this._raycaster.setFromCamera(this._pointerNdc, this.camera);

        let best = null;
        let bestDist = Infinity;
        (this._sceneAvatars || []).forEach((entry) => {
            if (!entry || !entry.mesh || entry.mesh.visible === false) return;
            const hits = this._raycaster.intersectObject(entry.mesh, true);
            if (!hits.length) return;
            const dist = hits[0].distance;
            if (dist < bestDist) {
                bestDist = dist;
                best = entry;
            }
        });
        return best ? best.id : null;
    }

    onPointerDown(event) {
        if (event.isPrimary === false || this._transitioning || this._lookInputLocked) return;
        if (event.button != null && event.button > 0) return;

        // DEV: click 3D model to drag-place it (blocks look-drag)
        if (this.avatarDragEnabled) {
            const hitId = this.pickSceneAvatar(event.clientX, event.clientY);
            if (hitId) {
                this._avatarDragId = hitId;
                this.isUserInteracting = false;
                this._lookMoved = false;
                if (event.cancelable) event.preventDefault();
                if (typeof event.stopPropagation === 'function') event.stopPropagation();
                document.body.classList.add('is-dragging-avatar');
                return;
            }
        }

        this._avatarDragId = null;
        this.isUserInteracting = true;
        this._lookMoved = false;
        this.onPointerDownPointerX = event.clientX;
        this.onPointerDownPointerY = event.clientY;
        this.onPointerDownYaw = this.yaw;
        this.onPointerDownPitch = this.pitch;
    }

    onPointerMove(event) {
        // Drag 3D avatar to a new pitch/yaw on the sphere
        if (this._avatarDragId) {
            const coords = this.screenToPitchYaw(event.clientX, event.clientY);
            if (coords) {
                this.setSceneAvatarCoords(this._avatarDragId, coords.pitch, coords.yaw);
                if (typeof this.onAvatarDrag === 'function') {
                    this.onAvatarDrag(this._avatarDragId, coords.pitch, coords.yaw);
                }
            }
            if (event.cancelable) event.preventDefault();
            return;
        }

        if (!this.isUserInteracting) return;
        const dx = event.clientX - this.onPointerDownPointerX;
        const dy = event.clientY - this.onPointerDownPointerY;
        if (Math.abs(dx) + Math.abs(dy) > 6) this._lookMoved = true;
        const deltaX = (this.onPointerDownPointerX - event.clientX) * 0.15;
        const deltaY = (event.clientY - this.onPointerDownPointerY) * 0.15;
        this.targetYaw = this.onPointerDownYaw + deltaX;
        this.targetPitch = this.clampPitch(this.onPointerDownPitch + deltaY);
        // Snap look during drag so HTML floor arrows stay glued to the 360
        // (hotspot project runs once per animate frame — avoid thrashing here)
        if (this._lookMoved) {
            this.yaw = this.targetYaw;
            this.pitch = this.targetPitch;
            this._applyCameraFromLook();
        }
        if (this._lookMoved && event.cancelable) event.preventDefault();
    }

    onPointerUp() {
        if (this._avatarDragId) {
            const id = this._avatarDragId;
            const entry = (this._sceneAvatars || []).find((a) => a.id === id);
            this._avatarDragId = null;
            document.body.classList.remove('is-dragging-avatar');
            if (entry && typeof this.onAvatarDragEnd === 'function') {
                this.onAvatarDragEnd(id, entry.pitch, entry.yaw);
            }
            return;
        }
        this.isUserInteracting = false;
    }

    didLookDrag() {
        return !!this._lookMoved;
    }

    onWheel(event) {
        if (this._transitioning || this._lookInputLocked) return;
        // Use logical fov (not mid-lerp camera.fov) so zoom+pan stays smooth
        const base = typeof this.fov === 'number' ? this.fov : this.camera.fov;
        this.targetFov = Math.max(this.minFov, Math.min(this.maxFov, base + event.deltaY * 0.05));
    }

    onWindowResize() {
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    toggleGyroscope() {
        if (!this.hasGyroSupport) {
            alert("Device orientation not available on this hardware.");
            return false;
        }

        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            // iOS 13+ permission request
            DeviceOrientationEvent.requestPermission()
                .then(res => {
                    if (res === 'granted') {
                        this.gyroEnabled = !this.gyroEnabled;
                    } else {
                        alert("Permission denied for motion sensors.");
                    }
                })
                .catch(err => console.error(err));
        } else {
            this.gyroEnabled = !this.gyroEnabled;
        }
        return this.gyroEnabled;
    }

    onDeviceOrientation(event) {
        if (!this.gyroEnabled || this._lookInputLocked || this._transitioning || !event.alpha) return;
        this.deviceOrientation.alpha = event.alpha;
        this.deviceOrientation.beta = event.beta;
        this.deviceOrientation.gamma = event.gamma;
    }

    clampPitch(pitch) {
        const min = typeof this.minPitch === 'number' ? this.minPitch : -40;
        const max = typeof this.maxPitch === 'number' ? this.maxPitch : 32;
        return Math.max(min, Math.min(max, Number(pitch) || 0));
    }

    setLookAt(pitch, yaw) {
        this._cancelCameraAnim();
        const p = this.clampPitch(pitch);
        this.pitch = p;
        this.yaw = yaw;
        this.targetPitch = p;
        this.targetYaw = yaw;
        this._applyCameraFromLook();
    }

    /** Push pitch/yaw into the Three camera immediately (no dampening lag). */
    _applyCameraFromLook() {
        if (!this.camera) return;
        // Keep FOV under the animate/wheel path — stamping it here fights zoom while panning
        const phi = THREE.MathUtils.degToRad(90 - this.pitch);
        const theta = THREE.MathUtils.degToRad(this.yaw);
        if (!this.camera.target) this.camera.target = new THREE.Vector3();
        this.camera.target.x = 500 * Math.sin(phi) * Math.cos(theta);
        this.camera.target.y = 500 * Math.cos(phi);
        this.camera.target.z = 500 * Math.sin(phi) * Math.sin(theta);
        this.camera.lookAt(this.camera.target);
        this.camera.updateMatrixWorld(true);
    }

    _syncCameraFov() {
        if (!this.camera) return;
        if (Math.abs(this.camera.fov - this.fov) < 0.0001) return;
        this.camera.fov = this.fov;
        this.camera.updateProjectionMatrix();
    }

    setFov(fov, immediate = true) {
        const next = Math.max(this.minFov, Math.min(this.maxFov, Number(fov)));
        this.targetFov = next;
        if (immediate) {
            this.fov = next;
            this._syncCameraFov();
        }
    }

    setMaxZoom() {
        this.setFov(this.minFov, true);
    }

    setMinZoom() {
        this.setFov(this.maxFov, true);
    }

    /**
     * Converts spherical pitch/yaw (in degrees) to 3D unit vector
     */
    coordsToVector3(pitch, yaw) {
        const phi = THREE.MathUtils.degToRad(90 - pitch);
        const theta = THREE.MathUtils.degToRad(yaw);
        const target = new THREE.Vector3();
        target.x = 500 * Math.sin(phi) * Math.cos(theta);
        target.y = 500 * Math.cos(phi);
        target.z = 500 * Math.sin(phi) * Math.sin(theta);
        return target;
    }

    /**
     * Projects 3D pitch/yaw coordinates to 2D screen coordinates (pixels)
     */
    projectToScreen(pitch, yaw) {
        const v = this.coordsToVector3(pitch, yaw);
        v.project(this.camera);

        const width = this.renderer.domElement.clientWidth;
        const height = this.renderer.domElement.clientHeight;

        const isBehind = v.z > 1; // Behind camera view plane
        const x = (v.x * 0.5 + 0.5) * width;
        const y = (-(v.y * 0.5) + 0.5) * height;

        return { x, y, visible: !isBehind };
    }

    /**
     * Convert a click on the canvas to pitch/yaw on the 360 sphere.
     * clientX/clientY = event.clientX / event.clientY
     */
    screenToPitchYaw(clientX, clientY) {
        if (!this.renderer || !this.camera) return null;
        const rect = this.renderer.domElement.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return null;
        const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
        const vec = new THREE.Vector3(ndcX, ndcY, 0.5);
        vec.unproject(this.camera);
        const dir = vec.sub(this.camera.position).normalize();
        // Match coordsToVector3: y = cos(phi), phi = 90° - pitch
        const clampedY = Math.max(-1, Math.min(1, dir.y));
        const phi = Math.acos(clampedY);
        let pitch = 90 - THREE.MathUtils.radToDeg(phi);
        pitch = this.clampPitch(pitch);
        let yaw = THREE.MathUtils.radToDeg(Math.atan2(dir.z, dir.x));
        yaw = ((yaw % 360) + 360) % 360;
        return {
            pitch: Math.round(pitch * 10) / 10,
            yaw: Math.round(yaw * 10) / 10
        };
    }

    animate() {
        if (!this.renderer.xr.isPresenting) {
            if (this._transitioning) {
                // During teleport blend — no look/FOV dampening (prevents next-sphere jump)
                this.pitch = this.targetPitch;
                this.yaw = this.targetYaw;
                this.fov = this.targetFov;
                this._syncCameraFov();
                this._applyCameraFromLook();
            } else if (this.isUserInteracting && this._lookMoved) {
                // Look-drag already snapped in onPointerMove — keep camera in sync
                this.yaw = this.targetYaw;
                this.pitch = this.targetPitch;
                // Smooth zoom even while panning (same fov state, no stomp)
                this.fov += (this.targetFov - this.fov) * 0.18;
                this._syncCameraFov();
                this._applyCameraFromLook();
            } else {
                // Smooth dampening
                this.yaw += (this.targetYaw - this.yaw) * 0.12;
                this.pitch += (this.targetPitch - this.pitch) * 0.12;
                this.fov += (this.targetFov - this.fov) * 0.15;
                this._syncCameraFov();
                this._applyCameraFromLook();
            }
        }

        const dt = this._avatarClock ? this._avatarClock.getDelta() : 0;
        const flatView = !this.renderer.xr.isPresenting;
        if (flatView) this.camera.updateMatrixWorld();
        const avatars = this._sceneAvatars || [];
        // Pose bones on an unsquashed rig — gestures rotate in world space and
        // a non-uniform parent scale would skew the arms into the body.
        avatars.forEach((entry) => {
            if (entry.isModel && entry.mesh) entry.mesh.scale.x = 1;
            if (entry.mixer) entry.mixer.update(dt);
            // Keep stuck first frame until playback has a real frame (_posterHold)
            if (entry.isVideo && !entry._posterHold && (entry._videoPlaying
                || (entry.videoEl && !entry.videoEl.paused && !entry.videoEl.ended))) {
                this._updateVideoAvatarFrame(entry);
            }
        });
        // Narration lip-sync (after the idle mixer so morph weights win)
        if (this.lipsync) this.lipsync.update(dt);
        // "Explaining" hand gestures while narrating (after mixer so offsets sit on the idle pose)
        if (this.gestures) {
            this.gestures.update(dt, !!(this.lipsync && this.lipsync.speaking), this.lipsync ? this.lipsync.level : 0);
        }
        // Perspective widens standing avatars toward the screen edges; counter so width stays constant.
        // Skip wall-mounted props (VMV frame etc.) — that X-scale squeeze looks like the board flattening.
        if (flatView) {
            const p = this._avatarCamPos || (this._avatarCamPos = new THREE.Vector3());
            const camYawRad = THREE.MathUtils.degToRad(this.yaw || 0);
            const camFaceY = Math.atan2(-Math.cos(camYawRad), -Math.sin(camYawRad)) + Math.PI;
            const smoothFactor = 1 - Math.exp(-8 * Math.min(dt || 0.016, 0.05));
            const maxTurnRad = THREE.MathUtils.degToRad(38);
            const wrapPi = (a) => {
                let x = a;
                while (x > Math.PI) x -= Math.PI * 2;
                while (x < -Math.PI) x += Math.PI * 2;
                return x;
            };
            avatars.forEach((entry) => {
                if (!entry.mesh) return;
                if (entry.isModel) {
                    if (entry.wallMount) return;
                    p.copy(entry.mesh.position).applyMatrix4(this.camera.matrixWorldInverse);
                    if (p.z < 0) entry.mesh.scale.x = Math.max(0.6, Math.cos(Math.atan2(p.x, -p.z)));
                    return;
                }
                // Standing flat video/image avatars: smoothly turn on Y axis to face camera
                if (entry.faceCamera && !entry.wallMount && entry.mesh.visible) {
                    const pos = entry.mesh.position;
                    const rotY = THREE.MathUtils.degToRad(typeof entry.worldRot === 'number' ? entry.worldRot : 0);
                    const rotX = THREE.MathUtils.degToRad(typeof entry.worldRotX === 'number' ? entry.worldRotX : 0);
                    const rotZ = THREE.MathUtils.degToRad(typeof entry.worldRotZ === 'number' ? entry.worldRotZ : 0);
                    const baseFaceY = Math.atan2(-pos.x, -pos.z) + Math.PI + rotY;
                    const deltaFromBase = Math.max(-maxTurnRad, Math.min(maxTurnRad, wrapPi((camFaceY + rotY) - baseFaceY)));
                    const targetY = baseFaceY + deltaFromBase;
                    if (typeof entry._smoothFaceY !== 'number') entry._smoothFaceY = baseFaceY;
                    entry._smoothFaceY = entry._smoothFaceY + wrapPi(targetY - entry._smoothFaceY) * smoothFactor;
                    entry.mesh.rotation.order = 'YXZ';
                    entry.mesh.rotation.set(rotX, entry._smoothFaceY, rotZ);
                }
            });
        }

        this.renderer.render(this.scene, this.camera);

        if (this.onSceneRendered) {
            this.onSceneRendered();
        }
    }
}

window.PanoramaViewer = PanoramaViewer;
