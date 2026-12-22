"""Read the supplied report without modifying the original Excel workbook."""
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
import json
import re
import argparse
from openpyxl import load_workbook

repo = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--catalog-source', type=Path, default=repo / '../../mantenimiento-google/equipos-origen.json')
args = parser.parse_args()
source = Path.home() / 'Downloads' / 'disponibilidad mes de diciembre mtto mina.xlsx'
values = load_workbook(source, data_only=True)
formulas = load_workbook(source, data_only=False)
sheet = values['DISPONIBILIDAD DE MINAS']
formula_sheet = formulas[sheet.title]
catalog, records, availability, issues = {}, {}, [], []

def equipment(row):
    kind, brand, economic, mine = [sheet.cell(row, c).value for c in (2, 3, 4, 5)]
    if not kind or economic is None:
        return None
    kind, economic = str(kind).strip(), str(economic).strip()
    mine_reported = str(mine or '').strip()
    mine_key = re.sub(r'[^A-Z0-9]', '', mine_reported.upper())
    mina = {'STA': 'Santa Maria', 'UH': 'Unificación/Hallazgo'}.get(mine_key, '')
    # Confirmado por el usuario: MINA indica ubicación, no sólo adscripción.
    location = {'STA': 'Santa María', 'UH': 'Unificación/Hallazgo'}.get(mine_key)
    code = 'ST' if kind.startswith('SCOOP') else 'CAMION' if kind.startswith('CAMION') else 'COMPRESOR' if kind.startswith('COMPRESOR') else 'GENERADOR'
    suffix = economic.zfill(2) if economic.isdigit() else economic
    if row == 6:
        suffix = '12-HALF'
    key = f"EQ-{'SM' if mina == 'Santa Maria' else 'UH' if mina else 'SIN-MINA'}-{code}-{suffix}"
    family = {'ST': 'SCOOPTRAM', 'CAMION': 'CAMION_BAJO_PERFIL', 'COMPRESOR': 'COMPRESOR', 'GENERADOR': 'GENERADOR'}[code]
    name = f"{'ST' if code == 'ST' else 'Camión' if code == 'CAMION' else 'Compresor' if code == 'COMPRESOR' else 'Generador'} {economic.zfill(2) if economic.isdigit() else economic}"
    if code == 'ST':
        cap = re.search(r'TRAM\s*([\d.]+)\s*YD', kind)
        if cap:
            name += ' · ' + cap.group(1) + ' yd³'
    return dict(equipoId=key, codigo='ST 12½' if row == 6 else name, nombre=name, familia=family, mina=mina,
                marca=str(brand or '').strip(), tipoReportado=kind, economicoReportado=economic, activo=True,
                minaReportada=mine_reported, ubicacionActual=location,
                ubicacionFuente='Columna MINA del reporte de Mantenimiento' if location else None)

for row in range(6, 30):
    master = equipment(row)
    key = master['equipoId']
    catalog[key] = master
    observation = str(sheet.cell(row, 43).value or '').strip()
    history, codes = [], []
    for col in range(7, 38):
        raw = sheet.cell(row, col).value
        if raw is None:
            continue
        if raw not in ('D', 'FS', 'R', 'BA', 'B'):
            raise ValueError(f'Unknown daily state {sheet.cell(row,col).coordinate}: {raw}')
        day = int(sheet.cell(5, col).value)
        date = f'2026-12-{day:02d}'
        if date > '2026-12-20':
            raise ValueError('Unexpected data after the verified report cutoff')
        codes.append(dict(fecha=date, codigo=raw, celda=sheet.cell(row, col).coordinate))
        history.append(dict(fecha=date, estadoTecnico='DISPONIBLE' if raw == 'D' else 'FUERA DE SERVICIO',
                            disponibilidadCodigo=raw, motivoNoOperacion='' if raw == 'D' else
                            'Rehabilitación reportada' if raw == 'R' else 'Baja reportada' if raw in ('B','BA') else 'Motivo no especificado para este día',
                            fuente='Reporte mensual de Mantenimiento'))
    count = Counter(c['codigo'] for c in codes)
    denominator = count['D'] + count['FS']
    percent = 100 * count['D'] / denominator if denominator else None
    reported = sheet.cell(row, 41).value
    reported_down, reported_active = sheet.cell(row, 38).value, sheet.cell(row, 39).value
    discrepancy = (reported is not None and percent is not None and abs(reported-percent) > .0001) or reported_down != count['FS'] or reported_active != count['D']
    if discrepancy:
        issues.append(dict(equipoId=key, equipo=master['nombre'], fila=row,
                           contadoresReportados={'D': reported_active, 'FS': reported_down},
                           contadoresDiarios=dict(count), porcentajeReportado=reported, porcentajeCalculado=percent,
                           formula= formula_sheet.cell(row, 41).value))
    last = history[-1]
    record = dict(equipoId=key, estadoTecnico=last['estadoTecnico'], fechaEstado=last['fecha'],
                  motivoNoOperacion=(observation or last['motivoNoOperacion']) if last['estadoTecnico'] != 'DISPONIBLE' else '',
                  observacionReporte=observation, historial=history, servicios=[], notasSinFecha=[])
    if 'T.CENTRAL' in observation.upper() or 'T.C TSM' in observation.upper():
        record['ubicacionActual'] = 'Taller Central'
    records[key] = record
    availability.append(dict(equipoId=key, days=codes, sourceRow=row, reportedPercent=reported,
                             counts=dict(count), percent=percent, discrepancy=bool(discrepancy)))

for row in range(37, 50):
    master = equipment(row)
    if not master:
        continue
    key = master['equipoId']
    note = str(sheet.cell(row, 7).value or '').strip()
    catalog.setdefault(key, master)
    records.setdefault(key, dict(equipoId=key, historial=[], servicios=[], notasSinFecha=[]))
    records[key]['notasSinFecha'].append(dict(texto=note, celda=f'G{row}'))

# Preserve shared identities for existing equipment absent from this report.
original = json.loads(args.catalog_source.read_text(encoding='utf-8'))
for row in original['records']:
    key, code, name, family, mine, capacity, active = row
    if key not in catalog:
        catalog[key] = dict(equipoId=key, codigo=code, nombre=name, familia=family, mina=mine, activo=active)
        records[key] = dict(equipoId=key, historial=[], servicios=[], notasSinFecha=[])

for key in ('EQ-SM-STOPEMATE', 'EQ-SM-TERMITA'):
    if key not in catalog:
        raise ValueError('Falta identidad confirmada: ' + key)
    catalog[key]['ubicacionActual'] = 'Santa María'
    catalog[key]['ubicacionFuente'] = 'Confirmación directa del usuario'

daily = Counter(c['codigo'] for r in availability for c in r['days'])
payload = dict(schemaVersion=1, source='mantenimiento', version='import-mtto-2026-12-20-r3-ubicaciones-orden',
               generatedAt=datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z'), dataThrough='2026-12-20T23:59:59-06:00',
               readOnlyImport=True, filename=source.name, sheet=sheet.title, catalog=list(catalog.values()),
               records=list(records.values()), availability=availability, reconciliation=issues,
               indicators={'disponibilidad': daily['D']/(daily['D']+daily['FS'])*100,
                           'equiposDetenidos':sum(r.get('estadoTecnico')=='FUERA DE SERVICIO' for r in records.values()),
                           'ordenesAbiertas':None,'preventivosPendientes':None},
               notes=['Disponibilidad calculada desde los estados diarios D y FS: D / (D + FS). Rehabilitación y baja se muestran aparte.',
                      'Disponible no significa horas trabajadas; este reporte no contiene horas de operación, tiempo muerto ni preventivos.',
                      'Las notas inferiores sin fecha no sustituyen el último estado del calendario diario.',
                      'No se inventan horómetros, fechas de servicios, órdenes ni ubicaciones físicas ausentes.',
                      'ST 12 de 0.5 yd³ y ST 12 de 5 yd³ se conservan como equipos distintos.'])
assert len(availability) == 24 and sum(len(r['days']) for r in availability) == 480
assert len({r['equipoId'] for r in payload['records']}) == len(payload['records'])
target=repo/'data/mantenimiento-reporte-2026-12-20.json'
target.write_text(json.dumps(payload, ensure_ascii=False, indent=2)+'\n',encoding='utf-8')
print(json.dumps({'equiposConCalendario':len(availability),'fichas':len(catalog),'estados':dict(daily),'disponibilidad':payload['indicators']['disponibilidad'],'discrepancias':issues},ensure_ascii=False))
