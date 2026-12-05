/**
 * Preloads video/audio into Cache Storage + in-memory blob URLs.
 * Skips assets already cached; only retries failed URLs.
 */
(function () {
    const CACHE_NAME = 'tabuk-webxr-media-v13';

    const MEDIA_ASSETS = [
        { url: 'Videos/far_from_building_4k.mov', type: 'video', label: 'Approach 360' },
        { url: 'Videos/welcome_360_4k.mov', type: 'video', label: 'Welcome 360' },
        // Default reception + Level 2 standee sphere
        { url: 'assets/images/CAM_20261123095205_0057_D.JPG', type: 'image', label: 'Reception 57_D (Level 2)' },
        { url: 'assets/images/CAM_20261123095413_0062_D.JPG', type: 'image', label: 'Guides corridor 0062' },
        { url: 'assets/images/CAM_20261123095509_0063_D.JPG', type: 'image', label: 'Near lift 0063' },
        { url: 'assets/images/CAM_20261123095600_0065_D.JPG', type: 'image', label: 'Reception left 65_D' },
        { url: 'assets/images/CAM_20261123095308_0060_D_v2.JPG', type: 'image', label: 'Reception right 60_D (CHRO)' },
        { url: 'assets/images/CAM_20261123095245_0059_D.JPG', type: 'image', label: 'Reception right 0059_D (return path)' },
        // Level 2 tour screens 18–22
        { url: 'assets/images/Scene 2/Firefly Generated Image.png', type: 'image', label: 'Level 2 screen 18 exterior' },
        { url: 'assets/images/Scene 3/CAM_20261123095922_0068_D.JPG', type: 'image', label: 'Level 3 screen 01 lobby' },
        { url: 'assets/images/Scene 2/CAM_20261110093847_0007_D.JPG', type: 'image', label: 'Level 2 screen 19 lobby' },
        { url: 'assets/images/Scene 2/CAM_20261110094031_0009_D.JPG', type: 'image', label: 'Level 2 screen 20 lounge' },
        { url: 'assets/images/Scene 2/CAM_20261110094114_0010_D.JPG', type: 'image', label: 'Level 2 screen 21 reception' },
        { url: 'assets/images/Scene 2/CAM_20261110094133_0011_D.JPG', type: 'image', label: 'Level 2 screen 22 hallway' },
        { url: 'assets/images/Scene 2/CAM_20261110104633_0018_D.JPG', type: 'image', label: 'Level 2 screen 23 · 0018_D' },
        { url: 'assets/images/Scene 2/CAM_20261110105727_0039_D.JPG', type: 'image', label: 'Level 2 screen 24 · 0039_D' },
        { url: 'assets/images/Scene 2/CAM_20261110112239_0051_D.JPG', type: 'image', label: 'Level 2 screen 25 · 0051_D' },
        { url: 'assets/images/Scene 2/OurWorkInAction.png', type: 'image', label: 'Level 2 Who We Are map' },
        { url: 'assets/images/Scene 2/Human/Full Body.png', type: 'image', label: 'Level 2 Product anatomy TV' },
        { url: 'assets/images/Scene 2/Human/Card 1.png', type: 'image', label: 'Therapeutic Card 1 Cardiovascular' },
        { url: 'assets/images/Scene 2/Human/Card 2.png', type: 'image', label: 'Therapeutic Card 2 CNS' },
        { url: 'assets/images/Scene 2/Human/Card 3.png', type: 'image', label: 'Therapeutic Card 3 Musculoskeletal' },
        { url: 'assets/images/Scene 2/Human/Card 4.png', type: 'image', label: 'Therapeutic Card 4 Infectious' },
        { url: 'assets/images/Scene 2/Human/Card 5.png', type: 'image', label: 'Therapeutic Card 5 Respiratory' },
        { url: 'assets/images/Scene 2/Human/Card 6.png', type: 'image', label: 'Therapeutic Card 6 GI' },
        // Therapeutic card 360 backgrounds (Card 360 Content) — web-safe stills + H.264 mp4
        { url: 'assets/images/Scene 2/Card 360 Content/CAM_20261110105902_0041_D_web.jpg', type: 'image', label: 'Card 360 · 0041_D' },
        { url: 'assets/images/Scene 2/Card 360 Content/CAM_20261110112012_0049_D_web.jpg', type: 'image', label: 'Card 360 · 0049_D' },
        { url: 'assets/images/Scene 2/Card 360 Content/23_D.mp4', type: 'video', label: 'Card 360 · 23_D' },
        { url: 'assets/images/Scene 2/Card 360 Content/32_D.mp4', type: 'video', label: 'Card 360 · 32_D' },
        { url: 'assets/images/Scene 2/Card 360 Content/35_D.mp4', type: 'video', label: 'Card 360 · 35_D' },
        { url: 'assets/images/Scene 2/Card 360 Content/43_D.mp4', type: 'video', label: 'Card 360 · 43_D' },
        { url: 'assets/images/ceo_tv_plate_white.png', type: 'image', label: 'CEO TV panel' },
        // Preloaded as a blob so seeking always works (no HTTP Range support needed)
        { url: 'assets/video/Video1.mp4', type: 'video', label: 'CEO welcome video' },
        { url: 'Audios/Welcome_Enter.mp3', type: 'audio', label: 'Welcome enter' },
        { url: 'Audios/CHRO_Intro.mp3', type: 'audio', label: 'CHRO intro' },
        { url: 'Audios/Welcome Notes.mp3', type: 'audio', label: 'CEO welcome notes' },
        { url: 'Audios/CHRO_Notes.mp3', type: 'audio', label: 'CHRO notes' },
        // Reception glued props + guide (cache so tablets appear instantly)
        { url: 'assets/images/tablet_ceo.png', type: 'image', label: 'CEO tablet' },
        { url: 'assets/images/tablet_chro.png', type: 'image', label: 'CHRO tablet' },
        { url: 'assets/images/welcome_tip_avatar.png', type: 'image', label: 'Welcome guide PNG' },
        { url: 'assets/models/welcome_guide.glb', type: 'model', label: 'Welcome guide 3D' },
        { url: 'assets/models/electronic_kiosk.glb', type: 'model', label: 'Level 2 electronic kiosk' },
        { url: 'assets/models/photo_frame.glb', type: 'model', label: 'VMV photo frame' },
        { url: 'assets/images/who_we_are_portrait.jpg', type: 'image', label: 'Who We Are portrait' },
        { url: 'assets/images/who_we_are_frame_portrait.jpg', type: 'image', label: 'Who We Are standee banner' },
        { url: 'assets/images/who_we_are_standee_2x5.png', type: 'image', label: 'Who We Are standee 2x5' },
        // Level 2 kiosk portrait (shown with 57_D)
        { url: 'assets/images/level2_standee_portrait.jpg', type: 'image', label: 'Level 2 kiosk portrait' },
        { url: 'assets/images/vmv_iceberg_board_portrait.jpg', type: 'image', label: 'VMV iceberg portrait' },
        { url: 'assets/images/video_chro_welcome.png', type: 'image', label: 'CEO welcome portrait' },
        { url: 'assets/images/video_executive_welcome.png', type: 'image', label: 'CHRO welcome portrait' },
        { url: 'assets/images/timeline_beat_1994.png', type: 'image', label: 'Timeline 1994 graphic' },
        { url: 'assets/images/timeline_beat_today_ksa.png', type: 'image', label: 'Timeline KSA HQ graphic' },
        { url: 'assets/images/timeline_beat_responsibility.png', type: 'image', label: 'Timeline responsibility graphic' },
        { url: 'assets/images/timeline_beat_values.png', type: 'image', label: 'Timeline values graphic' },
        { url: 'assets/images/people_purpose_line.jpg', type: 'image', label: 'People production line' },
        { url: 'assets/images/people_purpose_lab.jpg', type: 'image', label: 'People lab scientist' },
        { url: 'assets/images/image15.png', type: 'image', label: 'Regional footprint map' }
    ];

    function normalizeUrl(url) {
        if (!url) return url;
        try {
            // Strip cache-bust query (?v=4) so preload keys match courseData URLs
            const bare = String(url).split('?')[0];
            return decodeURIComponent(bare);
        } catch (e) {
            return String(url).split('?')[0];
        }
    }

    class AssetLoader {
        constructor(assets = MEDIA_ASSETS) {
            this.assets = assets.map((a) => ({ ...a, url: normalizeUrl(a.url) }));
            this.blobUrls = new Map(); // normalized url -> object URL
            this.ready = new Set();
            this.failed = new Map(); // url -> error message
            this._progress = {
                loadedBytes: 0,
                totalBytes: 0,
                completed: 0,
                total: this.assets.length,
                percent: 0,
                currentReceived: 0,
                currentTotal: 0,
                currentLabel: '',
                phase: 'idle'
            };
            this._onProgress = null;
            this._sizes = new Map();
        }

        onProgress(cb) {
            this._onProgress = cb;
        }

        getUrl(url) {
            const key = normalizeUrl(url);
            if (this.blobUrls.has(key)) return this.blobUrls.get(key);
            // Also try encoded form used in modal profiles
            const encoded = encodeURI(key);
            if (this.blobUrls.has(encoded)) return this.blobUrls.get(encoded);
            return url;
        }

        getProgress() {
            return { ...this._progress };
        }

        getFailed() {
            return Array.from(this.failed.entries()).map(([url, error]) => ({ url, error }));
        }

        _emit() {
            if (typeof this._onProgress === 'function') {
                this._onProgress(this.getProgress());
            }
        }

        _recomputePercent() {
            const {
                completed,
                total,
                currentReceived = 0,
                currentTotal = 0
            } = this._progress;
            // Prefer per-file progress so the bar moves as soon as the first download starts
            // (avoids waiting on a slow HEAD size-probe of every asset).
            const partial = currentTotal > 0
                ? Math.min(1, currentReceived / currentTotal)
                : 0;
            const pct = ((completed + partial) / Math.max(1, total)) * 100;
            this._progress.percent = Math.min(99, Math.round(pct));
            if (completed >= total && this.failed.size === 0) {
                this._progress.percent = 100;
            }
        }

        async _openCache() {
            if (!('caches' in window)) return null;
            try {
                // Drop prior media caches so replaced panoramas are not sticky
                const keys = await caches.keys();
                await Promise.all(
                    keys
                        .filter((k) => k.startsWith('tabuk-webxr-media-') && k !== CACHE_NAME)
                        .map((k) => caches.delete(k))
                );
                return await caches.open(CACHE_NAME);
            } catch (e) {
                return null;
            }
        }

        async _probeSize(url) {
            try {
                const res = await fetch(url, { method: 'HEAD', cache: 'no-cache' });
                if (!res.ok) return 0;
                const len = Number(res.headers.get('content-length') || 0);
                return Number.isFinite(len) ? len : 0;
            } catch (e) {
                return 0;
            }
        }

        async _readCachedBlob(cache, url) {
            if (!cache) return null;
            const match = await cache.match(url);
            if (!match) return null;
            try {
                return await match.blob();
            } catch (e) {
                return null;
            }
        }

        async _storeBlob(cache, url, blob) {
            if (!cache) return;
            try {
                const headers = new Headers({
                    'Content-Type': blob.type || 'application/octet-stream',
                    'Content-Length': String(blob.size)
                });
                await cache.put(url, new Response(blob, { status: 200, headers }));
            } catch (e) {
                // Quota exceeded — keep in-memory blob URL only
                console.warn('[AssetLoader] Cache put failed:', url, e);
            }
        }

        async _fetchWithProgress(url, knownSize, onChunk) {
            // no-cache: revalidate with server so replaced assets are not stuck on HTTP cache
            const res = await fetch(url, { cache: 'no-cache' });
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
            const total = Number(res.headers.get('content-length') || knownSize || 0);
            if (!res.body || !res.body.getReader) {
                const blob = await res.blob();
                if (onChunk) onChunk(blob.size, total || blob.size);
                return blob;
            }

            const reader = res.body.getReader();
            const chunks = [];
            let received = 0;
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
                received += value.byteLength;
                if (onChunk) onChunk(received, total || received);
            }
            return new Blob(chunks, {
                type: res.headers.get('content-type') || 'application/octet-stream'
            });
        }

        _registerBlob(url, blob) {
            const prev = this.blobUrls.get(url);
            if (prev) {
                try { URL.revokeObjectURL(prev); } catch (e) { /* ignore */ }
            }
            const objectUrl = URL.createObjectURL(blob);
            this.blobUrls.set(url, objectUrl);
            // Alias encoded path (e.g. spaces → %20) for callers that encode URLs
            try {
                const encoded = encodeURI(url);
                if (encoded !== url) this.blobUrls.set(encoded, objectUrl);
            } catch (e) { /* ignore */ }
            this.ready.add(url);
            this.failed.delete(url);
            return objectUrl;
        }

        async _loadOne(asset, cache, byteOffsets) {
            const { url } = asset;
            if (this.ready.has(url) && this.blobUrls.has(url)) {
                return;
            }

            this._progress.currentLabel = asset.label || url;
            this._progress.currentReceived = 0;
            this._progress.currentTotal = this._sizes.get(url) || 0;

            // Prefer Cache Storage (skip network if already cached)
            let blob = await this._readCachedBlob(cache, url);
            if (blob && blob.size > 0) {
                this._registerBlob(url, blob);
                const size = this._sizes.get(url) || blob.size;
                this._sizes.set(url, size);
                byteOffsets.set(url, size);
                this._progress.loadedBytes = Array.from(byteOffsets.values()).reduce((a, b) => a + b, 0);
                this._progress.completed = this.ready.size;
                this._progress.currentReceived = 0;
                this._progress.currentTotal = 0;
                this._recomputePercent();
                this._emit();
                return;
            }

            const knownSize = this._sizes.get(url) || 0;
            blob = await this._fetchWithProgress(url, knownSize, (received, total) => {
                if (total && total !== this._sizes.get(url)) {
                    this._sizes.set(url, total);
                    this._progress.totalBytes = Array.from(this._sizes.values()).reduce((a, b) => a + b, 0);
                }
                byteOffsets.set(url, received);
                this._progress.loadedBytes = Array.from(byteOffsets.values()).reduce((a, b) => a + b, 0);
                this._progress.currentReceived = received;
                this._progress.currentTotal = total || knownSize || received;
                this._recomputePercent();
                this._emit();
            });

            await this._storeBlob(cache, url, blob);
            this._registerBlob(url, blob);
            byteOffsets.set(url, blob.size);
            if (!this._sizes.get(url)) this._sizes.set(url, blob.size);
            this._progress.totalBytes = Array.from(this._sizes.values()).reduce((a, b) => a + b, 0);
            this._progress.loadedBytes = Array.from(byteOffsets.values()).reduce((a, b) => a + b, 0);
            this._progress.completed = this.ready.size;
            this._progress.currentReceived = 0;
            this._progress.currentTotal = 0;
            this._recomputePercent();
            this._emit();
        }

        async preload({ onlyFailed = false } = {}) {
            const queue = onlyFailed
                ? this.assets.filter((a) => this.failed.has(a.url))
                : this.assets.filter((a) => !this.ready.has(a.url));

            if (!onlyFailed) {
                this.failed.clear();
            } else {
                queue.forEach((a) => this.failed.delete(a.url));
            }

            this._progress.total = this.assets.length;
            this._progress.completed = this.ready.size;
            this._progress.currentReceived = 0;
            this._progress.currentTotal = 0;
            this._progress.phase = 'preparing';
            this._recomputePercent();
            this._emit();

            // Open cache only — do NOT sequential HEAD-probe every asset first.
            // That probe blocked the UI at 0% for a long time before downloads began.
            const cache = await this._openCache();

            // Seed loadedBytes from already-ready assets
            let loaded = 0;
            const byteOffsets = new Map();
            this.ready.forEach((url) => {
                const size = this._sizes.get(url) || 0;
                byteOffsets.set(url, size);
                loaded += size;
            });
            this._progress.loadedBytes = loaded;
            this._progress.totalBytes = loaded;
            this._progress.phase = 'download';
            this._recomputePercent();
            this._emit();

            // Load sequentially to avoid saturating bandwidth / memory spikes
            for (const asset of queue) {
                try {
                    await this._loadOne(asset, cache, byteOffsets);
                } catch (err) {
                    const message = (err && err.message) ? err.message : 'Load failed';
                    this.failed.set(asset.url, message);
                    console.error('[AssetLoader] Failed:', asset.url, err);
                    this._progress.currentReceived = 0;
                    this._progress.currentTotal = 0;
                    this._recomputePercent();
                    this._emit();
                }
            }

            this._progress.completed = this.ready.size;
            this._recomputePercent();
            this._emit();

            return {
                ok: this.failed.size === 0,
                failed: this.getFailed(),
                progress: this.getProgress()
            };
        }
    }

    window.AssetLoader = AssetLoader;
    window.MEDIA_ASSETS = MEDIA_ASSETS;
})();
