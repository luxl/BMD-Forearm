import { vec2, vec3 } from "gl-matrix";

export class Curve {
  type = "Curve";
  arcLengthDivisions = 200;
  cacheArcLengths: number[] = [];
  needsUpdate = false;
  getPoint = function (t: number, optionalTarget?: vec2) {
    // console.warn("THREE.Curve: .getPoint() not implemented.");
    return vec2.create();
  };
  getPointAt = (u: number, optionalTarget?: vec2) => {
    const t = this.getUtoTmapping(u);
    return this.getPoint(t, optionalTarget);
  };
  getPoints = (divisions?: number) => {
    if (divisions === undefined) divisions = 5;

    const points: vec2[] = [];

    for (let d = 0; d <= divisions; d++) {
      points.push(this.getPoint(d / divisions));
    }

    return points;
  };
  getSpacedPoints = (divisions?: number) => {
    if (divisions === undefined) divisions = 5;

    const points = [];

    for (let d = 0; d <= divisions; d++) {
      points.push(this.getPointAt(d / divisions));
    }

    return points;
  };
  getLengths = (divisions?: number) => {
    if (divisions === undefined) divisions = this.arcLengthDivisions;

    if (
      this.cacheArcLengths &&
      this.cacheArcLengths.length === divisions + 1 &&
      !this.needsUpdate
    ) {
      return this.cacheArcLengths;
    }

    this.needsUpdate = false;

    const cache = [];
    let current = this.getPoint(0);
    let last = this.getPoint(0);
    let sum = 0;

    cache.push(0);

    for (let p = 1; p <= divisions; p++) {
      current = this.getPoint(p / divisions);
      sum += vec2.distance(last, current);
      cache.push(sum);
      last = current;
    }

    this.cacheArcLengths = cache;

    return cache; // { sums: cache, sum: sum }; Sum is in the last element.
  };
  getUtoTmapping = (u: number, distance?: number) => {
    const arcLengths = this.getLengths();

    let i = 0,
      il = arcLengths.length;

    let targetArcLength; // The targeted u distance value to get

    if (distance) {
      targetArcLength = distance;
    } else {
      targetArcLength = u * arcLengths[il - 1]!;
    }

    // binary search for the index with largest value smaller than target u distance

    let low = 0,
      high = il - 1,
      comparison;

    while (low <= high) {
      i = Math.floor(low + (high - low) / 2); // less likely to overflow, though probably not issue here, JS doesn't really have integers, all numbers are floats

      comparison = arcLengths[i]! - targetArcLength;

      if (comparison < 0) {
        low = i + 1;
      } else if (comparison > 0) {
        high = i - 1;
      } else {
        high = i;
        break;

        // DONE
      }
    }

    i = high;

    if (arcLengths[i] === targetArcLength) {
      return i / (il - 1);
    }

    // we could get finer grain at lengths, or use simple interpolation between two points

    const lengthBefore = arcLengths[i];
    const lengthAfter = arcLengths[i + 1];

    const segmentLength = lengthAfter! - lengthBefore!;

    // determine where we are between the 'before' and 'after' points

    const segmentFraction = (targetArcLength - lengthBefore!) / segmentLength;

    // add that fractional amount to t

    const t = (i + segmentFraction) / (il - 1);

    return t;
  };
  getTangent = (t: number, optionalTarget?: vec2) => {
    const delta = 0.0001;
    let t1 = t - delta;
    let t2 = t + delta;

    // Capping in case of danger

    if (t1 < 0) t1 = 0;
    if (t2 > 1) t2 = 1;

    const pt1 = this.getPoint(t1);
    const pt2 = this.getPoint(t2);

    let tangent = optionalTarget ? optionalTarget : vec2.create();

    vec2.sub(tangent, pt2, pt1);
    vec2.normalize(tangent, tangent);

    return tangent;
  };
  getTangentAt = (u: number, optionalTarget?: vec2) => {
    const t = this.getUtoTmapping(u);
    return this.getTangent(t, optionalTarget);
  };
}
export class Curve3 {
  type = "Curve";
  arcLengthDivisions = 200;
  cacheArcLengths: number[] = [];
  needsUpdate = false;
  getPoint = function (t: number, optionalTarget?: vec3) {
    // console.warn("THREE.Curve: .getPoint() not implemented.");
    return vec3.create();
  };
  getPointAt = (u: number, optionalTarget?: vec3) => {
    const t = this.getUtoTmapping(u);
    return this.getPoint(t, optionalTarget);
  };
  getPoints = (divisions?: number) => {
    if (divisions === undefined) divisions = 5;

    const points: vec3[] = [];

    for (let d = 0; d <= divisions; d++) {
      points.push(this.getPoint(d / divisions));
    }

    return points;
  };
  getSpacedPoints = (divisions?: number) => {
    if (divisions === undefined) divisions = 5;

    const points = [];

    for (let d = 0; d <= divisions; d++) {
      points.push(this.getPointAt(d / divisions));
    }

    return points;
  };
  getLengths = (divisions?: number) => {
    if (divisions === undefined) divisions = this.arcLengthDivisions;

    if (
      this.cacheArcLengths &&
      this.cacheArcLengths.length === divisions + 1 &&
      !this.needsUpdate
    ) {
      return this.cacheArcLengths;
    }

    this.needsUpdate = false;

    const cache = [];
    let current = this.getPoint(0);
    let last = this.getPoint(0);
    let sum = 0;

    cache.push(0);

    for (let p = 1; p <= divisions; p++) {
      current = this.getPoint(p / divisions);
      sum += vec3.distance(last, current);
      cache.push(sum);
      last = current;
    }

    this.cacheArcLengths = cache;

    return cache; // { sums: cache, sum: sum }; Sum is in the last element.
  };
  getUtoTmapping = (u: number, distance?: number) => {
    const arcLengths = this.getLengths();

    let i = 0,
      il = arcLengths.length;

    let targetArcLength; // The targeted u distance value to get

    if (distance) {
      targetArcLength = distance;
    } else {
      targetArcLength = u * arcLengths[il - 1]!;
    }

    // binary search for the index with largest value smaller than target u distance

    let low = 0,
      high = il - 1,
      comparison;

    while (low <= high) {
      i = Math.floor(low + (high - low) / 2); // less likely to overflow, though probably not issue here, JS doesn't really have integers, all numbers are floats

      comparison = arcLengths[i]! - targetArcLength;

      if (comparison < 0) {
        low = i + 1;
      } else if (comparison > 0) {
        high = i - 1;
      } else {
        high = i;
        break;

        // DONE
      }
    }

    i = high;

    if (arcLengths[i] === targetArcLength) {
      return i / (il - 1);
    }

    // we could get finer grain at lengths, or use simple interpolation between two points

    const lengthBefore = arcLengths[i];
    const lengthAfter = arcLengths[i + 1];

    const segmentLength = lengthAfter! - lengthBefore!;

    // determine where we are between the 'before' and 'after' points

    const segmentFraction = (targetArcLength - lengthBefore!) / segmentLength;

    // add that fractional amount to t

    const t = (i + segmentFraction) / (il - 1);

    return t;
  };
  getTangent = (t: number, optionalTarget?: vec3) => {
    const delta = 0.0001;
    let t1 = t - delta;
    let t2 = t + delta;

    // Capping in case of danger

    if (t1 < 0) t1 = 0;
    if (t2 > 1) t2 = 1;

    const pt1 = this.getPoint(t1);
    const pt2 = this.getPoint(t2);

    let tangent = optionalTarget ? optionalTarget : vec3.create();

    vec3.sub(tangent, pt2, pt1);
    vec3.normalize(tangent, tangent);

    return tangent;
  };
  getTangentAt = (u: number, optionalTarget?: vec3) => {
    const t = this.getUtoTmapping(u);
    return this.getTangent(t, optionalTarget);
  };
}
export class EllipseCurve extends Curve {
  constructor(
    private readonly aX: number,
    private readonly aY: number,
    private readonly xRadius: number,
    private readonly yRadius: number,
    private readonly aStartAngle: number,
    private readonly aEndAngle: number,
    private readonly aClockwise: boolean,
    private readonly aRotation: number
  ) {
    super();
  }
  override type = "EllipseCurve";
  override arcLengthDivisions = 200;
  isEllipseCurve = true;
  override getPoint = (t: number, optionalTarget?: vec2) => {
    const point = optionalTarget || vec2.create();

    const twoPi = Math.PI * 2;
    let deltaAngle = this.aEndAngle - this.aStartAngle;
    const samePoints = Math.abs(deltaAngle) < Number.EPSILON;

    // ensures that deltaAngle is 0 .. 2 PI
    while (deltaAngle < 0) deltaAngle += twoPi;
    while (deltaAngle > twoPi) deltaAngle -= twoPi;

    if (deltaAngle < Number.EPSILON) {
      if (samePoints) {
        deltaAngle = 0;
      } else {
        deltaAngle = twoPi;
      }
    }

    if (this.aClockwise === true && !samePoints) {
      if (deltaAngle === twoPi) {
        deltaAngle = -twoPi;
      } else {
        deltaAngle = deltaAngle - twoPi;
      }
    }

    const angle = this.aStartAngle + t * deltaAngle;
    let x = this.aX + this.xRadius * Math.cos(angle);
    let y = this.aY + this.yRadius * Math.sin(angle);

    if (this.aRotation !== 0) {
      const cos = Math.cos(this.aRotation);
      const sin = Math.sin(this.aRotation);

      const tx = x - this.aX;
      const ty = y - this.aY;

      // Rotate the point about the center of the ellipse.
      x = tx * cos - ty * sin + this.aX;
      y = tx * sin + ty * cos + this.aY;
    }

    return vec2.set(point, x, y);
  };
}

export class LineCurve extends Curve {
  constructor(private readonly v1: vec2, private readonly v2: vec2) {
    super();
  }
  override type = "LineCurve";
  isLineCurve = true;
  override getPoint = (t: number, optionalTarget?: vec2) => {
    const point = optionalTarget || vec2.create();

    if (t === 1) {
      vec2.copy(point, this.v2);
    } else {
      vec2.copy(point, this.v2);
      vec2.sub(point, point, this.v1);
      vec2.multiply(point, point, vec2.fromValues(t, t));
      vec2.add(point, point, this.v1);
    }

    return point;
  };
  override getPointAt = (u: number, optionalTarget?: vec2) => {
    return this.getPoint(u, optionalTarget);
  };
  override getTangent = (t: number, optionalTarget?: vec2) => {
    const tangent = optionalTarget || vec2.create();
    vec2.copy(tangent, this.v2);
    vec2.sub(tangent, tangent, this.v1);
    vec2.normalize(tangent, tangent);
    return tangent;
  };
}

function CubicBezierP0(t: number, p: number) {
  const k = 1 - t;
  return k * k * k * p;
}

function CubicBezierP1(t: number, p: number) {
  const k = 1 - t;
  return 3 * k * k * t * p;
}

function CubicBezierP2(t: number, p: number) {
  return 3 * (1 - t) * t * t * p;
}

function CubicBezierP3(t: number, p: number) {
  return t * t * t * p;
}

function CubicBezier(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number
) {
  return (
    CubicBezierP0(t, p0) +
    CubicBezierP1(t, p1) +
    CubicBezierP2(t, p2) +
    CubicBezierP3(t, p3)
  );
}
export class CubicBezierCurve extends Curve {
  constructor(
    private readonly v0: vec2,
    private readonly v1: vec2,
    private readonly v2: vec2,
    private readonly v3: vec2
  ) {
    super();
  }
  override type = "CubicBezierCurve";
  isCubicBezierCurve = true;

  override getPoint = (t: number, optionalTarget?: vec2 | undefined) => {
    const point = optionalTarget || vec2.create();

    const v0 = this.v0,
      v1 = this.v1,
      v2 = this.v2,
      v3 = this.v3;
    vec2.copy(
      point,
      vec2.fromValues(
        CubicBezier(t, v0[0], v1[0], v2[0], v3[0]),
        CubicBezier(t, v0[1], v1[1], v2[1], v3[1])
      )
    );
    return point;
  };
}

export class CubicBezierCurve3 extends Curve3 {
  constructor(
    private readonly v0: vec3,
    private readonly v1: vec3,
    private readonly v2: vec3,
    private readonly v3: vec3
  ) {
    super();
  }
  override getPoint = (t: number, optionalTarget?: vec3 | undefined) => {
    const point = optionalTarget || vec3.create();
    const v0 = this.v0,
      v1 = this.v1,
      v2 = this.v2,
      v3 = this.v3;

    vec3.copy(
      point,
      vec3.fromValues(
        CubicBezier(t, v0[0], v1[0], v2[0], v3[0]),
        CubicBezier(t, v0[1], v1[1], v2[1], v3[1]),
        CubicBezier(t, v0[2], v1[2], v2[2], v3[2])
      )
    );

    return point;
  };
}
