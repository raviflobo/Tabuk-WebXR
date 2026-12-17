/**
 * Shared corner-pin helpers for HTML panels warped onto the 360 sphere.
 * Used by Who We Are standee and VMV poster panel.
 */
(function () {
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

    /** Screen-space quad must stay convex — otherwise CSS matrix3d folds into a ghost/mirror copy. */
    function isConvexQuad(tl, tr, br, bl) {
        const pts = [tl, tr, br, bl];
        let sign = 0;
        for (let i = 0; i < 4; i += 1) {
            const a = pts[i];
            const b = pts[(i + 1) % 4];
            const c = pts[(i + 2) % 4];
            const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
            if (Math.abs(cross) < 1e-4) continue;
            const s = cross > 0 ? 1 : -1;
            if (!sign) sign = s;
            else if (sign !== s) return false;
        }
        return sign !== 0;
    }

    /** Reject warps where the vanishing line crosses the panel (classic mirrored double). */
    function perspectiveSafe(h8, w, h) {
        const samples = [
            [0, 0], [w, 0], [w, h], [0, h],
            [w * 0.5, h * 0.5],
            [w * 0.25, h * 0.25], [w * 0.75, h * 0.25],
            [w * 0.25, h * 0.75], [w * 0.75, h * 0.75]
        ];
        let sign = 0;
        for (let i = 0; i < samples.length; i += 1) {
            const wPersp = h8[6] * samples[i][0] + h8[7] * samples[i][1] + 1;
            if (Math.abs(wPersp) < 0.05) return false;
            const s = wPersp > 0 ? 1 : -1;
            if (!sign) sign = s;
            else if (sign !== s) return false;
        }
        return true;
    }

    /**
     * CSS matrix3d mapping a W×H rectangle → 4 destination screen points (tl,tr,br,bl).
     * From Frank Lin / general homography → CSS matrix3d.
     * Returns null when the warp would fold (extra mirrored fragment).
     */
    function matrix3dFromCorners(w, h, tl, tr, br, bl) {
        if (!tl || !tr || !br || !bl) return null;
        if (!isConvexQuad(tl, tr, br, bl)) return null;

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
        if (!perspectiveSafe(h8, w, h)) return null;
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

    /**
     * Project 4 pitch/yaw pins as a single plane → screen pixels.
     * Keeps points planar in 3D (does not re-spherize), so CSS matrix3d
     * cannot fold into a mirrored “extra” panel.
     */
    function planarScreenCorners(viewer, corners, radius) {
        if (!viewer || !window.THREE || !corners || !viewer.camera || !viewer.renderer) {
            return null;
        }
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
        if (normal.lengthSq() < 1e-8) return null;

        const width = viewer.renderer.domElement.clientWidth;
        const height = viewer.renderer.domElement.clientHeight;
        const out = {};
        for (let i = 0; i < 4; i += 1) {
            const v = vecs[i];
            const toPoint = new THREE.Vector3().subVectors(v, center);
            const planar = v.clone().sub(normal.clone().multiplyScalar(toPoint.dot(normal)));
            const ndc = planar.clone().project(viewer.camera);
            out[order[i]] = {
                x: (ndc.x * 0.5 + 0.5) * width,
                y: (-(ndc.y * 0.5) + 0.5) * height,
                visible: ndc.z <= 1
            };
        }
        return out;
    }

    function _cornersToVecs(viewer, corners, radius) {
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
        return { THREE, order, vecs, center };
    }

    function _vecsToCorners(THREE, order, vecs, center, q) {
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

    /** Apply in-plane rot around plane normal through center. */
    function applyRot(viewer, corners, rotDeg, radius) {
        if (!viewer || !window.THREE || !Math.abs(rotDeg)) return corners;
        const { THREE, order, vecs, center } = _cornersToVecs(viewer, corners, radius);
        const edgeA = new THREE.Vector3().subVectors(vecs[1], vecs[0]);
        const edgeB = new THREE.Vector3().subVectors(vecs[3], vecs[0]);
        const normal = new THREE.Vector3().crossVectors(edgeA, edgeB).normalize();
        if (normal.lengthSq() < 1e-8) return corners;
        const q = new THREE.Quaternion().setFromAxisAngle(normal, THREE.MathUtils.degToRad(rotDeg));
        return _vecsToCorners(THREE, order, vecs, center, q);
    }

    function _resolvePivot(viewer, corners, radius, centerPitchYaw) {
        const packed = _cornersToVecs(viewer, corners, radius);
        let pivot = packed.center;
        if (centerPitchYaw
            && Number.isFinite(centerPitchYaw.pitch)
            && Number.isFinite(centerPitchYaw.yaw)) {
            const scale = (radius || 370) / 500;
            pivot = viewer.coordsToVector3(centerPitchYaw.pitch, centerPitchYaw.yaw)
                .multiplyScalar(scale);
        }
        return { ...packed, pivot };
    }

    /**
     * Spin around world axis through pivot.
     * axis: 'x' | 'y' | 'z'  — rotation gizmo axes.
     * Optional centerPitchYaw locks pivot (e.g. main HR button).
     */
    function applyRotAxis(viewer, corners, rotDeg, radius, axis, centerPitchYaw) {
        if (!viewer || !window.THREE || !Math.abs(rotDeg)) return corners;
        const ax = String(axis || 'y').toLowerCase();
        const { THREE, order, vecs, pivot } = _resolvePivot(
            viewer, corners, radius, centerPitchYaw
        );
        const dir = ax === 'x'
            ? new THREE.Vector3(1, 0, 0)
            : ax === 'z'
                ? new THREE.Vector3(0, 0, 1)
                : new THREE.Vector3(0, 1, 0);
        const q = new THREE.Quaternion().setFromAxisAngle(
            dir,
            THREE.MathUtils.degToRad(rotDeg)
        );
        return _vecsToCorners(THREE, order, vecs, pivot, q);
    }

    function applyRotX(viewer, corners, rotDeg, radius, centerPitchYaw) {
        return applyRotAxis(viewer, corners, rotDeg, radius, 'x', centerPitchYaw);
    }

    function applyRotY(viewer, corners, rotDeg, radius, centerPitchYaw) {
        return applyRotAxis(viewer, corners, rotDeg, radius, 'y', centerPitchYaw);
    }

    function applyRotZ(viewer, corners, rotDeg, radius, centerPitchYaw) {
        return applyRotAxis(viewer, corners, rotDeg, radius, 'z', centerPitchYaw);
    }

    window.HtmlCornerPin = {
        solve,
        matrix3dFromCorners,
        isConvexQuad,
        planarScreenCorners,
        effectiveCorners,
        applyRot,
        applyRotAxis,
        applyRotX,
        applyRotY,
        applyRotZ
    };
})();
