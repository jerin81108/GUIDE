import { AffineMatrix, CalibrationSample } from '../types/glide';

export const IDENTITY_AFFINE: AffineMatrix = {
  a: 1,
  b: 0,
  tx: 0,
  c: 0,
  d: 1,
  ty: 0,
};

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0.5;
  return Math.min(1, Math.max(0, value));
}

export function applyAffine(
  normX: number,
  normY: number,
  matrix: AffineMatrix
): { x: number; y: number } {
  return {
    x: matrix.a * normX + matrix.b * normY + matrix.tx,
    y: matrix.c * normX + matrix.d * normY + matrix.ty,
  };
}

export function mapToViewport(
  normX: number,
  normY: number,
  matrix: AffineMatrix,
  pointerSpeed: number,
  viewportWidth: number,
  viewportHeight: number
): { calibratedX: number; calibratedY: number; screenX: number; screenY: number } {
  const aff = applyAffine(normX, normY, matrix);
  const speed = Math.min(3.5, Math.max(0.25, pointerSpeed));
  const calibratedX = clamp01(0.5 + (aff.x - 0.5) * speed);
  const calibratedY = clamp01(0.5 + (aff.y - 0.5) * speed);

  return {
    calibratedX,
    calibratedY,
    screenX: calibratedX * Math.max(1, viewportWidth),
    screenY: calibratedY * Math.max(1, viewportHeight),
  };
}

/**
 * Solve a 3x3 linear system A * x = rhs via Gaussian elimination with partial pivoting.
 */
function solve3x3(A: number[][], rhs: number[]): [number, number, number] | null {
  const m = A.map((row, i) => [...row, rhs[i]]);

  for (let col = 0; col < 3; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(m[col][col]);
    for (let r = col + 1; r < 3; r++) {
      const val = Math.abs(m[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-8) return null;

    if (pivotRow !== col) {
      const tmp = m[col];
      m[col] = m[pivotRow];
      m[pivotRow] = tmp;
    }

    const pivot = m[col][col];
    for (let c = col; c < 4; c++) {
      m[col][c] /= pivot;
    }

    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const factor = m[r][col];
      for (let c = col; c < 4; c++) {
        m[r][c] -= factor * m[col][c];
      }
    }
  }

  return [m[0][3], m[1][3], m[2][3]];
}

/**
 * Fits a 2D affine calibration matrix from >= 3 calibration samples (typically 9 points)
 * using least-squares normal equations.
 */
export function solveAffineCalibration(samples: CalibrationSample[]): AffineMatrix {
  if (samples.length < 3) {
    return { ...IDENTITY_AFFINE };
  }

  const xtx = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const xtyX = [0, 0, 0];
  const xtyY = [0, 0, 0];

  for (const s of samples) {
    const row = [s.rawX, s.rawY, 1];
    for (let i = 0; i < 3; i++) {
      xtyX[i] += row[i] * s.targetX;
      xtyY[i] += row[i] * s.targetY;
      for (let j = 0; j < 3; j++) {
        xtx[i][j] += row[i] * row[j];
      }
    }
  }

  // Tiny ridge regularization to stay well-conditioned if points are nearly collinear
  const reg = 1e-5;
  xtx[0][0] += reg;
  xtx[1][1] += reg;
  xtx[2][2] += reg;

  const solX = solve3x3(xtx, xtyX);
  const solY = solve3x3(xtx, xtyY);
  if (!solX || !solY) {
    return { ...IDENTITY_AFFINE };
  }

  return {
    a: solX[0],
    b: solX[1],
    tx: solX[2],
    c: solY[0],
    d: solY[1],
    ty: solY[2],
  };
}

export function computeCalibrationError(
  samples: CalibrationSample[],
  matrix: AffineMatrix
): number {
  if (samples.length === 0) return 0;
  let totalDist = 0;
  for (const s of samples) {
    const pred = applyAffine(s.rawX, s.rawY, matrix);
    totalDist += Math.hypot(pred.x - s.targetX, pred.y - s.targetY);
  }
  return totalDist / samples.length;
}
