import {validateMaintenanceCommand} from './mantenimiento-core.mjs';
import {maintenanceClient,reconnectMaintenance} from './mantenimiento-client.mjs';
import {todayLocal} from './mantenimiento-model.mjs';
const el=(tag,text='',className='')=>{const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;return node;};
const optionalNumber=value=>value===''?null:Number(value);

export function maintenanceActions({equipment,revision,onSaved,onCancel}){
  const section=el('section','','maintenance-capture');
  const heading=el('div','','section-heading');heading.append(el('h3','Registrar en la ficha'));
  const buttons=el('div','','maintenance-actions'),formHost=el('div');
  const client=maintenanceClient();
  const connection=el('p',client.configured?'Los registros se confirman en la hoja compartida antes de actualizar el tablero.':'La captura compartida está pendiente de conexión. Puedes revisar los formularios; el guardado estará disponible al conectar Google Sheets.','fleet-source-note');
  section.append(heading,connection,buttons,formHost);
  if(client.configured){
    const connect=el('div','','maintenance-actions');const authorize=el('button','Autorizar Google');authorize.type='button';authorize.addEventListener('click',()=>window.open(maintenanceClient().authorizationUrl(),'_blank','noopener,noreferrer'));
    const retry=el('button','Reconectar');retry.type='button';retry.addEventListener('click',async()=>{retry.disabled=true;reconnectMaintenance();try{await onSaved();connection.textContent='Conexión consultada. Revisa el estado de la fuente.';}catch(error){connection.textContent=error.message;}finally{retry.disabled=false;}});connect.append(authorize,retry);section.append(connect);
  }
  for(const [type,label] of [['estado','Registrar estado o traslado'],['programar-servicio','Programar preventivo'],['realizar-servicio','Registrar servicio realizado']]){
    const button=el('button',label);button.type='button';button.addEventListener('click',()=>showForm(type));buttons.append(button);
  }
  function showForm(type){
    formHost.replaceChildren();const form=el('form','','maintenance-form');
    const fields={};
    const field=(name,label,type='text',options={})=>{
      const wrap=el('label',label);const input=document.createElement(type==='select'?'select':type==='textarea'?'textarea':'input');input.name=name;
      if(type!=='select'&&type!=='textarea')input.type=type;
      if(type==='select')for(const [value,text] of options.options||[]){const option=el('option',text);option.value=value;input.append(option);}
      if(options.required)input.required=true;if(options.value!=null)input.value=options.value;if(type==='number'){input.min='0';input.step='any';}
      if(type==='text'||type==='textarea')input.maxLength=type==='text'?180:1500;
      if(options.max)input.max=options.max;fields[name]=input;wrap.append(input);form.append(wrap);return input;
    };
    form.append(el('h4',type==='estado'?'Estado, ubicación y lectura':type==='programar-servicio'?'Nuevo servicio preventivo':'Realización de un servicio'));
    const today=todayLocal();
    if(type==='estado'){
      field('fecha','Fecha del registro','date',{required:true,value:today,max:today});
      const state=field('estadoTecnico','Disponibilidad','select',{required:true,options:[['','Selecciona un estado'],['DISPONIBLE','Disponible'],['FUERA DE SERVICIO','Fuera de servicio']],value:equipment.state==='available'?'DISPONIBLE':equipment.state==='unavailable'?'FUERA DE SERVICIO':''});
      field('ubicacionActual','Ubicación física actual','select',{required:true,options:[['','Selecciona una ubicación'],['Santa María','Mina Santa María'],['Unificación','Mina Unificación'],['Taller Central','Taller Central']],value:equipment.locationConfirmed?({'santa-maria':'Santa María',unificacion:'Unificación','taller-central':'Taller Central'}[equipment.location]||''):''});
      const reason=field('motivoNoOperacion','Motivo de fuera de servicio','textarea',{value:equipment.state==='unavailable'?equipment.motivo:''});
      const toggle=()=>{reason.required=state.value==='FUERA DE SERVICIO';reason.disabled=state.value!=='FUERA DE SERVICIO';};state.addEventListener('change',toggle);toggle();
      field('horometro','Horómetro leído (opcional)','number');
    }else if(type==='programar-servicio'){
      field('nombre','Nombre del servicio','text',{required:true});field('fechaProgramada','Fecha programada (opcional)','date');field('horometroProgramado','Horómetro objetivo (opcional)','number');
      form.append(el('p','Indica fecha, horómetro objetivo o ambos. Si indicas ambos, se atiende la primera condición que se alcance.','fleet-source-note'));
    }else{
      const pending=equipment.servicios.filter(service=>!service.fechaRealizada&&service.servicioId);
      field('servicioId','Servicio pendiente','select',{required:true,options:[['','Selecciona un servicio'],...pending.map(service=>[service.servicioId,service.nombre])]});
      field('fechaRealizada','Fecha de realización','date',{required:true,value:today,max:today});field('horometroRealizado','Horómetro al realizarlo (opcional)','number');
      form.append(el('p',pending.length?'Este registro no libera automáticamente al equipo. Registra su disponibilidad cuando corresponda.':'No hay servicios pendientes con identificador para registrar su realización.','fleet-source-note'));
    }
    field('comentarios','Trabajo realizado / comentarios (opcional)','textarea');
    const message=el('p','','maintenance-form-message');message.setAttribute('role','status');
    const actions=el('div','','maintenance-actions');const submit=el('button','Guardar en Google Sheets');submit.type='submit';
    submit.disabled=!client.configured||equipment.equipoId.startsWith('referencia:')||!revision||(type==='realizar-servicio'&&!equipment.servicios.some(service=>!service.fechaRealizada&&service.servicioId));
    if(equipment.equipoId.startsWith('referencia:'))message.textContent='Este equipo debe vincularse al catálogo maestro antes de guardar registros.';
    const cancel=el('button','Cancelar');cancel.type='button';cancel.addEventListener('click',()=>{formHost.replaceChildren();onCancel?.();});
    actions.append(submit,cancel);form.append(message,actions);formHost.append(form);form.querySelector('input,select')?.focus();
    let pending;
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(submit.disabled)return;
      try{
        if(!pending){
          const input={tipo:type,equipoId:equipment.equipoId};for(const [key,inputField] of Object.entries(fields))input[key]=inputField.type==='number'?optionalNumber(inputField.value):inputField.value;
          const command=validateMaintenanceCommand(input,todayLocal());pending={requestId:crypto.randomUUID(),expectedRevision:revision,command};
        }
        submit.disabled=true;cancel.disabled=true;for(const input of Object.values(fields))input.disabled=true;message.textContent='Guardando y esperando confirmación…';
        const response=await maintenanceClient().call('saveMaintenanceCommand',pending);
        if(!response?.ok)throw Error('El servicio no confirmó el registro. Reintenta para comprobarlo.');
        // Keep the acknowledged outcome even if reloading the published snapshot later fails.
        const published=response.published!==false;
        message.textContent=published?'Registro guardado y publicación actualizada.':'Registro guardado. La publicación está pendiente; no es necesario volver a guardarlo.';
        submit.textContent='Registro guardado';pending=null;cancel.disabled=false;cancel.textContent='Cerrar formulario';
        try{await onSaved(response);}catch{message.textContent+=' No se pudo recargar la ficha; consulta de nuevo antes de capturar otro registro.';}
      }catch(error){
        message.textContent=error.message;
        if(error.message.includes('CONFLICTO_REVISION')){pending=null;submit.disabled=true;cancel.disabled=false;message.textContent='Otro usuario actualizó Mantenimiento. Cierra este formulario y actualiza la ficha antes de guardar.';}
        else {
          if(error.confirmedFailure){pending=null;for(const input of Object.values(fields))input.disabled=false;if(fields.motivoNoOperacion)fields.motivoNoOperacion.disabled=fields.estadoTecnico.value!=='FUERA DE SERVICIO';}
          submit.disabled=false;submit.textContent=pending?'Reintentar confirmación':'Guardar en Google Sheets';cancel.disabled=false;
        }
      }
    });
  }
  return section;
}
