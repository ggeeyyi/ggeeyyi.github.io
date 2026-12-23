'use strict';
// Kerr null geodesics for the "Follow a single ray" study. G = c = M = 1, lengths in M = GM/c².
// Same separated form as the production CUDA solver: Mino time λ, u = 1/r, μ = cos θ,
//   (u')² = 1 + (a²−ξ²−η)u² + 2[(ξ−a)²+η]u³ − a²η u⁴        u'' = U'(u)/2
//   (μ')² = η + (a²−ξ²−η)μ² − a²μ⁴                           μ'' = M'(μ)/2
//   φ'    = −[ ξ/(1−μ²) + a u (2 − aξu)/(1 − 2u + a²u²) ]     (traced backwards from the camera)
// integrated in double precision with adaptive Dormand–Prince 5(4). With a = 0 this is the
// Schwarzschild model of the film, b² = ξ² + η. No DOM access; also loadable from Node for tests.
(function (root) {
  const {sqrt, cos, sin, acos, cbrt, abs, min, max, PI} = Math;
  const CAMERA_R = 61.011060891902375, CAMERA_INCLINATION = Math.asin(0.11707502288200473) * 180 / PI;   // opening shot, frame 108
  const DISK_OUT = 23.2;                                  // outer edge of the film's disk
  const VIEW_R = 14;                                      // radius handed to the 3D scene

  const horizon = a => 1 + sqrt(1 - a * a);
  const photonOrbit = (a, sense = 1) => 2 * (1 + cos(2 / 3 * acos(-sense * a)));
  function isco(a, sense = 1) {
    const z1 = 1 + cbrt(1 - a * a) * (cbrt(1 + a) + cbrt(1 - a));
    const z2 = sqrt(3 * a * a + z1 * z1);
    return 3 + z2 - sense * sqrt((3 - z1) * (3 + z1 + 2 * z2));
  }
  // Prograde circular gas at radius r seen by the camera: g = ν_obs / ν_emit.
  function gasShift(a, r, xi, gcam) {
    const s = r * sqrt(r), omega = 1 / (s + a);
    const ut = (1 + a / s) / sqrt(1 - 3 / r + 2 * a / s);
    return {omega, ut, g: gcam / (ut * (1 - omega * xi))};
  }
  const hermite = (t, p0, m0, p1, m1) => {
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * p1 + (t3 - t2) * m1;
  };

  // o = {a, b, v}: spin, aim offset b in M (b = r sin ψ / √(1 − 2/r) for the static camera) and
  // the screen angle v in radians, 0 = above the hole, negative = the prograde (left) side.
  function trace(o) {
    const a = o.a, a2 = a * a, quick = !!o.quick;
    // The disk's physical size is fixed during the mass study. Integrate in
    // the current GM/c², then draw in the opening shot's reference units.
    const mass = o.mass ?? 1, diskOut = DISK_OUT / mass;
    const r0 = o.r ?? (CAMERA_R / mass), inc = (o.inclination ?? CAMERA_INCLINATION) * PI / 180;
    const mu0 = sin(inc), s2 = 1 - mu0 * mu0, st = sqrt(s2);
    const Sig = r0 * r0 + a2 * mu0 * mu0, Del = r0 * r0 - 2 * r0 + a2, gtt = 1 - 2 * r0 / Sig, sg = sqrt(gtt);
    const sp = min(.999, o.b * sqrt(1 - 2 / r0) / r0), cp = sqrt(1 - sp * sp);
    const dr = -cp, dt = -sp * cos(o.v), dp = sp * sin(o.v);     // on the triad (e_r, e_θ, e_φ)
    const xi = (-2 * a * r0 * s2 / Sig - dp * sqrt(Del) * st) / gtt;
    const pth = -sqrt(Sig) * dt / sg;
    const eta = pth * pth + mu0 * mu0 * (xi * xi / s2 - a2);
    const A2 = a2 - xi * xi - eta, A3 = (xi - a) * (xi - a) + eta, A4 = a2 * eta;
    const rhs = (y, f) => {
      const u = y[0], m = y[2];
      f[0] = y[1];
      f[1] = u * (A2 + u * (3 * A3 - 2 * A4 * u));
      f[2] = y[3];
      f[3] = m * (A2 - 2 * a2 * m * m);
      f[4] = -(xi / max(1 - m * m, 1e-300) + a * u * (2 - a * xi * u) / (1 - 2 * u + a2 * u * u));
      return f;
    };
    const N = 5, k2 = [], k3 = [], k4 = [], k5 = [], k6 = [], t = [], err = [];
    function step(y, k1, h, yn, k7) {
      for (let i = 0; i < N; i++) t[i] = y[i] + h * .2 * k1[i];
      rhs(t, k2);
      for (let i = 0; i < N; i++) t[i] = y[i] + h * (.075 * k1[i] + .225 * k2[i]);
      rhs(t, k3);
      for (let i = 0; i < N; i++) t[i] = y[i] + h * (44 / 45 * k1[i] - 56 / 15 * k2[i] + 32 / 9 * k3[i]);
      rhs(t, k4);
      for (let i = 0; i < N; i++) t[i] = y[i] + h * (19372 / 6561 * k1[i] - 25360 / 2187 * k2[i] + 64448 / 6561 * k3[i] - 212 / 729 * k4[i]);
      rhs(t, k5);
      for (let i = 0; i < N; i++) t[i] = y[i] + h * (9017 / 3168 * k1[i] - 355 / 33 * k2[i] + 46732 / 5247 * k3[i] + 49 / 176 * k4[i] - 5103 / 18656 * k5[i]);
      rhs(t, k6);
      for (let i = 0; i < N; i++) yn[i] = y[i] + h * (35 / 384 * k1[i] + 500 / 1113 * k3[i] + 125 / 192 * k4[i] - 2187 / 6784 * k5[i] + 11 / 84 * k6[i]);
      rhs(yn, k7);
      for (let i = 0; i < N; i++) err[i] = h * (71 / 57600 * k1[i] - 71 / 16695 * k3[i] + 71 / 1920 * k4[i] - 17253 / 339200 * k5[i] + 22 / 525 * k6[i] - k7[i] / 40);
    }
    const u0 = 1 / r0, tol = quick ? 1e-9 : 1e-10;
    const rH = horizon(a), uStop = 1 / (rH + min(.04, .5 * (photonOrbit(a) - rH))), uOut = 1 / (diskOut + 3);
    const rIn = isco(a) / mass, gcam = 1 / sg;
    let y = [u0, -u0 * u0 * sqrt(Sig * Del) * dr / sg, mu0, -st * sqrt(Sig) * dt / sg, 0];
    let k1 = rhs(y, []), yn = [], k7 = [];
    let h = .02 / (abs(y[1]) / u0 + sqrt(abs(A2) + 1));
    let fate = 'critical', sweep = 0, uMax = u0, hit = null, steps = 0;
    const pts = [], crossings = [];
    const place = (u, m, phi) => {
      const r = 1 / u, s = sqrt(max(0, 1 - m * m));
      pts.push([r * s * cos(phi), r * s * sin(phi), r * m, r]);
    };
    if (!quick) place(y[0], y[2], y[4]);
    // At high spin, some near-critical rays need many turns to reach the stop surface.
    const maxSteps = quick ? 30000 : 18000, maxSweep = quick ? 1e9 : o.atLimit ? 5.5 * PI : 120 * PI;
    while (steps < maxSteps && sweep < maxSweep) {
      const om = max(1 - y[2] * y[2], 1e-12);
      const rate = sqrt(k1[2] * k1[2] / om + om * k1[4] * k1[4]);   // angle swept per unit Mino time
      if (!quick) h = min(h, .045 / max(rate, 1e-9), .07 * y[0] / max(abs(k1[0]), 1e-12));
      step(y, k1, h, yn, k7);
      let e = abs(err[0]) / (tol * max(abs(yn[0]), 1e-3));
      e = max(e, abs(err[1]) / (tol * max(abs(yn[1]), 1e-3)), abs(err[2]) / tol,
        abs(err[3]) / (tol * max(abs(yn[3]), 1)), abs(err[4]) / tol);
      if (!(e <= 1) && h > 1e-9) { h *= max(.2, .9 * e ** -.2); continue; }
      steps++;
      const captured = yn[0] >= uStop, escaped = yn[1] < 0 && yn[0] <= uOut;
      // Stop exactly on the capture radius or on the outer boundary.
      let part = 1;
      if (captured) part = (uStop - y[0]) / (yn[0] - y[0]);
      else if (escaped && y[0] > uOut) part = (y[0] - uOut) / (y[0] - yn[0]);
      const at = s => [
        hermite(s, y[0], h * y[1], yn[0], h * yn[1]),
        hermite(s, y[2], h * y[3], yn[2], h * yn[3]),
        hermite(s, y[4], h * k1[4], yn[4], h * k7[4])];
      if (!quick) {
        const end = part < 1 ? at(part) : [yn[0], yn[2], yn[4]];
        if (y[2] * end[1] < 0 || (end[1] === 0 && y[2] !== 0)) {    // equatorial crossing
          let lo = 0, hi = part;
          for (let i = 0; i < 44; i++) {
            const mid = (lo + hi) / 2;
            if (y[2] * at(mid)[1] > 0) lo = mid; else hi = mid;
          }
          const [uc, , pc] = at((lo + hi) / 2), rc = 1 / uc;
          const cross = {r: rc, phi: pc, pos: [rc * cos(pc), rc * sin(pc), 0], lit: rc >= rIn && rc <= diskOut};
          if (cross.lit) Object.assign(cross, gasShift(a, rc, xi, gcam));
          crossings.push(cross);
          pts.push([cross.pos[0], cross.pos[1], 0, rc]);
          if (cross.lit && !hit) hit = cross;
        }
        place(end[0], end[1], end[2]);
        sweep += rate * h * part;
      }
      uMax = max(uMax, min(yn[0], uStop));
      if (captured) { fate = 'capture'; break; }
      if (escaped) { fate = 'escape'; break; }
      const grow = e > 1e-10 ? min(5, max(.2, .9 * e ** -.2)) : 5;
      [y, yn] = [yn, y]; [k1, k7] = [k7, k1];
      h *= grow;
    }
    const result = {fate, xi, eta, gcam, hit, crossings, rMin: 1 / uMax, turns: sweep / (2 * PI), steps,
      a, b: o.b, v: o.v, isco: rIn, horizon: horizon(a)};
    if (quick) return result;
    // Hand over the part inside the scene, extended when the lit crossing lies further out.
    const R = max(VIEW_R / mass, hit ? min(hit.r + 1.2, diskOut + 2.5) : 0);
    const cut = (p, q) => {
      const f = (R - p[3]) / (q[3] - p[3]);
      return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
    };
    let first = 0, last = pts.length - 1;
    while (first < last && pts[first][3] > R) first++;
    while (last > first && pts[last][3] > R) last--;
    const points = [];
    if (first > 0) points.push(cut(pts[first - 1], pts[first]));
    for (let i = first; i <= last; i++) points.push([pts[i][0], pts[i][1], pts[i][2]]);
    if (last < pts.length - 1) points.push(cut(pts[last + 1], pts[last]));
    result.points = points;
    return result;
  }

  // Aim offset that separates capture from escape for this spin and screen angle.
  function criticalAim(a, v, inclination = CAMERA_INCLINATION) {
    let lo = .05, hi = 14;
    for (let i = 0; i < 46; i++) {
      const mid = (lo + hi) / 2;
      if (trace({a, b: mid, v, inclination, quick: true}).fate === 'capture') lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  const api = {trace, criticalAim, isco, horizon, photonOrbit, gasShift, CAMERA_R, CAMERA_INCLINATION, DISK_OUT, VIEW_R};
  root.Kerr = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis === 'object' ? globalThis : this);
