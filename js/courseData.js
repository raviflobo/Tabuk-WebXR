/**
 * Tabuk Pharmaceuticals - WebXR Induction Course Data Configuration
 * Defines environments, spherical coordinates, hotspot metadata, modals, and assessment questions.
 */

window.COURSE_DATA = {
    meta: {
        title: "TABUK PHARMACEUTICALS · INDUCTION",
        subtitle: "25 Years of Purpose. 2,400+ People. One Shared Mission.",
        author: "Tabuk Pharmaceuticals Learning & Development",
        passingScore: 75,
        version: "1.0.0"
    },
    scenes: {
        "welcome": {
            id: "welcome",
            title: "Induction Welcome",
            subtitle: "Your First Day at Tabuk",
            envType: "intro",
            bgVideo: "Videos/welcome_360_4k.mov",
            bgImage: "assets/images/scene0_exterior.jpg",
            initialPitch: 0,
            initialYaw: 10,
            sphereYaw: 157,
            cardText: "Arrival & Welcome\nRiyadh HQ",
            hotspots: [
                {
                    id: "enter_reception",
                    type: "portal",
                    icon: "arrow",
                    label: "Enter Reception",
                    pitch: -16,
                    yaw: 10,
                    arrowYaw: 0,
                    targetScene: "reception",
                    promptOffsetY: 0,
                    arrowScale: 1,
                }
            ]
        },
        "reception": {
            id: "reception",
            title: "Corporate Reception",
            subtitle: "Riyadh HQ Arrival",
            envType: "intro",
            // Replaced Videos/51_D_4k.mov with still 360
            // bgVideo: "Videos/51_D_4k.mov",
            bgImage: "assets/images/Scene 1/Tabuk_0057_360_v5.jpg",
            initialPitch: -1,
            initialYaw: 126,
            sphereYaw: 155,
            cardText: "Corporate Reception\nFind the marker to continue",
            // Glue panels onto screens in the 360 — pin 4 corners in DEV
            screenOverlays: [
                {
                    // CEO TV — tall full-wall message panel between side mirror (left) and guide (right)
                    id: "ceo_welcome_tv",
                    image: "assets/images/ceo_tv_message_panel_v2.jpg?v=1",
                    radius: 370.0,
                    corners: {
                        tl: { pitch: 18.5, yaw: 104.2 },
                        tr: { pitch: 20.5, yaw: 160.5 },
                        br: { pitch: -21.5, yaw: 160.2 },
                        bl: { pitch: -18.0, yaw: 104.0 }
                    }
                },
                {
                    // CHRO TV on CHRO office 360 (0088_D) — message panel pinned to wall TV
                    id: "chro_welcome_tv",
                    image: "assets/images/chro_tv_message_panel.jpg?v=2",
                    radius: 370.0,
                    corners: {
                        tl: { pitch: 1.3, yaw: 23.9 },
                        tr: { pitch: 1.3, yaw: 49.5 },
                        br: { pitch: -14.9, yaw: 49.5 },
                        bl: { pitch: -14.9, yaw: 23.9 }
                    }
                },
                {
                    // Who We Are — shown at former CHRO TV spot on 60_D after closing CHRO video
                    id: "who_we_are_tv",
                    image: "assets/images/who_we_are_framed_16x9.png?v=9",
                    radius: 370.0,
                    rot: 0,
                    tiltTop: 0,
                    tiltBottom: 0,
                    corners: {
                        tl: { pitch: 18.9, yaw: 167.9 },
                        tr: { pitch: 17.4, yaw: 250.0 },
                        br: { pitch: -24.5, yaw: 250.3 },
                        bl: { pitch: -29.8, yaw: 168.7 }
                    }
                },
                {
                    // VMV wall board — WebGL mesh (lift area 0063 / near_lift) — never hides on pan/tilt
                    id: "vmv_board_tv",
                    image: "assets/images/vmv_board_poster_hi.png?v=1",
                    radius: 291.5,
                    rot: 0.0,
                    tiltTop: 0.0,
                    tiltBottom: -13.2,
                    corners: {
                        tl: { pitch: 26.2, yaw: 111.6 },
                        tr: { pitch: 25.5, yaw: 141.1 },
                        br: { pitch: -18.3, yaw: 140.8 },
                        bl: { pitch: -31.1, yaw: 110.7 }
                    }
                },
                {
                    // VMV board for guides corridor 0062 — WebGL mesh, never hides on pan/tilt
                    id: "vmv_board_tv_corridor",
                    image: "assets/images/vmv_board_poster_hi.png?v=1",
                    radius: 295.0,
                    rot: 0.0,
                    tiltTop: 0.0,
                    tiltBottom: -13.2,
                    corners: {
                        tl: { pitch: 14.8, yaw: 346.9 },
                        tr: { pitch: 14.6, yaw: 1.9 },
                        br: { pitch: -6.6, yaw: 1.8 },
                        bl: { pitch: -19.5, yaw: 346.6 }
                    }
                },
                {
                    // Level 1 last (57_D) only — CEO message panel (separate pins from 65_D)
                    id: "ceo_welcome_tv_57d",
                    image: "assets/images/ceo_tv_message_panel_v2.jpg?v=1",
                    radius: 370.0,
                    corners: {
                        tl: { pitch: 3.5, yaw: 140.0 },
                        tr: { pitch: 3.9, yaw: 157.5 },
                        br: { pitch: -7.9, yaw: 157.5 },
                        bl: { pitch: -7.0, yaw: 140.0 }
                    }
                },
                {
                    // Level 1 last (57_D) only — Who We Are screen (replaces CHRO panel on 57_D)
                    id: "who_we_are_tv_57d",
                    image: "assets/images/who_we_are_framed_16x9.png?v=9",
                    radius: 370.0,
                    corners: {
                        tl: { pitch: 4.4, yaw: 203.7 },
                        tr: { pitch: 3.8, yaw: 220.2 },
                        br: { pitch: -6.4, yaw: 220.2 },
                        bl: { pitch: -7.3, yaw: 203.5 }
                    }
                },
                {
                    // Level 1 last (57_D) only — VMV board (WebGL mesh, separate pins from lift 0063)
                    id: "vmv_board_tv_57d",
                    image: "assets/images/vmv_board_poster_hi.png?v=1",
                    radius: 291.5,
                    rot: 0.0,
                    tiltTop: 0.0,
                    tiltBottom: -13.3,
                    corners: {
                        tl: { pitch: 6.4, yaw: 175.8 },
                        tr: { pitch: 6.4, yaw: 183.6 },
                        br: { pitch: -0.8, yaw: 183.5 },
                        bl: { pitch: -14.3, yaw: 175.9 }
                    }
                },
                {
                    // Level 1 last (57_D) — Tabuk / Dammam map on TV overlay
                    id: "level2_map_tv",
                    image: "assets/images/Scene 1/Gemini_Generated_Image_sf9jkxsf9jkxsf9j.png",
                    radius: 370.0,
                    corners: {
                        tl: { pitch: -4.0, yaw: 247.1 },
                        tr: { pitch: -4.1, yaw: 271.0 },
                        br: { pitch: -15.5, yaw: 271.4 },
                        bl: { pitch: -14.1, yaw: 242.4 }
                    }
                },
                {
                    // Level 2 · 03 Reception (step 21) — network map behind Manufacturing play
                    id: "level2_reception_tv",
                    image: "assets/images/Scene 2/Navy Regional Network Map.png",
                    radius: 370.0,
                    rot: 3.0,
                    corners: {
                        tl: { pitch: 25.0, yaw: 251.5 },
                        tr: { pitch: 27.6, yaw: 304.6 },
                        br: { pitch: -34.4, yaw: 307.8 },
                        bl: { pitch: -38.6, yaw: 254.3 }
                    }
                },
                {
                    // Level 2 · 02 Lobby (step 19 / 0007_D) — Navy regional map on wall display
                    id: "level2_lobby_tv",
                    image: "assets/images/Scene 2/Navy Regional Network Map.png",
                    radius: 370.0,
                    rot: 0,
                    corners: {
                        tl: { pitch: 18.0, yaw: 95.0 },
                        tr: { pitch: 18.0, yaw: 125.0 },
                        br: { pitch: -12.0, yaw: 125.0 },
                        bl: { pitch: -12.0, yaw: 95.0 }
                    }
                },
            ],
            hotspots: [
                {
                    // 04 Reception — guide stuck in 360 (half-body + bottom curve cut)
                    id: "reception_guide_360",
                    type: "avatar",
                    video: "assets/video/GOOGLE_FLOW_SCENE_86af1000.mp4",
                    image: "assets/images/welcome_tip_avatar.png?v=4",
                    label: "Reception guide (360)",
                    interactive: false,
                    halfBody: true,
                    curveCut: 0,
                    curveSoft: 10,
                    curveRadius: 29,
                    flipX: true,
                    // Near left follow-arrow / lobby floor
                    pitch: -26.5,
                    yaw: 83.5,
                    radius: 292,
                    offsetX: -1,
                    offsetY: 0,
                    worldHeight: 200,
                    worldWidth: 115,
                    worldRot: -8,
                    anchor: "feet",
                    faceCamera: true,
                    worldRotX: 0,
                    worldRotZ: 0,
                    modelScale: 1,
                },
                {
                    // 05 CEO Welcome — stuck 360 full-body guide (mirrored)
                    id: "ceo_guide_360",
                    type: "avatar",
                    video: "assets/video/CHRO_avatar.mp4",
                    image: "assets/images/welcome_tip_avatar.png?v=4",
                    label: "CEO guide (360)",
                    interactive: false,
                    halfBody: false,
                    flipX: true,
                    // Beside CEO TV on left reception (65_D)
                    pitch: -31.5,
                    yaw: 198.5,
                    radius: 323,
                    offsetX: 0,
                    offsetY: 0,
                    worldHeight: 250,
                    worldWidth: 119,
                    worldRot: 0,
                    anchor: "feet",
                    faceCamera: true,
                    worldRotX: 0,
                    worldRotZ: 0,
                    modelScale: 1,
                    frameMetalness: 0.72,
                    frameRoughness: 0.42,
                    frameEmissive: 0.34,
                    frameLightWrap: 1.7,
                    posterBrightness: 1.25,
                    curveCut: 54,
                    curveSoft: 10,
                    curveRadius: 29,
                },
                {
                    // 06 CHRO Welcome — stuck 360 full-body guide
                    id: "chro_guide_360",
                    type: "avatar",
                    video: "assets/video/CHRO_office_avatar.mp4",
                    idleLoopSec: 2,
                    image: "assets/images/welcome_tip_avatar.png?v=4",
                    label: "CHRO guide (360)",
                    interactive: false,
                    halfBody: false,
                    flipX: false,
                    // Beside CHRO TV on right reception (60_D)
                    pitch: -50.5,
                    yaw: 212.5,
                    radius: 130,
                    offsetX: 0,
                    offsetY: 6,
                    worldHeight: 128,
                    worldWidth: 67,
                    worldRot: -180,
                    anchor: "feet",
                    faceCamera: true,
                    worldRotX: 0,
                    worldRotZ: 0,
                    modelScale: 1,
                    frameMetalness: 0.72,
                    frameRoughness: 0.42,
                    frameEmissive: 0.34,
                    frameLightWrap: 1.7,
                    posterBrightness: 1.25,
                    curveCut: 54,
                    curveSoft: 10,
                    curveRadius: 29,
                },
                {
                    // 07 Who We Are — stuck 360 full-body guide on 60_D (independent from CHRO office)
                    id: "who_guide_360",
                    type: "avatar",
                    video: "assets/video/WHO_WE_ARE_avatar.mp4",
                    idleLoopSec: 2,
                    image: "assets/images/welcome_tip_avatar.png?v=4",
                    label: "Who We Are guide (360)",
                    interactive: false,
                    halfBody: false,
                    flipX: false,
                    // Midpoint between Who We Are TV (192.5°) and next arrow (116°)
                    pitch: -34,
                    yaw: 135.5,
                    radius: 300,
                    offsetX: 0,
                    offsetY: 0,
                    worldHeight: 254,
                    worldWidth: 140,
                    worldRot: 180,
                    anchor: "feet",
                    faceCamera: true,
                    worldRotX: -2,
                    worldRotZ: 0,
                    modelScale: 1,
                    frameMetalness: 0.72,
                    frameRoughness: 0.42,
                    frameEmissive: 0.34,
                    frameLightWrap: 1.7,
                    posterBrightness: 1.25,
                    curveCut: 0,
                    curveSoft: 10,
                    curveRadius: 29,
                },
                {
                    // 14 VMV (0063 lift area) — stuck 360 full-body guide
                    id: "corridor_guide_360",
                    type: "avatar",
                    video: "assets/video/VMV_avatar.mp4",
                    idleLoopSec: 1,
                    image: "assets/images/welcome_tip_avatar.png?v=4",
                    label: "VMV guide (360)",
                    interactive: false,
                    halfBody: false,
                    flipX: false,
                    pitch: -35,
                    yaw: 103,
                    radius: 250,
                    offsetX: 0,
                    offsetY: 0,
                    worldHeight: 212,
                    worldWidth: 109,
                    worldRot: 0,
                    anchor: "feet",
                    faceCamera: true,
                    worldRotX: 0,
                    worldRotZ: 0,
                    modelScale: 1,
                    frameMetalness: 0.72,
                    frameRoughness: 0.42,
                    frameEmissive: 0.34,
                    frameLightWrap: 1.7,
                    posterBrightness: 1.25,
                    curveCut: 0,
                    curveSoft: 10,
                    curveRadius: 29,
                },
                {
                    // 24 Move to Work in Action (57_D map select) — stuck 360 full-body guide
                    id: "map_select_guide_360",
                    type: "avatar",
                    video: "assets/video/CHRO_office_avatar.mp4",
                    idleLoopSec: 2,
                    image: "assets/images/welcome_tip_avatar.png?v=4",
                    label: "Work in Action guide (360)",
                    interactive: false,
                    halfBody: false,
                    flipX: false,
                    pitch: -30.5,
                    yaw: 231,
                    radius: 257,
                    offsetX: 0,
                    offsetY: 0,
                    worldHeight: 212,
                    worldWidth: 112,
                    worldRot: -180,
                    anchor: "feet",
                    faceCamera: true,
                    worldRotX: 0,
                    worldRotZ: 0,
                    modelScale: 1,
                    frameMetalness: 0.72,
                    frameRoughness: 0.42,
                    frameEmissive: 0.34,
                    frameLightWrap: 1.7,
                    posterBrightness: 1.25,
                    curveCut: 0,
                    curveSoft: 10,
                    curveRadius: 29,
                },
                {
                    // Live play + text over CEO TV panel
                    id: "video_welcome",
                    type: "modal",
                    icon: "monitor",
                    hideLabel: true,
                    label: "CEO Welcome",
                    prompt: "Click Play to Watch<br>the CEO's Message.",
                    pitch: 3,
                    yaw: 156,
                    playOffsetY: 0,
                    promptWidth: 300,
                    playOnWhite: true,
                    modalId: "modal_video_welcome",
                    // Front view of CEO TV on left reception (65_D) — screen 05
                    lookPitch: -1,
                    lookYaw: 155,
                    sphereYaw: 101,
                    lookFov: 85,
                },
                {
                    // After CEO — Follow the arrow → CHRO office 360 (0088_D)
                    id: "video_chro_welcome",
                    type: "portal",
                    icon: "arrow",
                    label: "Next to CHRO office",
                    prompt: "Follow the arrow",
                    pitch: -14,
                    yaw: 224,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 1/Office_CHRO_360.jpg",
                    // Return to Who We Are 360 after closing CHRO video
                    returnImage: "assets/images/Scene 1/Tabuk_CEO_Who_We_Are_360.jpg",
                    // Destination CHRO office sphere
                    sphereYaw: 101,
                    // Land facing the wall TV in CHRO office
                    lookPitch: -7.7,
                    lookYaw: 163.9,
                    // Front view while arrow is still on left reception (65_D) — screen 06
                    revealPitch: 0,
                    revealYaw: 233,
                    arriveReceptionChro: true,
                    revealFov: 60,
                },
                {
                    // Live play + text over CHRO TV panel (CHRO office 0088_D)
                    id: "video_chro",
                    type: "modal",
                    icon: "monitor",
                    hideLabel: true,
                    label: "CHRO Welcome",
                    prompt: "Click Play to Watch<br>the CHRO's Message.",
                    pitch: -9.1,
                    yaw: 154.5,
                    playOffsetY: 0,
                    promptWidth: 320,
                    playOnWhite: true,
                    modalId: "modal_video_chro",
                    // Front view of wall TV in CHRO office (0088_D)
                    lookPitch: -3,
                    lookYaw: 168,
                    sphereYaw: 0,
                },
                {
                    id: "enter_hq",
                    type: "portal",
                    icon: "arrow",
                    label: "Next to reception on left",
                    prompt: "Follow the arrow",
                    pitch: -12,
                    yaw: 94,
                    arrowYaw: 0,
                    promptOffsetY: -15,
                    arrowScale: 1,
                    // Screen 03 lobby (57_D) — default zoom FOV while arrow is on screen
                    lookFov: 66,
                    // Left path — swap to 65_D still 360 (arrival look)
                    stayInScene: true,
                    transitionImage: "assets/images/CAM_20261123095600_0065_D.JPG?v=4",
                    sphereYaw: 101,
                    lookPitch: -3,
                    lookYaw: 141,
                    arriveReceptionLeft: true
                },
                {
                    // After CHRO — Follow the arrow → Who We Are 360 (60_D)
                    id: "next_reception_right",
                    type: "portal",
                    icon: "arrow",
                    label: "Discover who we are",
                    prompt: "Follow the arrow to<br>discover who we are.",
                    promptWidth: 260,
                    pitch: -45,
                    yaw: 157,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 1/Tabuk_CEO_Who_We_Are_360.jpg",
                    sphereYaw: 155,
                    lookPitch: -1,
                    lookYaw: 186,
                    lookFov: 90,
                    arriveWhoWeAre: true,
                    revealPitch: -13,
                    revealYaw: 168,
                    revealFov: 95,
                },
                {
                    // Play → Who We Are popup (centered on CHRO TV after CHRO video)
                    id: "reception_right_video",
                    type: "modal",
                    icon: "monitor",
                    hideLabel: true,
                    label: "Who We Are play",
                    prompt: "Click on play to<br>discover who we are",
                    pitch: -22,
                    yaw: 178,
                    playOffsetY: 0,
                    promptWidth: 170,
                    playOnWhite: true,
                    outlineHit: true,
                    // Front view of Who We Are screen on 60_D (former CHRO TV spot)
                    lookPitch: -1,
                    lookYaw: 186,
                    sphereYaw: 155,
                    lookFov: 90,
                },
                {
                    // After Who We Are — guide-us corridor 360 (0062)
                    id: "discover_what_guides",
                    type: "portal",
                    icon: "arrow",
                    label: "Discover what guides us",
                    prompt: "Follow the arrow to<br>discover what guides us.",
                    pitch: -12,
                    yaw: 116,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 1/Tabuk_0062_360.jpg",
                    arriveGuidesCorridor: true,
                    // Screen 14 — corridor 0062 arrival — face VMV board center
                    sphereYaw: 101,
                    lookPitch: -4,
                    lookYaw: 351,
                    lookFov: 78,
                    // Camera when this arrow appears (after Who We Are) — screen 13
                    revealPitch: 0,
                    revealYaw: 117,
                    revealFov: 60,
                },
                {
                    // From guide-us corridor → near-lift 360 (0063) for VMV — screen 15
                    id: "near_lift_for_vmv",
                    type: "portal",
                    icon: "arrow",
                    label: "Near lift · VMV",
                    prompt: "Follow the arrow to the lift area.",
                    pitch: -16,
                    yaw: 354,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 1/Tabuk_360_0063_VMW.jpg",
                    arriveLiftVmv: true,
                    // Screen 15 — face VMV gold-frame board (softer FOV for readable type)
                    sphereYaw: 0,
                    lookPitch: 1,
                    lookYaw: 126,
                    lookFov: 78
                },
                {
                    // Photo frame GLB — wall-mounted on near-lift wood panel (stays glued while looking)
                    id: "vmv_board_frame",
                    type: "avatar",
                    model: "assets/models/photo_frame.glb?v=3",
                    // Image is already authored on the GLB Paper mesh — do not swap displayImage
                    label: "VMV photo frame",
                    interactive: false,
                    lit: true,
                    metallicFrame: false,
                    goldenFrame: true,
                    // Poster stays unlit MeshBasic (no backlight lift)
                    emissiveDisplay: false,
                    hideGlass: true,
                    // DEV-tunable look (Frame / Poster Look panel)
                    frameMetalness: 0.85,
                    frameRoughness: 0.62,
                    frameEmissive: 0.28,
                    frameLightWrap: 1.6,
                    posterBrightness: 1,
                    // Face sphere center + parent to pano — fixed on wall from every look angle
                    wallMount: true,
                    faceCamera: false,
                    compensateViewTilt: false,
                    anchor: "center",
                    pitch: -15,
                    yaw: 187,
                    radius: 288,
                    offsetX: 120,
                    offsetY: -120,
                    worldHeight: 356,
                    worldWidth: 130,
                    modelScale: 4,
                    worldRotX: -17,
                    worldRot: -55,
                    worldRotZ: 25
                },
                {
                    // At the near-lift 360 — play affordance over photo-frame board
                    id: "vision_mission_values",
                    type: "portal",
                    icon: "arrow",
                    label: "Vision, Mission & Values",
                    prompt: "Vision, Mission & Values",
                    pitch: -14,
                    yaw: 125,
                    arrowYaw: 0,
                    promptOffsetY: 6,
                    arrowScale: 0.7,
                    showPlay: true,
                    hideArrow: true
                },
                {
                    // After Values close/end — land straight on Level 2 (57_D); skip mid 0062 / 0059
                    id: "follow_arrow_level2",
                    type: "portal",
                    icon: "arrow",
                    label: "Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -15,
                    yaw: 286,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    // Level 2 arrival look comes from follow_to_level2_reception / enterLevel2Reception
                    arriveReturnFromVmv: true,
                    arriveLevel2Reception: true,
                    // Keep camera on the photo frame when this arrow appears (on 0063)
                    revealPitch: -15,
                    revealYaw: 187
                },
                {
                    // On 0062 after return — Follow the arrow to right to reception (0059_D)
                    id: "follow_to_reception_right",
                    type: "portal",
                    icon: "arrow",
                    label: "Follow the arrow to right to reception",
                    prompt: "Follow the arrow to right to reception",
                    pitch: -18,
                    yaw: 143,
                    arrowYaw: 0,
                    promptOffsetY: 6,
                    arrowScale: 0.72,
                    stayInScene: true,
                    transitionImage: "assets/images/CAM_20261123095245_0059_D.JPG",
                    // Arrival on 0059_D — sphereYaw, pitch, yaw (screen 26)
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 86,
                    arriveReceptionRightFromVmv: true
                },
                {
                    // On 0059_D entrance right — Main entrance → Level 2 reception (57_D kiosk)
                    id: "follow_to_level2_reception",
                    type: "portal",
                    icon: "arrow",
                    label: "Main entrance → Level 2 reception",
                    prompt: "Main entrance",
                    pitch: -23,
                    yaw: 156,
                    arrowYaw: 0,
                    promptOffsetY: 6,
                    arrowScale: 0.98,
                    stayInScene: true,
                    // Front view of Main entrance CTA on 0059_D — screen 26 nav thumb
                    revealPitch: 0,
                    revealYaw: 156,
                    // Arrival look on 57_D when walking 26 → 27 (distinct from kiosk front view)
                    sphereYaw: 101,
                    lookPitch: -1,
                    lookYaw: 215,
                    // Level 2 starts on 57_D with kiosk — media loaded in enterLevel2Reception
                    arriveLevel2Reception: true
                },
                {
                    // Screen 17 — 57_D (Level 1 last) — map kiosk (Tabuk / Dammam)
                    id: "level2_standee",
                    type: "avatar",
                    model: "assets/models/electronic_kiosk.glb?v=1",
                    displayImage: "assets/images/Scene 1/Gemini_Generated_Image_sf9jkxsf9jkxsf9j.png?v=1",
                    label: "Level 2 map kiosk",
                    hidden: true,
                    interactive: false,
                    lit: true,
                    ledScreen: true,
                    metallicFrame: true,
                    // Panel UV — horizontal mirror off (was flipped); keep vertical flip
                    flipX: false,
                    flipY: true,
                    faceCamera: false,
                    compensateViewTilt: false,
                    // Landscape map panel on 57_D
                    pitch: -9.5,
                    yaw: 280,
                    radius: 288,
                    offsetX: 120,
                    offsetY: -120,
                    worldHeight: 124,
                    worldWidth: 220,
                    modelScale: 0.69,
                    worldRotX: 11,
                    worldRot: 8,
                    worldRotZ: -1,
                    frameMetalness: 0.72,
                    frameRoughness: 0.42,
                    frameEmissive: 0.34,
                    frameLightWrap: 1.7,
                    posterBrightness: 1
                },
                {
                    // Screen 17 — Navigate / play on Level 2 kiosk (57_D) → screen 18 exterior
                    id: "level2_kiosk",
                    type: "modal",
                    icon: "monitor",
                    promptIcon: "location",
                    hideLabel: true,
                    label: "DEV 57_D → 17 exterior play",
                    prompt: "Select to move to<br>Work in Action",
                    pitch: -10,
                    yaw: 257,
                    playOffsetY: 0,
                    promptWidth: 180,
                    playOnWhite: true,
                    outlineHit: true,
                    // Screen 27 360 hold look (same as 26→27 arrival) — not hotspot pitch/yaw
                    revealPitch: -1,
                    revealYaw: 88,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 2/Firefly Generated Image.png",
                    // Media only — screen 18 look comes from level2_follow_19
                    arriveLevel2Step: 18,
                    sphereYaw: 101,
                    labelOffsetY: -36,
                    labelOffsetX: 0,
                },
                {
                    // Screen 18 (0005 exterior) → Follow the arrow → 19
                    id: "level2_follow_19",
                    type: "portal",
                    icon: "arrow",
                    label: "18 → 19 Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -9,
                    yaw: 72,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 2/CAM_20261110093847_0007_D.JPG",
                    // 360 look where this hotspot shows (screen 18)
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 75,
                    arriveLevel2Step: 19
                },
                {
                    // Screen 19 (0007 lobby) → Follow the arrow → Reception (skip Manufacturing)
                    id: "level2_follow_20",
                    type: "portal",
                    icon: "arrow",
                    label: "19 → Reception Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -13,
                    yaw: 134,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 2/CAM_20261110094114_0010_D.JPG",
                    // 360 look where this hotspot shows (screen 19 lobby)
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 119,
                    arriveLevel2Step: 21
                },
                {
                    // Screen 21 Reception — Manufacturing and Distribution play
                    id: "level2_who_we_are",
                    type: "modal",
                    icon: "monitor",
                    hideLabel: true,
                    label: "03 Reception · Manufacturing and Distribution",
                    prompt: "Manufacturing and Distribution",
                    pitch: -25,
                    yaw: 282,
                    playOffsetY: 0,
                    promptWidth: 260,
                    playOnWhite: true,
                    outlineHit: true
                },
                {
                    // Screen 21 Reception → Follow the arrow → 22
                    id: "level2_follow_22",
                    type: "portal",
                    icon: "arrow",
                    label: "21 → 22 Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -20,
                    yaw: 183,
                    arrowYaw: 0,
                    promptOffsetY: 6,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 2/CAM_20261110094133_0011_D.JPG",
                    // 360 look where this hotspot shows (screen 21 reception)
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 277,
                    arriveLevel2Step: 22
                },
                {
                    // Screen 22 → Follow the arrow → 23 (0018_D)
                    id: "level2_follow_23",
                    type: "portal",
                    icon: "arrow",
                    label: "22 → 23 Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -23,
                    yaw: 273,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 2/CAM_20261110104633_0018_D.JPG",
                    // 360 look where this hotspot shows (screen 22)
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 271,
                    arriveLevel2Step: 23
                },
                {
                    // Screen 23 (0018_D) → Follow the arrow → 24 (0039_D)
                    id: "level2_follow_24",
                    type: "portal",
                    icon: "arrow",
                    label: "23 → 24 Follow the arrow · 0018_D",
                    prompt: "Follow the arrow",
                    pitch: -17,
                    yaw: 186,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 2/CAM_20261110105727_0039_D.JPG",
                    // 360 look where this hotspot shows (screen 23)
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 180,
                    arriveLevel2Step: 24
                },
                {
                    // Screen 24 (0039_D) → Follow the arrow → 25 (0051_D)
                    id: "level2_follow_25",
                    type: "portal",
                    icon: "arrow",
                    label: "24 → 25 Follow the arrow · 0039_D",
                    prompt: "Follow the arrow",
                    pitch: -17,
                    yaw: 185,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 2/CAM_20261110112239_0051_D.JPG",
                    // 360 look where this hotspot shows (screen 24)
                    sphereYaw: 0,
                    lookPitch: -2,
                    lookYaw: 188,
                    arriveLevel2Step: 25
                },
                {
                    // Screen 25 (0051_D) — Product and Therapeutic Areas interactive
                    id: "level2_product_areas",
                    type: "modal",
                    icon: "monitor",
                    promptIcon: "product",
                    hideLabel: true,
                    label: "25 Product and Therapeutic Areas",
                    prompt: "Product and Therapeutic Areas",
                    pitch: -17,
                    yaw: 95,
                    playOffsetY: 0,
                    promptWidth: 220,
                    playOnWhite: true,
                    outlineHit: true,
                    // 360 look where this hotspot shows (screen 25)
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 98
                },
                {
                    // After Product/Therapeutic close — Follow the arrow → Level 3
                    id: "level2_follow_hq",
                    type: "portal",
                    icon: "arrow",
                    label: "25 Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -28,
                    yaw: 147,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 98,
                    targetScene: "level3"
                }
            ]
        },
        "level3": {
            id: "level3",
            title: "Level 3 · Office Lobby",
            subtitle: "Workplace introduction",
            envType: "intro",
            envIndex: 3,
            bgImage: "assets/images/Scene 3/CAM_20261123095922_0068_D.JPG",
            initialPitch: -1,
            initialYaw: 314,
            sphereYaw: 155,
            hotspots: [
                {
                    // Step 1 (68_D) → Follow the arrow → step 2 (85_D)
                    id: "level3_follow_2",
                    type: "portal",
                    icon: "arrow",
                    label: "1 → 2 Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -7,
                    yaw: 318,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 3/CAM_20261123101447_0085_D.JPG",
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 53,
                    arriveLevel3Step: 2
                },
                {
                    // Step 2 (85_D) → Follow the arrow → step 3 (81_D Leadership)
                    id: "level3_follow_3",
                    type: "portal",
                    icon: "arrow",
                    label: "2 → 3 Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -16,
                    yaw: 56,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 3/CAM_20261123100916_0081_D.JPG",
                    sphereYaw: 0,
                    lookPitch: -2,
                    lookYaw: 294,
                    arriveLevel3Step: 3
                },
                {
                    // Step 3 (81_D) — Our Leadership Team
                    id: "level3_leadership",
                    type: "modal",
                    icon: "monitor",
                    promptIcon: "leadership",
                    hideLabel: true,
                    label: "3 Our Leadership Team",
                    prompt: "Our Leadership Team",
                    pitch: -5,
                    yaw: 292,
                    playOffsetY: 0,
                    promptWidth: 200,
                    playOnWhite: true,
                    outlineHit: true,
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 0
                },
                {
                    // Step 3 → Follow the arrow → step 4 (85_D) — after ≥3 leaders
                    id: "level3_follow_4",
                    type: "portal",
                    icon: "arrow",
                    label: "3 → 4 Follow the arrow",
                    prompt: "Follow the arrow",
                    pitch: -14,
                    yaw: 230,
                    arrowYaw: 0,
                    promptOffsetY: 0,
                    arrowScale: 1,
                    stayInScene: true,
                    transitionImage: "assets/images/Scene 3/CAM_20261123101447_0085_D.JPG",
                    sphereYaw: 0,
                    lookPitch: -3,
                    lookYaw: 184,
                    lookFov: 70,
                    arriveLevel3Step: 4
                },
                {
                    // Step 4 (85_D Toward HR) — same HR Services “Tap to explore” hub (no separate 91_D screen)
                    id: "level3_hr_services",
                    type: "modal",
                    icon: "hrPill",
                    promptIcon: "hr",
                    hrHub: true,
                    // Stick to pitch/yaw on the 360 (planar wall pin — size from Scale/Distance)
                    glue: true,
                    hideLabel: true,
                    label: "4 HR Services",
                    prompt: "HR Services",
                    promptSub: "Tap to explore",
                    pitch: -4,
                    yaw: 154,
                    scale: 0.89,
                    radius: 354,
                    // Wall-stick pivot: center = middle of main button; Rot X/Y/Z around it
                    hrPivot: "center",
                    rotX: 0,
                    rotY: -20,
                    rotZ: 0,
                    hrSpacing: 10,
                    hrLinkSpacing: 13,
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 0,
                    rot: -20,
                },
                {
                    // Same step 4 · 85_D — unlocks after HR (replaces follow-the-arrow)
                    id: "level3_next_steps",
                    type: "modal",
                    icon: "monitor",
                    hideLabel: true,
                    label: "4 Your Next Steps",
                    prompt: "Your Next Steps — tap to explore",
                    pitch: -9,
                    yaw: 6,
                    playOffsetY: 0,
                    promptWidth: 240,
                    playOnWhite: true,
                    outlineHit: true,
                    sphereYaw: 0,
                    lookPitch: 0,
                    lookYaw: 0
                }
            ]
        },
        "riyadh_hq": {
            id: "riyadh_hq",
            title: "Riyadh Headquarters",
            subtitle: "Arrival & Welcome",
            envIndex: 1,
            bgImage: "assets/images/image4.jpeg",
            initialPitch: -2,
            initialYaw: 0,
            cardText: "Arrival & Welcome\nRiyadh HQ",
            // Glue image onto the TV / screen in the 360 — pin all 4 corners (DEV)
            screenOverlays: [
                {
                    id: "who_we_are_tv",
                    image: "assets/images/modal_who_we_are.jpg",
                    radius: 480,
                    corners: {
                        tl: { pitch: 12, yaw: 0 },
                        tr: { pitch: 12, yaw: 14 },
                        br: { pitch: 2, yaw: 14 },
                        bl: { pitch: 2, yaw: 0 }
                    }
                }
            ],
            hotspots: [
                {
                    id: "video_welcome",
                    type: "portal",
                    icon: "arrow",
                    label: "CEO Welcome",
                    prompt: "Follow the arrow to view the CEO message",
                    pitch: -2,
                    yaw: 0,
                    arrowYaw: 0,
                    promptOffsetY: 6,
                    arrowScale: 0.7,
                    modalId: "modal_video_welcome"
                },
                {
                    id: "who_we_are",
                    type: "modal",
                    icon: "info",
                    label: "Who We Are",
                    pitch: 7,
                    yaw: 7,
                    modalId: "modal_who_we_are"
                },
                {
                    id: "reception_desk",
                    type: "info",
                    icon: "building",
                    label: "Corporate Reception",
                    pitch: -6,
                    yaw: -28,
                    title: "Corporate Reception",
                    text: "Welcome to Tabuk Pharmaceuticals Headquarters in Riyadh. From this central hub, Tabuk coordinates strategic operations, healthcare partnerships, and regulatory leadership across the MENA region.",
                    bullets: ["Founded in Riyadh (1994)", "Headquarters & Regional Leadership", "Serving 17+ MENA Countries"]
                },
                {
                    id: "nav_to_elevator",
                    type: "portal",
                    icon: "arrow",
                    label: "Enter Corridor & Lift",
                    pitch: -20,
                    yaw: 18,
                    targetScene: "riyadh_elevator"
                }
            ]
        },
        "riyadh_elevator": {
            id: "riyadh_elevator",
            title: "Vision & Values Hub",
            subtitle: "Riyadh Foyer & Elevator",
            envIndex: 1,
            bgImage: "assets/images/scene1_elevator_values.jpg",
            initialPitch: -4,
            initialYaw: 76,
            sphereYaw: 0,
            cardText: "Next stop: The Dammam Plant.\nLet’s see where Tabuk’s medicines are made.",
            // Level 2 onward (Dammam / quizzes) removed from active path
            hotspots: []
        },
        "dammam_reception": {
            id: "dammam_reception",
            title: "Dammam Manufacturing Plant",
            subtitle: "Work in Action",
            envIndex: 2,
            bgImage: "assets/images/scene2_dammam_reception.jpg",
            initialPitch: -1,
            initialYaw: 0,
            cardText: "Work in Action\nDammam Plant",
            // Level 2 drop — reception area with 3D guide + name only
            hotspots: [
                // Hidden for now — 3D site guide avatar
                // {
                //     id: "dammam_guide",
                //     type: "avatar",
                //     model: "assets/models/welcome_guide.glb?v=6",
                //     image: "assets/images/welcome_tip_avatar.png?v=4",
                //     label: "Site Guide",
                //     pitch: -22,
                //     yaw: 8,
                //     interactive: false,
                //     radius: 280,
                //     offsetY: 3,
                //     worldHeight: 128,
                //     worldWidth: 20,
                //     modelScale: 0.89,
                //     worldRotX: 0,
                //     worldRot: 0,
                //     worldRotZ: 0
                // },
                // {
                //     id: "dammam_guide_name",
                //     type: "nametag",
                //     label: "Tariq",
                //     pitch: -12,
                //     yaw: 10,
                //     rot: 0,
                //     interactive: false
                // }
            ]
        },
        "dammam_lab": {
            id: "dammam_lab",
            title: "QC & Formulation Laboratory",
            subtitle: "Research & Manufacturing Standards",
            envIndex: 2,
            bgImage: "assets/images/scene2_dammam_lab.jpg",
            initialPitch: -5,
            initialYaw: 0,
            cardText: "Quality Control & Formulation\nModern Analytical Labs",
            hotspots: [
                {
                    id: "scale_sites_monitor",
                    type: "modal",
                    icon: "globe",
                    label: "Scale & Sites Network",
                    pitch: 12,
                    yaw: -28,
                    modalId: "modal_scale_sites"
                },
                {
                    id: "quality_microscope",
                    type: "info",
                    icon: "check",
                    label: "Quality & Compliance",
                    pitch: 6,
                    yaw: 15,
                    title: "Quality Assurance & Standards",
                    text: "Every batch of raw material and finished medicine undergoes multi-stage chromatographic, microbiological, and stability testing ensuring 100% compliance with SFDA and international regulatory guidelines.",
                    bullets: ["Chromatographic testing", "Microbiological assays", "100% SFDA compliance"]
                },
                {
                    id: "meds_packaging",
                    type: "info",
                    icon: "dropper",
                    label: "Formulation Portfolio",
                    pitch: -3,
                    yaw: 52,
                    title: "Medicine Portfolio & Formulation",
                    text: "Tabuk manufactures essential therapies spanning cardiology, anti-infectives, neurology, gastroenterology, and pain management for millions of patients across 17+ countries.",
                    bullets: ["Cardiology & Neurology", "Anti-infectives & Antibiotics", "Gastroenterology & Pain Care"]
                },
                {
                    id: "nav_to_tabuk_plant",
                    type: "portal",
                    icon: "arrow",
                    label: "Proceed to Tabuk Campus",
                    pitch: -20,
                    yaw: 0,
                    targetScene: "tabuk_plant"
                }
            ]
        },
        "tabuk_plant": {
            id: "tabuk_plant",
            title: "Tabuk Campus & Facilities",
            subtitle: "People, Leadership & Next Steps",
            envIndex: 3,
            bgImage: "assets/images/scene3_tabuk_plant.jpg",
            initialPitch: -2,
            initialYaw: 0,
            cardText: "People, Leadership & Next Steps\nTabuk Plant",
            hotspots: [
                {
                    id: "tabuk_campus_info",
                    type: "info",
                    icon: "factory",
                    label: "Flagship Manufacturing Site",
                    pitch: 4,
                    yaw: -2,
                    title: "Flagship Tabuk Campus",
                    text: "Located in Tabuk, this facility forms the bedrock of Tabuk's industrial manufacturing. It houses high-volume production, research facilities, and sustainable green initiatives supporting Saudi Vision 2030.",
                    bullets: ["Flagship manufacturing campus", "High-volume solids & liquids", "Saudi Vision 2030 alignment"]
                },
                {
                    id: "great_place_work",
                    type: "info",
                    icon: "award",
                    label: "Great Place to Work",
                    pitch: -12,
                    yaw: -15,
                    title: "Great Place to Work® Certified",
                    text: "Tabuk Pharmaceuticals is proudly certified as a 'Great Place To Work', fostering an inclusive, empowering environment for over 2,400 professionals across the MENA region.",
                    bullets: ["Certified employer of choice", "2,400+ talented professionals", "Continuous career development"]
                },
                {
                    id: "nav_to_boardroom",
                    type: "portal",
                    icon: "arrow",
                    label: "Enter Executive Boardroom",
                    pitch: -14,
                    yaw: 28,
                    targetScene: "tabuk_boardroom"
                }
            ]
        },
        "tabuk_boardroom": {
            id: "tabuk_boardroom",
            title: "Executive Boardroom",
            subtitle: "Leadership & Strategic Vision",
            envIndex: 3,
            bgImage: "assets/images/scene3_tabuk_boardroom.jpg",
            initialPitch: 0,
            initialYaw: 0,
            cardText: "Strategic Leadership\nExecutive Suite",
            hotspots: [
                {
                    id: "leadership_team",
                    type: "modal",
                    icon: "users",
                    label: "Our Leadership Team",
                    pitch: 5,
                    yaw: 0,
                    modalId: "modal_leadership"
                },
                {
                    id: "nav_to_assessment",
                    type: "portal",
                    icon: "arrow",
                    label: "Proceed to Induction Assessment",
                    pitch: -15,
                    yaw: 0,
                    targetScene: "assessment_hub"
                }
            ]
        },
        "assessment_hub": {
            id: "assessment_hub",
            title: "Knowledge Assessment",
            subtitle: "Induction Evaluation Hub",
            envIndex: 4,
            bgImage: "assets/images/scene4_summary.jpg",
            initialPitch: 0,
            initialYaw: 0,
            cardText: "Induction Assessment\nKnowledge Check",
            isAssessment: true,
            hotspots: []
        },
        "completion": {
            id: "completion",
            title: "Induction Complete",
            subtitle: "Welcome to Tabuk Pharmaceuticals",
            envIndex: 4,
            bgImage: "assets/images/scene4_completion.jpg",
            initialPitch: 0,
            initialYaw: 0,
            cardText: "Welcome to the Team\nTabuk Pharmaceuticals",
            isCompletion: true,
            hotspots: []
        }
    },

    modals: {
        "modal_who_we_are": {
            title: "WHO WE ARE",
            image: "assets/images/modal_who_we_are.jpg"
        },
        "modal_values": {
            title: "OUR CORE VALUES",
            subtitle: "The Iceberg Model: What Drives the One Tabuk Team",
            values: [
                {
                    name: "INTEGRITY",
                    icon: "⚖️",
                    desc: "Upholding uncompromising ethical standards, clinical transparency, and scientific honesty."
                },
                {
                    name: "RESPECT FOR PEOPLE",
                    icon: "🤝",
                    desc: "Valuing our 2,400+ diverse colleagues, listening actively, and treating all patients with empathy."
                },
                {
                    name: "RESULTS",
                    icon: "📋",
                    desc: "Executing with urgency and holding ourselves accountable to the highest milestones."
                },
                {
                    name: "STAKEHOLDER CENTRIC",
                    icon: "🎯",
                    desc: "Placing patients, healthcare providers, communities, and regulators at the center."
                }
            ]
        },
        "modal_scale_sites": {
            title: "Scale & Sites"
        },
        "modal_leadership": {
            title: "Our Leadership Team"
        }
    },

    assessment: [
        {
            id: "q1",
            question: "In what year was Tabuk Pharmaceuticals founded in Riyadh, Saudi Arabia?",
            options: [
                "1994",
                "2002",
                "1985",
                "2010"
            ],
            correctIndex: 0,
            feedback: "Correct! Tabuk Pharmaceuticals was founded in 1994 with a vision to create a national pharmaceutical champion in KSA."
        },
        {
            id: "q2",
            question: "How many manufacturing facilities make up Tabuk's regional production network across MENA?",
            options: [
                "2 facilities (Riyadh and Jeddah)",
                "4 facilities (Tabuk, Dammam, Algeria, Sudan)",
                "6 facilities across Europe",
                "1 single facility in Tabuk"
            ],
            correctIndex: 1,
            feedback: "Correct! Tabuk's manufacturing footprint spans 4 key production sites: Tabuk, Dammam, Algeria, and Sudan."
        },
        {
            id: "q3",
            question: "Which of the following is NOT one of Tabuk's core values under the 'One Tabuk Team' framework?",
            options: [
                "Integrity",
                "Respect for People",
                "Immediate Short-term Profits",
                "Stakeholder Centric"
            ],
            correctIndex: 2,
            feedback: "Correct! Tabuk's 4 core values are Integrity, Respect for People, Results, and Stakeholder Centric."
        },
        {
            id: "q4",
            question: "Who serves as the Chief Executive Officer (CEO) of Tabuk Pharmaceuticals?",
            options: [
                "Ismail Shehada",
                "Dr. Khalid Al-Faisal",
                "Tariq Mansoor",
                "Fahad Al-Rasheed"
            ],
            correctIndex: 0,
            feedback: "Correct! Ismail Shehada leads Tabuk Pharmaceuticals as Chief Executive Officer."
        }
    ]
};
