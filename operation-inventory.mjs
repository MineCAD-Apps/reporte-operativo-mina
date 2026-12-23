export function selectInventory(cuts,mine,cutoff){
  return (cuts||[]).filter(cut=>cut.mine===mine&&/^\d{4}-\d{2}-\d{2}$/.test(cut.asOf)&&cut.asOf<=cutoff).sort((a,b)=>b.asOf.localeCompare(a.asOf)||b.shift-a.shift)[0]||null;
}
const element=(tag,text)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;return node;};
export function inventoryQuantities(item){
  const valid=value=>Number.isSafeInteger(value)&&value>=0;
  return {closedBoxes:valid(item.closedBoxes)?item.closedBoxes:null,loosePieces:valid(item.loosePieces)?item.loosePieces:null};
}
export function inventorySacks(item){
  if(!Number.isSafeInteger(item.sacks)||item.sacks<0||typeof item.kgPerSack!=='number'||!Number.isFinite(item.kgPerSack)||item.kgPerSack<=0)return null;
  const kilograms=item.sacks*item.kgPerSack;
  return Number.isFinite(kilograms)?{sacks:item.sacks,kgPerSack:item.kgPerSack,kilograms}:null;
}
export function inventoryQuantityLabel(item){
  if(item.unit==='Piezas')return item.notation+' piezas';
  const cord=inventoryCord(item);
  if(cord)return cord.rolls+' rollos de 500 m · '+cord.looseMeters+' m sueltos';
  const bags=inventorySacks(item);
  if(bags)return bags.sacks.toLocaleString('es-MX')+' sacos · '+bags.kilograms.toLocaleString('es-MX',{maximumFractionDigits:2})+' kg';
  const quantity=inventoryQuantities(item);
  return quantity.closedBoxes!==null&&quantity.loosePieces!==null?quantity.closedBoxes+' cajas cerradas · '+quantity.loosePieces+' piezas sueltas':item.notation;
}
export function inventoryCord(item){
  if(item.unit!=='Rollos de 500 m y metros sueltos'||!Number.isSafeInteger(item.rolls)||item.rolls<0||!Number.isSafeInteger(item.looseMeters)||item.looseMeters<0||item.metersPerRoll!==500)return null;
  return {rolls:item.rolls,looseMeters:item.looseMeters,metersPerRoll:500};
}
export function mountInventory(card){
  card.querySelector('.op-resource-value').remove();card.querySelector('small').remove();
  const note=card.querySelector('p'),summary=element('dl');summary.className='op-inventory-summary';note.after(summary);
  const button=element('button','Ver detalle del inventario');button.type='button';button.hidden=true;card.append(button);
  const dialog=element('dialog');dialog.className='op-inventory-dialog';dialog.setAttribute('aria-label','Existencias del almacén de mina Unificación');
  const heading=element('h2','Existencias de mina Unificación'),close=element('button','Cerrar inventario');close.type='button';const content=element('div');
  dialog.append(heading,close,content);document.body.append(dialog);
  button.onclick=()=>dialog.showModal();close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>button.focus());
  let cuts=[],failed=false,context=null;
  const table=(caption,headers,rows)=>{const t=element('table');t.append(element('caption',caption));const head=element('thead'),tr=element('tr');for(const text of headers){const th=element('th',text);th.scope='col';tr.append(th);}head.append(tr);t.append(head);const body=element('tbody');for(const row of rows){const tr=element('tr');for(const text of row)tr.append(element('td',text));body.append(tr);}t.append(body);return t;};
  function update(snapshot,mine){
    context={snapshot,mine};summary.replaceChildren();content.replaceChildren();button.hidden=true;
    if(dialog.open)dialog.close();
    const cutoff=snapshot?.period?.cutoff||'',cut=selectInventory(cuts,mine.key,cutoff);
    if(!cut){note.textContent=mine.key==='unificacion'?(failed?'No se pudo consultar el corte de inventario.':!cutoff?'Esperando la fecha de corte.':cuts.length?'Sin inventario registrado anterior al corte seleccionado.':'Consultando corte de inventario…'):'Inventario pendiente de conexión.';return;}
    note.textContent=(cut.dateBasis==='user-confirmed-close'?'Cierre confirmado: ':cut.sourceType==='report'?'Cierre reportado: ':'Corte fotografiado: ')+cut.asOf+' · '+cut.shift+'.er turno'+(cut.reportedOn?' · Reportado: '+cut.reportedOn:'');
    for(const item of cut.items.filter(row=>row.group==='Explosivos')){const group=element('div');group.append(element('dt',item.name),element('dd',inventoryQuantityLabel(item)));summary.append(group);}
    summary.append(element('small','Mexamón: 25 kg por saco. Noneles LP, MS y cañuelas: piezas. Cordón: rollos de 500 m y metros sueltos.'));
    content.append(element('p',note.textContent),element('p',cut.status));
    content.append(table('Explosivos en cajas',['Producto','Cajas cerradas','Piezas sueltas','Registro original'],cut.items.filter(row=>row.group==='Explosivos'&&!inventorySacks(row)).map(row=>{const q=inventoryQuantities(row);return [row.name,q.closedBoxes===null?'—':String(q.closedBoxes),q.loosePieces===null?'—':String(q.loosePieces),row.notation+(row.unit?'':' · Unidad por confirmar')];})));
    content.append(table('Artificios',['Producto','Existencias','Registro original'],cut.items.filter(row=>row.group==='Artificios'&&!inventoryCord(row)).map(row=>[row.name,inventoryQuantityLabel(row)+(row.unit?'':' · Unidad por confirmar'),row.notation])));
    const cords=cut.items.filter(row=>inventoryCord(row));
    if(cords.length)content.append(table('Cordón detonante',['Producto','Rollos de 500 m','Metros sueltos','Registro original'],cords.map(row=>{const q=inventoryCord(row);return [row.name,String(q.rolls),String(q.looseMeters),row.notation];})));
    const sacks=cut.items.filter(row=>inventorySacks(row));
    if(sacks.length)content.append(table('Existencias en sacos',['Producto','# de sacos','Kg por saco','Kg'],sacks.map(row=>{const q=inventorySacks(row);return [row.name,q.sacks.toLocaleString('es-MX'),q.kgPerSack.toLocaleString('es-MX'),q.kilograms.toLocaleString('es-MX',{maximumFractionDigits:2})];})));
    content.append(table('Cajas abiertas',['Producto','Lote','Piezas anotadas'],cut.openBoxes.map(row=>[row.name,row.lot,row.pieces==null?'No reportada':String(row.pieces)])));
    for(const text of cut.notes)content.append(element('p',text));button.hidden=false;
  }
  fetch(new URL('./data/inventario-unificacion-2026-12-22-v2.json',import.meta.url),{cache:'force-cache'}).then(async response=>{if(!response.ok)throw Error('Inventario no disponible');const data=await response.json();if(data.schemaVersion!==1||!Array.isArray(data.cuts)||data.cuts.some(cut=>!Array.isArray(cut.items)||!Array.isArray(cut.openBoxes)||!Array.isArray(cut.notes)))throw Error('Inventario inválido');cuts=data.cuts;}).catch(()=>{failed=true;}).finally(()=>{if(context)update(context.snapshot,context.mine);});
  return {update};
}
