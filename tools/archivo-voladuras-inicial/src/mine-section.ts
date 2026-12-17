export type Point2 = [number, number];
export type Point3 = [number, number, number];
export interface MineModel { id: string; name: string; category: 'topografia' | 'geologia'; role: 'contexto' | 'inferior' | 'superior' | 'niveles' | 'veta'; fingerprint: string; positions: number[] }
export interface DipMeasurement { modelId: string; points: [Point2, Point2] }
export interface CutSection { id: string; station: number; azimuth: number; contour: Point2[]; dip?: DipMeasurement }
export interface MineGeometry { schema: 'minecad-section-context/1'; zoneId: string; basis: string; revision: string; frame: { originCAD: Point3; azimuth: number; stationOrigin: number }; models: MineModel[]; sections: CutSection[] }
export interface CutModel { id: string; name: string; role: string; category: string; segments: [Point2, Point2][] }
const record = (v: unknown): Record<string, unknown> => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('Geometría de mina inválida.'); return v as Record<string, unknown>; };
const text = (v: unknown, max = 1000) => { if (typeof v !== 'string' || !v || v.length > max) throw Error('Referencia de mina inválida.'); return v; };
const number = (v: unknown, max = 1e8) => { if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > max) throw Error('Coordenada de mina inválida.'); return v; };
const point2 = (v: unknown): Point2 => { if (!Array.isArray(v) || v.length !== 2) throw Error('Punto de sección inválido.'); return [number(v[0]), number(v[1])]; };
const point3 = (v: unknown): Point3 => { if (!Array.isArray(v) || v.length !== 3) throw Error('Coordenada CAD inválida.'); return [number(v[0]), number(v[1]), number(v[2])]; };
const angle = (v: unknown) => { const n = number(v); if (n < 0 || n >= 360) throw Error('Azimuth de corte inválido.'); return n; };
export function parseMineGeometry(input: unknown): MineGeometry {
  const raw = record(input), frame = record(raw.frame); if (raw.schema !== 'minecad-section-context/1') throw Error('Base del visor BL incompatible.');
  if (!Array.isArray(raw.models) || !raw.models.length || raw.models.length > 1000 || !Array.isArray(raw.sections) || !raw.sections.length || raw.sections.length > 200) throw Error('Cantidad de modelos o secciones inválida.');
  const modelIds = new Set<string>(), sectionIds = new Set<string>(); let count = 0;
  const models: MineModel[] = raw.models.map(value => { const m = record(value), id = text(m.id), category = m.category, role = m.role; if (modelIds.has(id) || !['topografia', 'geologia'].includes(String(category)) || !['contexto', 'inferior', 'superior', 'niveles', 'veta'].includes(String(role)) || (role === 'veta' && category !== 'geologia') || !Array.isArray(m.positions) || !m.positions.length || m.positions.length % 9) throw Error('Malla de referencia inválida.'); modelIds.add(id); count += m.positions.length; if (count > 1800000) throw Error('Máximo 200,000 triángulos en la base de mina.'); return { id, name: text(m.name), category: category as MineModel['category'], role: role as MineModel['role'], fingerprint: text(m.fingerprint), positions: m.positions.map(v => number(v, 1e5)) }; });
  const sections: CutSection[] = raw.sections.map(value => { const s = record(value), id = text(s.id), contour = s.contour; if (sectionIds.has(id) || !Array.isArray(contour) || contour.length > 128 || (contour.length > 0 && contour.length < 3)) throw Error('Sección de mina inválida.'); sectionIds.add(id); const result: CutSection = { id, station: number(s.station), azimuth: angle(s.azimuth), contour: contour.map(point2) }; if (s.dip !== undefined) { const dip = record(s.dip); if (!Array.isArray(dip.points) || dip.points.length !== 2 || !models.some(m => m.id === dip.modelId && m.role === 'veta')) throw Error('Medición de echado inválida.'); result.dip = { modelId: text(dip.modelId), points: [point2(dip.points[0]), point2(dip.points[1])] }; dipAngle(result.dip.points); } return result; });
  const result: MineGeometry = { schema: raw.schema, zoneId: text(raw.zoneId), basis: text(raw.basis, 2000000), revision: text(raw.revision), frame: { originCAD: point3(frame.originCAD), azimuth: angle(frame.azimuth), stationOrigin: number(frame.stationOrigin) }, models, sections };
  for (const section of result.sections) if (section.dip) { const model = intersectMine(result, section).find(m => m.id === section.dip!.modelId)!; if (section.dip.points.some(p => !nearestOnSegments(p, model.segments, .02))) throw Error('Los puntos de echado no coinciden con la veta en su plano de corte.'); }
  return result;
}
export function cutAxes(geometry: MineGeometry, section: CutSection) {
  const a = (section.azimuth - geometry.frame.azimuth) * Math.PI / 180;
  return { normal: [Math.sin(a), Math.cos(a), 0] as Point3, tangent: [Math.cos(a), -Math.sin(a), 0] as Point3, origin: [0, section.station - geometry.frame.stationOrigin, 0] as Point3 };
}
export function cutToLocal(geometry: MineGeometry, section: CutSection, p: Point2): Point3 { const { tangent, origin } = cutAxes(geometry, section); return [origin[0] + p[0] * tangent[0], origin[1] + p[0] * tangent[1], p[1]]; }
export function localToCut(geometry: MineGeometry, section: CutSection, p: Point3): Point2 { const { tangent, origin } = cutAxes(geometry, section); return [(p[0] - origin[0]) * tangent[0] + (p[1] - origin[1]) * tangent[1], p[2]]; }
export function localToCAD(geometry: MineGeometry, p: Point3): Point3 { const a = geometry.frame.azimuth * Math.PI / 180, o = geometry.frame.originCAD; return [o[0] + p[0] * Math.cos(a) + p[1] * Math.sin(a), o[1] - p[0] * Math.sin(a) + p[1] * Math.cos(a), o[2] + p[2]]; }
export function planeDistance(geometry: MineGeometry, section: CutSection, p: Point3) { const { normal, origin } = cutAxes(geometry, section); return (p[0] - origin[0]) * normal[0] + (p[1] - origin[1]) * normal[1]; }
export function intersectMine(geometry: MineGeometry, section: CutSection): CutModel[] {
  return geometry.models.map(model => { const segments: [Point2, Point2][] = [], seen = new Set<string>(), values = model.positions;
    for (let i = 0; i < values.length; i += 9) { const points: Point3[] = [0, 3, 6].map(j => [values[i + j], values[i + j + 1], values[i + j + 2]]), ds = points.map(p => planeDistance(geometry, section, p)), hits: Point3[] = []; if (ds.every(d => Math.abs(d) < 1e-7)) continue; const add = (p: Point3) => { if (!hits.some(q => Math.hypot(...q.map((v, k) => v - p[k])) < 1e-7)) hits.push(p); }; for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; if (Math.abs(ds[j]) < 1e-7) add(points[j]); if (ds[j] * ds[k] < 0) { const t = ds[j] / (ds[j] - ds[k]); add(points[j].map((v, n) => v + (points[k][n] - v) * t) as Point3); } } if (hits.length === 2) { const pair = hits.map(p => localToCut(geometry, section, p)) as [Point2, Point2], key = pair.map(p => p.map(v => v.toFixed(6)).join(',')).sort().join('|'); if (!seen.has(key)) { seen.add(key); segments.push(pair); } } }
    return { id: model.id, name: model.name, role: model.role, category: model.category, segments };
  });
}
export function nearestOnSegments(p: Point2, segments: [Point2, Point2][], limit: number): Point2 | null {
  let result: Point2 | null = null; for (const [a, b] of segments) { const dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz, t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len)) : 0, q: Point2 = [a[0] + dx * t, a[1] + dz * t], distance = Math.hypot(q[0] - p[0], q[1] - p[1]); if (distance <= limit) { limit = distance; result = q; } } return result;
}
export function dipAngle(points: [Point2, Point2]) { const dx = Math.abs(points[1][0] - points[0][0]), dz = Math.abs(points[1][1] - points[0][1]); if (Math.hypot(dx, dz) < .01) throw Error('Separa los puntos de medición al menos 1 cm.'); return Math.atan2(dz, dx) * 180 / Math.PI; }
