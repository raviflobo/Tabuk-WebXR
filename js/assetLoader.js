/**
 * Preloads video/audio into Cache Storage + in-memory blob URLs.
 * Skips assets already cached; only retries failed URLs.
 */
(function () {
    /* Bump MEDIA_REV whenever panorama / poster files are replaced on disk.
       Cache Storage keys include this rev — bare ?v= on URLs is stripped for matching. */
    const MEDIA_REV = '67';
    const CACHE_NAME = `tabuk-webxr-media-v${MEDIA_REV}`;
    const MEDIA_REV_STORAGE_KEY = 'tabuk-media-rev';

    const MEDIA_ASSETS = [
        { url: 'Audios/CHRO_Intro.mp3', type: 'audio', label: 'CHRO_Intro.mp3' },
        // CHRO player uses assets/video/chro-video.mp4 soundtrack (not a separate Notes mp3)

        { url: 'Audios/Welcome Notes.mp3', type: 'audio', label: 'Welcome Notes.mp3' },
        { url: 'Audios/Welcome_Enter.mp3', type: 'audio', label: 'Welcome_Enter.mp3' },
        { url: 'Videos/51_D_4k.mov', type: 'video', label: '51_D_4k.mov' },
        { url: 'Videos/Lift_4k.mov', type: 'video', label: 'Lift_4k.mov' },
        { url: 'Videos/welcome_360_4k.mov', type: 'video', label: 'welcome_360_4k.mov' },
        { url: 'assets/images/Scene 1/Tabuk_0057_360_v5.jpg', type: 'image', label: 'Tabuk_0057_360_v5.jpg' },
        { url: 'assets/images/CAM_20261123095245_0059_D.JPG', type: 'image', label: 'CAM_20261123095245_0059_D.JPG' },
        { url: 'assets/images/Scene 1/Office_CHRO_360.jpg', type: 'image', label: 'Office_CHRO_360.jpg' },
        { url: 'assets/images/Scene 1/Tabuk_CEO_Who_We_Are_360.jpg', type: 'image', label: 'Tabuk_CEO_Who_We_Are_360.jpg' },
        { url: 'assets/images/Scene 1/Tabuk_0062_360.jpg', type: 'image', label: 'Tabuk_0062_360.jpg' },
        { url: 'assets/images/Scene 1/Tabuk_360_0063_VMW.jpg', type: 'image', label: 'Tabuk_360_0063_VMW.jpg' },
        { url: 'assets/images/CAM_20261123095600_0065_D.JPG?v=4', type: 'image', label: 'CAM_20261123095600_0065_D.JPG' },
        { url: 'assets/images/Scene 2/CAM_20261110093847_0007_D.JPG', type: 'image', label: 'CAM_20261110093847_0007_D.JPG' },
        { url: 'assets/images/Scene 2/CAM_20261110094114_0010_D.JPG', type: 'image', label: 'CAM_20261110094114_0010_D.JPG' },
        { url: 'assets/images/Scene 2/CAM_20261110094133_0011_D.JPG', type: 'image', label: 'CAM_20261110094133_0011_D.JPG' },
        { url: 'assets/images/Scene 2/CAM_20261110104633_0018_D.JPG', type: 'image', label: 'CAM_20261110104633_0018_D.JPG' },
        { url: 'assets/images/Scene 2/CAM_20261110105727_0039_D.JPG', type: 'image', label: 'CAM_20261110105727_0039_D.JPG' },
        { url: 'assets/images/Scene 2/CAM_20261110112239_0051_D.JPG', type: 'image', label: 'CAM_20261110112239_0051_D.JPG' },
        { url: 'assets/images/Scene 2/Card 360 Content/23_D.mp4', type: 'video', label: '23_D.mp4' },
        { url: 'assets/images/Scene 2/Card 360 Content/32_D.mp4', type: 'video', label: '32_D.mp4' },
        { url: 'assets/images/Scene 2/Card 360 Content/35_D.mp4', type: 'video', label: '35_D.mp4' },
        { url: 'assets/images/Scene 2/Card 360 Content/43_D.mp4', type: 'video', label: '43_D.mp4' },
        { url: 'assets/images/Scene 2/Card 360 Content/CAM_20261110105902_0041_D_web.jpg', type: 'image', label: 'CAM_20261110105902_0041_D_web.jpg' },
        { url: 'assets/images/Scene 2/Card 360 Content/CAM_20261110112012_0049_D_web.jpg', type: 'image', label: 'CAM_20261110112012_0049_D_web.jpg' },
        { url: 'assets/images/Scene 2/Firefly Generated Image.png', type: 'image', label: 'Firefly Generated Image.png' },
        { url: 'assets/images/Scene 2/Human/Card 1.png', type: 'image', label: 'Card 1.png' },
        { url: 'assets/images/Scene 2/Human/Card 2.png', type: 'image', label: 'Card 2.png' },
        { url: 'assets/images/Scene 2/Human/Card 3.png', type: 'image', label: 'Card 3.png' },
        { url: 'assets/images/Scene 2/Human/Card 4.png', type: 'image', label: 'Card 4.png' },
        { url: 'assets/images/Scene 2/Human/Card 5.png', type: 'image', label: 'Card 5.png' },
        { url: 'assets/images/Scene 2/Human/Card 6.png', type: 'image', label: 'Card 6.png' },
        { url: 'assets/images/Scene 2/Human/Full Body.png', type: 'image', label: 'Full Body.png' },
        { url: 'assets/images/Scene 2/Neon Blue Regional Network Map.png', type: 'image', label: 'Neon Blue Regional Network Map.png' },
        { url: 'assets/images/Scene 2/Navy Regional Network Map.png', type: 'image', label: 'Navy Regional Network Map.png' },
        { url: 'assets/images/Scene 3/CAM_20261123095922_0068_D.JPG', type: 'image', label: 'CAM_20261123095922_0068_D.JPG' },
        { url: 'assets/images/Scene 3/CAM_20261123101447_0085_D.JPG', type: 'image', label: 'CAM_20261123101447_0085_D.JPG' },
        { url: 'assets/images/Scene 3/CAM_20261123100916_0081_D.JPG', type: 'image', label: 'CAM_20261123100916_0081_D.JPG' },
        { url: 'assets/images/ceo_tv_message_panel_v2.jpg?v=1', type: 'image', label: 'ceo_tv_message_panel_v2.jpg' },
        { url: 'assets/images/chro_tv_message_panel.jpg?v=2', type: 'image', label: 'chro_tv_message_panel.jpg' },
        { url: 'assets/images/vmv_board_poster_hi.png?v=1', type: 'image', label: 'vmv_board_poster_hi.png' },
        { url: 'assets/images/image15.png', type: 'image', label: 'image15.png' },
        { url: 'assets/images/image4.jpeg', type: 'image', label: 'image4.jpeg' },
        { url: 'assets/images/leadership/mohammed-al-hagbani.png', type: 'image', label: 'mohammed-al-hagbani.png' },
        { url: 'assets/images/leadership/ismail-shehada.jpg', type: 'image', label: 'ismail-shehada.jpg' },
        { url: 'assets/images/leadership/mohammad-al-fawazi.jpg', type: 'image', label: 'mohammad-al-fawazi.jpg' },
        { url: 'assets/images/leadership/faisal-mahrous.jpg', type: 'image', label: 'faisal-mahrous.jpg' },
        { url: 'assets/images/leadership/hatem-reda.jpg', type: 'image', label: 'hatem-reda.jpg' },
        { url: 'assets/images/leadership/maysara-rabah.jpg', type: 'image', label: 'maysara-rabah.jpg' },
        { url: 'assets/images/leadership/georges-ibrahim.jpg', type: 'image', label: 'georges-ibrahim.jpg' },
        { url: 'assets/images/leadership/sami-qassim.jpg', type: 'image', label: 'sami-qassim.jpg' },
        { url: 'assets/images/leadership/wisam-alkhatib.jpg', type: 'image', label: 'wisam-alkhatib.jpg' },
        { url: 'assets/images/leadership/faisal-alrebeishy.jpg', type: 'image', label: 'faisal-alrebeishy.jpg' },
        { url: 'assets/images/modal_who_we_are.jpg', type: 'image', label: 'modal_who_we_are.jpg' },
        { url: 'assets/images/who_we_are_framed_16x9.png?v=9', type: 'image', label: 'who_we_are_framed_16x9.png' },
        { url: 'assets/images/nav-thumbs/footprint.jpg?v=14', type: 'image', label: 'footprint.jpg' },
        { url: 'assets/images/nav-thumbs/level2_screen18.jpg?v=14', type: 'image', label: 'level2_screen18.jpg' },
        { url: 'assets/images/nav-thumbs/level2_screen19.jpg?v=14', type: 'image', label: 'level2_screen19.jpg' },
        { url: 'assets/images/nav-thumbs/level2_screen21.jpg?v=14', type: 'image', label: 'level2_screen21.jpg' },
        { url: 'assets/images/nav-thumbs/level2_screen22.jpg?v=14', type: 'image', label: 'level2_screen22.jpg' },
        { url: 'assets/images/nav-thumbs/level2_screen23.jpg?v=14', type: 'image', label: 'level2_screen23.jpg' },
        { url: 'assets/images/nav-thumbs/level2_screen24.jpg?v=14', type: 'image', label: 'level2_screen24.jpg' },
        { url: 'assets/images/nav-thumbs/level2_screen25.jpg?v=14', type: 'image', label: 'level2_screen25.jpg' },
        { url: 'assets/images/nav-thumbs/level3_lobby.jpg?v=14', type: 'image', label: 'level3_lobby.jpg' },
        { url: 'assets/images/nav-thumbs/level3_step1.jpg?v=14', type: 'image', label: 'level3_step1.jpg' },
        { url: 'assets/images/nav-thumbs/level3_step2.jpg?v=14', type: 'image', label: 'level3_step2.jpg' },
        { url: 'assets/images/nav-thumbs/level3_step3.jpg?v=14', type: 'image', label: 'level3_step3.jpg' },
        { url: 'assets/images/nav-thumbs/level3_step4.jpg?v=14', type: 'image', label: 'level3_step4.jpg' },
        { url: 'assets/images/nav-thumbs/people.jpg?v=14', type: 'image', label: 'people.jpg' },
        { url: 'assets/images/nav-thumbs/reception_ceo.jpg?v=14', type: 'image', label: 'reception_ceo.jpg' },
        { url: 'assets/images/nav-thumbs/reception_chro.jpg?v=14', type: 'image', label: 'reception_chro.jpg' },
        { url: 'assets/images/nav-thumbs/reception_chro_arrow.jpg?v=14', type: 'image', label: 'reception_chro_arrow.jpg' },
        { url: 'assets/images/nav-thumbs/reception_entrance_right.jpg?v=14', type: 'image', label: 'reception_entrance_right.jpg' },
        { url: 'assets/images/nav-thumbs/reception_level2.jpg?v=14', type: 'image', label: 'reception_level2.jpg' },
        { url: 'assets/images/Scene 1/Gemini_Generated_Image_sf9jkxsf9jkxsf9j.png', type: 'image', label: 'Level 2 select map' },
        { url: 'assets/images/nav-thumbs/reception_guides.jpg?v=14', type: 'image', label: 'reception_guides.jpg' },
        { url: 'assets/images/nav-thumbs/reception_guides_corridor.jpg?v=14', type: 'image', label: 'reception_guides_corridor.jpg' },
        { url: 'assets/images/nav-thumbs/reception_left_arrow.jpg?v=14', type: 'image', label: 'reception_left_arrow.jpg' },
        { url: 'assets/images/nav-thumbs/reception_lift_vmv.jpg?v=14', type: 'image', label: 'reception_lift_vmv.jpg' },
        { url: 'assets/images/nav-thumbs/reception_return_back.jpg?v=14', type: 'image', label: 'reception_return_back.jpg' },
        { url: 'assets/images/nav-thumbs/reception_who_play.jpg?v=14', type: 'image', label: 'reception_who_play.jpg' },
        { url: 'assets/images/nav-thumbs/scale.jpg?v=14', type: 'image', label: 'scale.jpg' },
        { url: 'assets/images/nav-thumbs/timeline.jpg?v=14', type: 'image', label: 'timeline.jpg' },
        { url: 'assets/images/nav-thumbs/vault.jpg?v=14', type: 'image', label: 'vault.jpg' },
        { url: 'assets/images/nav-thumbs/welcome.jpg?v=14', type: 'image', label: 'welcome.jpg' },
        { url: 'assets/images/people_purpose_lab.jpg', type: 'image', label: 'people_purpose_lab.jpg' },
        { url: 'assets/images/people_purpose_line.jpg', type: 'image', label: 'people_purpose_line.jpg' },
        { url: 'assets/images/scene0_exterior.jpg', type: 'image', label: 'scene0_exterior.jpg' },
        { url: 'assets/images/scene1_elevator_values.jpg', type: 'image', label: 'scene1_elevator_values.jpg' },
        { url: 'assets/images/scene2_dammam_lab.jpg', type: 'image', label: 'scene2_dammam_lab.jpg' },
        { url: 'assets/images/scene2_dammam_reception.jpg', type: 'image', label: 'scene2_dammam_reception.jpg' },
        { url: 'assets/images/scene3_tabuk_boardroom.jpg', type: 'image', label: 'scene3_tabuk_boardroom.jpg' },
        { url: 'assets/images/scene3_tabuk_plant.jpg', type: 'image', label: 'scene3_tabuk_plant.jpg' },
        { url: 'assets/images/scene4_completion.jpg', type: 'image', label: 'scene4_completion.jpg' },
        { url: 'assets/images/scene4_summary.jpg', type: 'image', label: 'scene4_summary.jpg' },
        { url: 'assets/images/tabuk_aperture_logo.png', type: 'image', label: 'tabuk_aperture_logo.png' },
        { url: 'assets/images/timeline_beat_values.png', type: 'image', label: 'timeline_beat_values.png' },
        { url: 'assets/images/vmv_iceberg_hd.png', type: 'image', label: 'vmv_iceberg_hd.png' },
        { url: 'assets/images/vmv_lobby.png', type: 'image', label: 'vmv_lobby.png' },
        { url: 'assets/images/vmv_vault_scene.jpg', type: 'image', label: 'vmv_vault_scene.jpg' },
        { url: 'assets/images/vmv_icons/integrity.svg', type: 'image', label: 'integrity.svg' },
        { url: 'assets/images/vmv_icons/respect.svg', type: 'image', label: 'respect.svg' },
        { url: 'assets/images/vmv_icons/results.svg', type: 'image', label: 'results.svg' },
        { url: 'assets/images/vmv_icons/stakeholder.svg', type: 'image', label: 'stakeholder.svg' },
        { url: 'assets/images/vmv_icons/white_integrity.png', type: 'image', label: 'white_integrity.png' },
        { url: 'assets/images/vmv_icons/white_mission.png', type: 'image', label: 'white_mission.png' },
        { url: 'assets/images/vmv_icons/white_respect.png', type: 'image', label: 'white_respect.png' },
        { url: 'assets/images/vmv_icons/white_results.png', type: 'image', label: 'white_results.png' },
        { url: 'assets/images/vmv_icons/white_stakeholder.png', type: 'image', label: 'white_stakeholder.png' },
        { url: 'assets/images/vmv_icons/white_values.png', type: 'image', label: 'white_values.png' },
        { url: 'assets/images/vmv_icons/white_vision.png', type: 'image', label: 'white_vision.png' },
        { url: 'assets/images/vmv_lab.png', type: 'image', label: 'vmv_lab.png' },
        { url: 'assets/images/vmv_office.png', type: 'image', label: 'vmv_office.png' },
        { url: 'assets/images/vmv_plant.png', type: 'image', label: 'vmv_plant.png' },
        { url: 'assets/images/welcome_tip_avatar.png', type: 'image', label: 'welcome_tip_avatar.png' },
        { url: 'assets/growing-with-tabuk-arch-transparent.png', type: 'image', label: 'growing-with-tabuk-arch-transparent.png' },
        { url: 'assets/logo_en.png', type: 'image', label: 'logo_en.png' },
        { url: 'assets/models/electronic_kiosk.glb', type: 'model', label: 'electronic_kiosk.glb' },
        { url: 'assets/models/photo_frame.glb', type: 'model', label: 'photo_frame.glb' },
        { url: 'assets/models/welcome_guide.glb', type: 'model', label: 'welcome_guide.glb' },
        { url: 'assets/video/Video1.mp4', type: 'video', label: 'Video1.mp4' },
        { url: 'assets/video/chro-video.mp4', type: 'video', label: 'chro-video.mp4' },
        { url: 'assets/video/GOOGLE_FLOW_SCENE_86af1000.mp4', type: 'video', label: 'GOOGLE_FLOW_SCENE_86af1000.mp4' },
        { url: 'assets/video/CHRO_avatar.mp4', type: 'video', label: 'CHRO_avatar.mp4' },
        { url: 'assets/video/CHRO_office_avatar.mp4', type: 'video', label: 'CHRO_office_avatar.mp4' },
        { url: 'assets/video/WHO_WE_ARE_avatar.mp4', type: 'video', label: 'WHO_WE_ARE_avatar.mp4' },
        { url: 'assets/video/VMV_avatar.mp4', type: 'video', label: 'VMV_avatar.mp4' },
        { url: 'assets/video/guide_character_poster.png?v=3', type: 'image', label: 'guide_character_poster.png' },
    ];

    function normalizeUrl(url) {
        if (!url) return url;
        try {
            // Strip cache-bust query (?v=4) / leading slash so preload keys match courseData + CSS urls
            let bare = String(url).split('?')[0].trim();
            if (bare.startsWith('/')) bare = bare.slice(1);
            return decodeURIComponent(bare);
        } catch (e) {
            let bare = String(url).split('?')[0].trim();
            if (bare.startsWith('/')) bare = bare.slice(1);
            return bare;
        }
    }

    function inferAssetType(url) {
        const u = String(url || '').toLowerCase();
        if (/\.(mp4|mov|webm)(?:$|\?)/i.test(u)) return 'video';
        if (/\.(mp3|wav|ogg|m4a)(?:$|\?)/i.test(u)) return 'audio';
        if (/\.(glb|gltf)(?:$|\?)/i.test(u)) return 'model';
        return 'image';
    }

    /** Pull media paths from COURSE_DATA so newly authored scenes are always preloaded. */
    function collectCourseDataAssets(courseData) {
        const found = [];
        const seen = new Set();
        const add = (url, label) => {
            if (!url || typeof url !== 'string') return;
            const key = normalizeUrl(url);
            if (!key || seen.has(key)) return;
            if (!/^(assets|Videos|Audios|Video)\//i.test(key)) return;
            seen.add(key);
            found.push({
                url: key,
                type: inferAssetType(key),
                label: label || key.split('/').pop()
            });
        };
        const walk = (node, label) => {
            if (!node) return;
            if (typeof node === 'string') {
                add(node, label);
                return;
            }
            if (Array.isArray(node)) {
                node.forEach((n) => walk(n, label));
                return;
            }
            if (typeof node !== 'object') return;
            const keys = [
                'bgImage', 'bgVideo', 'transitionImage', 'transitionVideo',
                'displayImage', 'image', 'model', 'video', 'audio', 'icon', 'poster'
            ];
            keys.forEach((k) => {
                if (node[k]) add(node[k], `${label || 'course'}:${k}`);
            });
            Object.keys(node).forEach((k) => {
                if (keys.includes(k)) return;
                const v = node[k];
                if (v && typeof v === 'object') walk(v, label || k);
            });
        };
        walk(courseData, 'course');
        return found;
    }

    function mergeAssetLists(...lists) {
        const out = [];
        const seen = new Set();
        lists.flat().forEach((a) => {
            if (!a || !a.url) return;
            const url = normalizeUrl(a.url);
            if (!url || seen.has(url)) return;
            seen.add(url);
            out.push({ ...a, url });
        });
        return out;
    }

    class AssetLoader {
        constructor(assets = MEDIA_ASSETS) {
            const courseExtras = (typeof window !== 'undefined' && window.COURSE_DATA)
                ? collectCourseDataAssets(window.COURSE_DATA)
                : [];
            this.assets = mergeAssetLists(assets, courseExtras);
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
            const raw = String(url || '');
            // Already-resolved object URLs must stay untouched — appending ?_r=
            // (via _fetchKey) makes TextureLoader / <img> fail to load them.
            if (/^(blob:|data:)/i.test(raw)) return raw;
            const key = normalizeUrl(url);
            if (this.blobUrls.has(key)) return this.blobUrls.get(key);
            // Also try encoded form used in modal profiles
            const encoded = encodeURI(key);
            if (this.blobUrls.has(encoded)) return this.blobUrls.get(encoded);
            // Always bust HTTP / TextureLoader cache when blob is not ready yet
            return this._fetchKey(url);
        }

        /** Rewrite DOM <img> / CSS --thumb to blob URLs after preload. */
        applyToDom(root = document) {
            if (!root) return;
            root.querySelectorAll('img[src]').forEach((img) => {
                const src = img.getAttribute('src');
                if (!src || src.startsWith('blob:') || src.startsWith('data:')) return;
                const resolved = this.getUrl(src);
                if (resolved && resolved !== src) img.src = resolved;
            });
            root.querySelectorAll('[style*="--thumb"]').forEach((el) => {
                const raw = el.style.getPropertyValue('--thumb') || '';
                const m = raw.match(/url\((['"]?)(.+?)\1\)/i);
                if (!m) return;
                const path = m[2];
                const resolved = this.getUrl(path);
                if (resolved && resolved !== path) {
                    el.style.setProperty('--thumb', `url("${resolved}")`);
                }
            });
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
                // Drop ALL prior media caches so replaced panoramas are not sticky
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

        /** DEV / recovery — wipe every Tabuk media cache + in-memory blobs. */
        async clearAllMediaCaches() {
            this.blobUrls.forEach((objectUrl) => {
                try { URL.revokeObjectURL(objectUrl); } catch (e) { /* ignore */ }
            });
            this.blobUrls.clear();
            this.ready.clear();
            this.failed.clear();
            if (!('caches' in window)) return;
            try {
                const keys = await caches.keys();
                await Promise.all(
                    keys
                        .filter((k) => k.startsWith('tabuk-webxr-media-'))
                        .map((k) => caches.delete(k))
                );
            } catch (e) { /* ignore */ }
        }

        /**
         * Drop in-memory + Cache Storage entries whose normalized URL matches.
         * Used after nav-thumb capture so cards don't keep stale blobs.
         */
        async invalidateMatching(predicate) {
            const test = typeof predicate === 'function'
                ? predicate
                : (url) => predicate.test(String(url || ''));
            const hit = [];
            this.blobUrls.forEach((objectUrl, key) => {
                if (!test(key)) return;
                hit.push(key);
                try { URL.revokeObjectURL(objectUrl); } catch (e) { /* ignore */ }
                this.blobUrls.delete(key);
                this.ready.delete(key);
                this.failed.delete(key);
            });
            // Also clear ready keys that never got a blob map entry
            Array.from(this.ready).forEach((key) => {
                if (!test(key)) return;
                this.ready.delete(key);
                if (!hit.includes(key)) hit.push(key);
            });
            const cache = await this._openCache();
            if (cache && hit.length) {
                await Promise.all(hit.map(async (url) => {
                    try { await cache.delete(this._fetchKey(url)); } catch (e) { /* ignore */ }
                }));
            }
            return hit;
        }

        /** Re-download matching assets (after invalidateMatching) and re-apply DOM thumbs. */
        async reloadMatching(predicate, root = document) {
            const dropped = await this.invalidateMatching(predicate);
            if (!dropped.length) {
                this.applyToDom(root);
                return dropped;
            }
            const want = new Set(dropped);
            const queue = this.assets.filter((a) => want.has(normalizeUrl(a.url)));
            const cache = await this._openCache();
            const byteOffsets = new Map();
            for (const asset of queue) {
                try {
                    await this._loadOne(asset, cache, byteOffsets);
                } catch (err) {
                    console.warn('[AssetLoader] reloadMatching failed:', asset.url, err);
                }
            }
            this.applyToDom(root);
            return dropped;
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

        /** Network + Cache Storage key — includes MEDIA_REV so replaced files re-download. */
        _fetchKey(url) {
            const bare = normalizeUrl(url) || String(url || '');
            const join = bare.includes('?') ? '&' : '?';
            return `${bare}${join}_r=${MEDIA_REV}`;
        }

        async _readCachedBlob(cache, url) {
            if (!cache) return null;
            const match = await cache.match(this._fetchKey(url));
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
                const key = this._fetchKey(url);
                await cache.put(key, new Response(blob, { status: 200, headers }));
            } catch (e) {
                // Quota exceeded — keep in-memory blob URL only
                console.warn('[AssetLoader] Cache put failed:', url, e);
            }
        }

        async _fetchWithProgress(url, knownSize, onChunk) {
            // reload: bypass HTTP cache so replaced panoramas are not sticky
            const res = await fetch(this._fetchKey(url), { cache: 'reload' });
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
            // New MEDIA_REV → wipe every Tabuk media cache + blobs so replaced
            // panoramas are never sticky (Cache Storage can outlive a file replace).
            if (!onlyFailed) {
                try {
                    const prev = localStorage.getItem(MEDIA_REV_STORAGE_KEY);
                    if (prev !== MEDIA_REV) {
                        await this.clearAllMediaCaches();
                        localStorage.setItem(MEDIA_REV_STORAGE_KEY, MEDIA_REV);
                    }
                } catch (e) {
                    try { await this.clearAllMediaCaches(); } catch (_) { /* ignore */ }
                }
            }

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
