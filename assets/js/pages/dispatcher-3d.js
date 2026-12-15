import {createHierarchy,ancestors,descendants} from '/assets/3d/hierarchy.js';
import {tankDescriptors} from '/assets/3d/layout.js';
import {createDemoTelemetry,assessDemoReading} from '/assets/3d/telemetry-demo.js?v=3';
import {parseDemoCommand} from '/assets/3d/demo-commands.js?v=1';
const $=s=>document.querySelector(s), viewport=$('#dt-viewport');
const labels={building:'Здание',terminal:'Терминал',zone:'Зона',tank:'Резервуар',pump:'Насос',valve:'Клапан',sensor:'Датчик',motor:'Электродвигатель',coupling:'Муфта',cabinet:'Шкаф управления',equipment:'Оборудование'};
const icons={building:'ЗД',zone:'ЗОНА',tank:'РВС',pump:'Н',valve:'К',sensor:'КИП',motor:'М',coupling:'МФ',cabinet:'ШУ',equipment:'ОБ'};
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let scene,themeObserver,nodes=createHierarchy(tankDescriptors,window.BNT_DATA.assets),current='terminal',riskOnly=false;
const telemetry=createDemoTelemetry(nodes);
let industrialOpen=false,selectedSensor='all',telemetryTimer=null;
function decoratedReading(r){return {...r,alertTone:assessDemoReading(r).tone};}
const sensorNames={all:'Общий вид',level:'Уровнемер',temperature:'Температурный профиль',water:'Датчик подтоварной воды'};
function sampleTime(reading){return new Date(reading.sampleAt).toLocaleTimeString('ru-RU',{hour12:false});}
function telemetrySummary(id){
 const r=telemetry.read(id),assessment=assessDemoReading(r);
 return `<div class="dt3-industrial-summary"><div class="dt3-industrial-head"><strong class="typography-label-smallest">Мониторинг резервуара</strong>${statusPill(assessment.tone==='normal'?'Симуляция':assessment.label,assessment.tone==='normal'?'purple':'orange')}</div>
 ${metrics([['Уровень',r.levelPct+'%'],['Температура',r.temperatureC+' °C'],['Вода',r.waterMm+' мм']])}
 <div class="typography-body-smallest dt3-industrial-note">Данные демонстрационные · <span data-dt-sample-time>${escape(sampleTime(r))}</span> · <span data-dt-quality>${escape(assessment.reason)}</span></div>
 <button type="button" class="button-smallest-secondary-radius typography-button-smallest" data-dt-industrial="toggle" aria-expanded="${industrialOpen}">${industrialOpen?'Свернуть мониторинг':'Датчики и сценарии'}</button></div>`;
}
function telemetryDetail(id){
 const r=telemetry.read(id),suffix=String(nodes.get(id).tankIndex).padStart(2,'0'),active=telemetry.active();
 const entries=[['all','Общий вид'],['level','LT-'+suffix+' · Уровнемер'],['temperature','TT-'+suffix+' · Температура'],['water','WT-'+suffix+' · Подтоварная вода']];
 const fields=entries.map(([key,name])=>`<button type="button" class="button-smallest-secondary-radius typography-button-smallest" data-dt-sensor="${key}" aria-pressed="${selectedSensor===key}">${escape(name)}</button>`).join('');
 const temperature=r.temperatures.map((v,i)=>`<tr><td>TT-${escape(suffix)}.${i+1}</td><td>${escape(v+' °C')}</td></tr>`).join('');
 const history=telemetry.history(id).slice(-6).reverse().map(h=>`<tr><td>${escape(sampleTime(h))}</td><td>${escape(h.levelPct+'%')}</td><td>${escape(h.temperatureC+' °C')}</td><td>${escape(h.waterMm+' мм')}</td></tr>`).join('');
 const eventRows=telemetry.events().filter(e=>e.id===id).slice(-4).reverse().map(e=>`<div class="typography-body-smallest">${escape(new Date(e.at).toLocaleTimeString('ru-RU'))} · ${escape(e.message)}</div>`).join('');
 return `<section class="dt3-industrial-detail" aria-label="Демонстрационная телеметрия"><div class="dt3-industrial-head"><strong class="typography-label-smallest">Датчики · демонстрация</strong>${statusPill(r.quality==='stale'?'Нет связи':'Симуляция',r.quality==='stale'?'orange':'purple')}</div>
 <div class="dt3-industrial-actions">${fields}</div>
 <div class="dt3-industrial-note typography-body-smallest">Выбран: ${escape(sensorNames[selectedSensor])}. Слой воды в 3D показан схематично. Объект и датчики не подключены к оборудованию.</div>
 ${selectedSensor==='temperature'||selectedSensor==='all'?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Точка</th><th>Температура</th></tr></thead><tbody>${temperature}</tbody></table></div>`:''}
 <strong class="typography-label-smallest">Сценарии · только демо</strong>
 <div class="dt3-industrial-actions">${[['fill','Наполнение'],['water','Рост воды'],['temperature','Рост температуры'],['offline','Потеря связи'],['stop','Стоп'],['reset','Сброс']].map(([key,title])=>`<button type="button" class="button-smallest-secondary-radius typography-button-smallest" data-dt-scenario="${key}" ${['fill','water','temperature','offline'].includes(key)&&(active||r.quality==='stale')?'disabled':''}>${title}</button>`).join('')}</div>
 <span class="typography-body-smallest" data-dt-scenario-note>${active?'Выполняется: '+escape(nodes.get(active.id)?.name):'Сценарий не выполняется'}</span>
 <strong class="typography-label-smallest">Последние измерения</strong>
 <div class="table-wrap"><table class="data-table"><thead><tr><th>Время</th><th>Уровень</th><th>Темп.</th><th>Вода</th></tr></thead><tbody>${history}</tbody></table></div>
 <strong class="typography-label-smallest">События</strong>${eventRows||'<span class="typography-body-smallest">Нет событий</span>'}</section>`;
}
function replaceTelemetry(selector,markup){
 const element=document.querySelector(selector);if(!element)return;
 const active=document.activeElement;
 const focus=element.contains(active)?['data-dt-industrial','data-dt-sensor','data-dt-scenario'].find(k=>active.hasAttribute(k)):null;
 const value=focus?active.getAttribute(focus):null;
 element.outerHTML=markup;
 if(focus)document.querySelector(selector)?.querySelectorAll('['+focus+']').forEach(b=>{if(b.getAttribute(focus)===value&&!b.disabled)b.focus({preventScroll:true});});
}
function refreshTelemetry(){
 if(!telemetry.has(current))return;
 const r=telemetry.read(current),slider=$('#dt-fill'),label=$('#dt-fill-value');
 if(slider){slider.disabled=r.quality==='stale';if(document.activeElement!==slider)slider.value=r.levelPct;slider.closest('.range-line')?.style.setProperty('--scenario-progress',r.levelPct+'%');}
 if(label)label.textContent=r.levelPct+'%';
 const scroll=drawerBody.scrollTop;
 replaceTelemetry('.dt3-industrial-summary',telemetrySummary(current));
 if(industrialOpen)replaceTelemetry('.dt3-industrial-detail',telemetryDetail(current));
 drawerBody.scrollTop=scroll;
}
function chooseSensor(id,sensor){
 if(current!==id||!telemetry.has(id)||!Object.hasOwn(sensorNames,sensor))return;
 const opened=industrialOpen;industrialOpen=true;selectedSensor=sensor;
 if(!opened)render();
 scene?.showTankDetail(id,decoratedReading(telemetry.read(id)),sensor);
 refreshTelemetry();
}
function syncReading(reading){
 if(!reading)return;
 const node=nodes.get(reading.id);if(!node)return;
 node.fill=reading.levelPct;
 scene?.setFill(reading.id,reading.levelPct);scene?.setTankAlert(reading.id,assessDemoReading(reading).tone);
 if(current===reading.id){
  scene?.showTankDetail(reading.id,decoratedReading(reading),selectedSensor);
   }
 refreshTelemetry();
}
function runScenario(kind){
 if(!telemetry.has(current))return;
 try{
  if(kind==='stop'){telemetry.stop();refreshTelemetry();}
  else if(kind==='reset')syncReading(telemetry.reset(current));
  else syncReading(telemetry.start(current,kind));
 }catch(e){const note=document.querySelector('[data-dt-scenario-note]');if(note)note.textContent=e.message;}
}
const currentSiteTheme=()=>document.documentElement.dataset.theme||document.body.dataset.theme||'light';
function syncSceneTheme(){scene?.setTheme(currentSiteTheme()==='dark'?'dark':'light');}
const searchMount=$('#dt-search-mount');
searchMount.innerHTML=window.BNTUI.renderScopedSearch({id:'dt-search',label:'Поиск объектов терминала',placeholder:'Введите наименование',options:[{value:'all',label:'Всё'},{value:'zone',label:'Зоны'},{value:'tank',label:'Резервуары'},{value:'equipment',label:'Оборудование'}],scope:'all'});
const searchForm=searchMount.querySelector('[data-scoped-search]'),searchScope=searchMount.querySelector('[data-ui-dropdown]');
let searchQuery='';
const zoneSelectButton=$('#dt-reset'),zoneSelectMenu=$('#dt-zone-select-list'),zoneSelectLabel=zoneSelectButton?.querySelector('[data-zone-select-label]');
const workspace=$('.dt3-workspace');
const drawerBody=$('#dt-drawer-body'),drawerListGroup=$('.layout-drawer-list-group'),drawerMenu=$('#dt-drawer-menu');
const zoomControl=$('[data-dt-zoom]'),zoomRange=$('#dt-zoom-range'),zoomValue=$('#dt-zoom-value');
const focusLine=$('.dt3-focus-line'),viewMount=$('#dt-view-select-mount');
const legendToggle=$('#dt-legend-toggle'),legendPanel=$('#dt-legend'),motionButton=$('#dt-motion'),motionLabel=$('#dt-motion-label');
let zoomPercent=100;
function getScope(){return searchScope.dataset.value||'all';}
function closeScope(){window.BNTUI.setDropdownOpen(searchScope,false);}
function closeZoneSelect(){window.BNTUI.setDropdownOpen(zoneSelectButton?.closest('[data-ui-dropdown]'),false);}
function renderZoneSelect(zone,node){if(!zoneSelectMenu||!zoneSelectLabel)return;const selectedId=node.id==='terminal'?'terminal':zone?.id||node.id;const zones=[...nodes.values()].filter(n=>n.type==='zone');zoneSelectMenu.innerHTML=window.BNTUI.renderDropdownOptions([{value:'terminal',label:'Весь терминал'},...zones.map(item=>({value:item.id,label:item.name}))],selectedId);window.BNTUI.syncDropdown(zoneSelectButton.closest('[data-ui-dropdown]'),selectedId);}
function setZoomUi(value){if(!zoomControl||!zoomRange)return;const min=Number(zoomRange.min)||50,max=Number(zoomRange.max)||150,progress=(value-min)/(max-min)*100;zoomControl.style.setProperty('--zoom-progress',`${Math.max(0,Math.min(100,progress))}%`);zoomRange.value=String(value);zoomRange.setAttribute('aria-valuetext',`${value} процентов`);if(zoomValue)zoomValue.textContent=`${value}%`;}
function applyZoom(value){if(!zoomRange)return;const min=Number(zoomRange.min)||50,max=Number(zoomRange.max)||150,step=Number(zoomRange.step)||5,next=Math.max(min,Math.min(max,Math.round(Number(value)/step)*step));if(scene&&next!==zoomPercent)scene.zoom(zoomPercent/next);zoomPercent=next;setZoomUi(next);}
function error(message){$('#dt-loading').hidden=true;$('#dt-scene-error').hidden=false;$('#dt-scene-error p').textContent=message;}
function updateDrawerScrollFades(){window.BNTUI.updateWorkspace(workspace);}
function setView(value,{apply=true}={}){const selected=viewOptions.find(option=>option.dataset.dtView===value)||viewOptions[0];if(!selected)return;if(apply)scene?.view(selected.dataset.dtView);}
function setLegendOpen(open){if(!legendToggle||!legendPanel)return;legendPanel.hidden=!open;legendToggle.classList.toggle('is-open',open);legendToggle.setAttribute('aria-expanded',String(open));legendToggle.setAttribute('aria-label',open?'Скрыть легенду':'Показать легенду');}
function setMotionLabel(animating){const text=animating?'Пауза движения':'Запустить движение';if(motionLabel)motionLabel.textContent=text;motionButton?.classList.toggle('is-animating',animating);motionButton?.setAttribute('aria-label',text);motionButton?.setAttribute('title',text);}
viewport.addEventListener('scene-error',e=>error(e.detail));
function zoneOf(id){return ancestors(nodes,id).find(n=>n.type==='zone');}
function riskTone(node){const tones=[['red','orange'].includes(node.asset?.tone)?node.asset.tone:'',...descendants(nodes,node.id).map(riskTone)].filter(Boolean);return tones.includes('red')||tones.includes('error')?'error':tones.includes('orange')||tones.includes('warning')?'warning':'';}
function focusTone(node){const tone=riskTone(node);if(tone)return tone;return descendants(nodes,node.id).length?'mixed':'positive';}
function isRisk(node){return Boolean(riskTone(node));}
function matchesScope(node,scope){return scope==='all'||node.type===scope||(scope==='equipment'&&!['terminal','zone','tank'].includes(node.type));}
const itemBadgeIcon='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.33366 3.25H16.6667C16.9098 3.25 17.1432 3.34665 17.3151 3.51855C17.4869 3.69045 17.5837 3.92395 17.5837 4.16699V15.833C17.5837 16.076 17.4869 16.3096 17.3151 16.4814C17.1432 16.6534 16.9098 16.75 16.6667 16.75H3.33366C3.09055 16.75 2.85713 16.6534 2.68523 16.4814C2.51332 16.3095 2.41667 16.0761 2.41667 15.833V4.16699C2.41667 3.92388 2.51332 3.69046 2.68523 3.51855C2.85713 3.34665 3.09055 3.25 3.33366 3.25ZM7.86589 6.75C7.58041 6.75913 7.30267 6.8459 7.06218 7C6.82192 7.15399 6.62723 7.36972 6.49968 7.625L3.58366 13.459C3.46301 13.7004 3.40544 13.9686 3.41765 14.2383C3.42986 14.5079 3.51101 14.7704 3.653 15C3.79497 15.2294 3.99348 15.4185 4.22917 15.5498C4.46478 15.681 4.72999 15.749 4.99968 15.749V15.75H15.0007C15.2841 15.7498 15.5624 15.6737 15.8063 15.5293C15.9893 15.4209 16.1477 15.2764 16.2731 15.1064L16.3874 14.9287C16.5229 14.682 16.5905 14.4034 16.5827 14.1221C16.5749 13.8409 16.4923 13.5668 16.3434 13.3281L16.3395 13.3232L14.2223 9.98926C14.0885 9.77812 13.9063 9.60192 13.6911 9.47461C13.4754 9.34702 13.2322 9.27229 12.9821 9.25684C12.7322 9.24146 12.4822 9.28574 12.2526 9.38574C12.0229 9.4858 11.8198 9.63841 11.6608 9.83203V9.83301L11.0563 10.5703L9.28777 7.53906H9.28679C9.14596 7.28977 8.93965 7.08351 8.68913 6.94434C8.43781 6.80477 8.15286 6.73729 7.86589 6.75ZM12.0837 5.08301C11.5534 5.08301 11.0446 5.29408 10.6696 5.66895C10.2946 6.04394 10.0838 6.55269 10.0837 7.08301C10.0837 7.47857 10.2008 7.86544 10.4206 8.19434C10.6403 8.52321 10.9526 8.77928 11.318 8.93066C11.6834 9.08201 12.0854 9.12204 12.4733 9.04492C12.8613 8.96775 13.218 8.77678 13.4977 8.49707C13.7772 8.21746 13.9674 7.86138 14.0446 7.47363C14.1217 7.08582 14.0826 6.6837 13.9313 6.31836C13.7799 5.95291 13.5229 5.63968 13.194 5.41992C12.8653 5.20045 12.4789 5.08307 12.0837 5.08301Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>';
const itemChevron='<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 18L15 12L9 6" stroke="currentColor" stroke-width="1.5" stroke-miterlimit="10" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
const navActionIcon=id=>`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><use href="/assets/icons/navigation.svg#${id}"></use></svg>`;
const actionIcons={
 passport:`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M11.6667 18.3346H8.33335C5.19066 18.3346 3.61931 18.3346 2.643 17.3583C1.66669 16.382 1.66669 14.8107 1.66669 11.668V8.33464C1.66669 5.19194 1.66669 3.62059 2.643 2.64428C3.61931 1.66797 5.19893 1.66797 8.35818 1.66797C8.86319 1.66797 9.26785 1.66797 9.60836 1.68185C9.59715 1.74846 9.59128 1.81641 9.59105 1.88511L9.58335 4.24711C9.58328 5.16136 9.58321 5.96934 9.67077 6.6206C9.76568 7.32653 9.98361 8.03236 10.5597 8.60841C11.1357 9.18447 11.8415 9.40239 12.5475 9.4973C13.1987 9.58486 14.0067 9.5848 14.921 9.58473L15 9.58472H18.2979C18.3334 10.0299 18.3334 10.5764 18.3334 11.3037V11.668C18.3334 14.8107 18.3334 16.382 17.357 17.3583C16.3807 18.3346 14.8094 18.3346 11.6667 18.3346ZM4.37502 12.0846C4.37502 11.7395 4.65484 11.4596 5.00002 11.4596H11.6667C12.0119 11.4596 12.2917 11.7395 12.2917 12.0846C12.2917 12.4298 12.0119 12.7096 11.6667 12.7096H5.00002C4.65484 12.7096 4.37502 12.4298 4.37502 12.0846ZM4.37502 15.0013C4.37502 14.6561 4.65484 14.3763 5.00002 14.3763H9.58335C9.92853 14.3763 10.2084 14.6561 10.2084 15.0013C10.2084 15.3465 9.92853 15.6263 9.58335 15.6263H5.00002C4.65484 15.6263 4.37502 15.3465 4.37502 15.0013Z" fill="currentColor"/><path d="M16.1265 6.34851L12.8275 3.37943C11.8876 2.53354 11.4176 2.11059 10.841 1.88932L10.8334 4.16806C10.8334 6.13224 10.8334 7.11434 11.4435 7.72453C12.0537 8.33472 13.0358 8.33472 15 8.33472H17.9834C17.6813 7.74787 17.1403 7.261 16.1265 6.34851Z" fill="currentColor"/></svg>`,
 repair:`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M13.7657 13.7498C13.9116 13.636 14.0438 13.5038 14.3084 13.2392L17.6062 9.9414C17.6859 9.86167 17.6495 9.72435 17.5429 9.68739C17.1537 9.55234 16.6473 9.29878 16.1736 8.8251C15.6999 8.35142 15.4464 7.84504 15.3113 7.45577C15.2744 7.34924 15.137 7.31275 15.0573 7.39249L11.7595 10.6903C11.4949 10.9549 11.3627 11.0871 11.2489 11.233C11.1147 11.405 10.9997 11.5911 10.9058 11.7881C10.8263 11.955 10.7671 12.1325 10.6488 12.4874L10.4959 12.946L10.2529 13.6752L10.025 14.3589C9.96674 14.5336 10.0122 14.7261 10.1424 14.8563C10.2726 14.9865 10.4651 15.032 10.6398 14.9737L11.3235 14.7458L12.0527 14.5028L12.5113 14.3499C12.8662 14.2316 13.0437 14.1724 13.2106 14.0929C13.4076 13.999 13.5937 13.884 13.7657 13.7498Z" fill="currentColor"/><path d="M18.6388 8.90885C19.3426 8.20498 19.3426 7.06379 18.6388 6.35993C17.9349 5.65607 16.7937 5.65607 16.0898 6.35993L15.9838 6.46595C15.8815 6.56826 15.8352 6.71117 15.8607 6.85358C15.8768 6.94317 15.9066 7.07414 15.9608 7.23043C16.0693 7.54298 16.274 7.95327 16.6597 8.33896C17.0454 8.72466 17.4557 8.92943 17.7683 9.03787C17.9246 9.09209 18.0555 9.1219 18.1451 9.13798C18.2875 9.16354 18.4304 9.11718 18.5327 9.01487L18.6388 8.90885Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.47631 2.64428C2.5 3.62059 2.5 5.19194 2.5 8.33463V11.668C2.5 14.8107 2.5 16.382 3.47631 17.3583C4.45262 18.3346 6.02397 18.3346 9.16667 18.3346H10.8333C13.976 18.3346 15.5474 18.3346 16.5237 17.3583C17.4843 16.3977 17.4997 14.8609 17.5 11.818L15.1514 14.1666C14.9266 14.3916 14.7425 14.5758 14.5346 14.738C14.2909 14.928 14.0273 15.091 13.7484 15.2239C13.5104 15.3373 13.2632 15.4196 12.9615 15.5201L11.0351 16.1622C10.4113 16.3701 9.7235 16.2078 9.25852 15.7428C8.79355 15.2778 8.6312 14.5901 8.83914 13.9663L9.06705 13.2825L9.46298 12.0947L9.48124 12.0399C9.58171 11.7381 9.66399 11.491 9.77745 11.2529C9.91037 10.974 10.0733 10.7104 10.2633 10.4668C10.4255 10.2588 10.6098 10.0747 10.8347 9.84989L14.1734 6.51121L15.1 5.58467L15.206 5.47865C15.8022 4.88248 16.5836 4.58448 17.365 4.58464C17.2389 3.72584 16.9951 3.1157 16.5237 2.64428C15.5474 1.66797 13.976 1.66797 10.8333 1.66797H9.16667C6.02397 1.66797 4.45262 1.66797 3.47631 2.64428ZM6.04167 7.5013C6.04167 7.15612 6.32149 6.8763 6.66667 6.8763H12.0833C12.4285 6.8763 12.7083 7.15612 12.7083 7.5013C12.7083 7.84648 12.4285 8.1263 12.0833 8.1263H6.66667C6.32149 8.1263 6.04167 7.84648 6.04167 7.5013ZM6.04167 10.8346C6.04167 10.4895 6.32149 10.2096 6.66667 10.2096H8.75C9.09518 10.2096 9.375 10.4895 9.375 10.8346C9.375 11.1798 9.09518 11.4596 8.75 11.4596H6.66667C6.32149 11.4596 6.04167 11.1798 6.04167 10.8346ZM6.04167 14.168C6.04167 13.8228 6.32149 13.543 6.66667 13.543H7.91667C8.26184 13.543 8.54167 13.8228 8.54167 14.168C8.54167 14.5131 8.26184 14.793 7.91667 14.793H6.66667C6.32149 14.793 6.04167 14.5131 6.04167 14.168Z" fill="currentColor"/></svg>`,
 risk:`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M16.6666 11.4596C16.6666 11.1145 16.3868 10.8346 16.0416 10.8346H13.5416C13.1965 10.8346 12.9166 11.1145 12.9166 11.4596V17.0846H11.6666V3.54297C11.6666 2.93604 11.6653 2.54373 11.6265 2.25466C11.59 1.98357 11.5312 1.8986 11.4836 1.85103C11.436 1.80345 11.351 1.74461 11.08 1.70816C10.7909 1.6693 10.3986 1.66797 9.79165 1.66797C9.18472 1.66797 8.7924 1.6693 8.50334 1.70816C8.23225 1.74461 8.14728 1.80345 8.0997 1.85103C8.05213 1.8986 7.99328 1.98357 7.95684 2.25466C7.91797 2.54373 7.91665 2.93604 7.91665 3.54297V17.0846H6.66665V7.29297C6.66665 6.94779 6.38682 6.66797 6.04165 6.66797H3.54165C3.19647 6.66797 2.91665 6.94779 2.91665 7.29297V17.0846H1.66665H1.45831C1.11314 17.0846 0.833313 17.3645 0.833313 17.7096C0.833313 18.0548 1.11314 18.3346 1.45831 18.3346H18.125C18.4702 18.3346 18.75 18.0548 18.75 17.7096C18.75 17.3645 18.4702 17.0846 18.125 17.0846H17.9166H16.6666V11.4596Z" fill="currentColor"/></svg>`,
 procurement:navActionIcon('nav-procurement-solid'),
 logistics:navActionIcon('nav-logistics-outline')
};
const viewIcons={
 iso:`<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M17.5 14.0225V9.30027C17.5 8.43062 17.5 7.9958 17.2641 7.66844C17.0735 7.40399 16.7676 7.26344 16.2222 7.07422C16.1107 8.41272 15.6674 9.77965 14.9713 10.976C14.1607 12.369 12.957 13.6145 11.4142 14.2875C10.515 14.6798 9.48498 14.6798 8.58585 14.2875C7.04303 13.6145 5.83932 12.369 5.02874 10.976C4.50071 10.0686 4.11817 9.063 3.91551 8.04614C3.59673 7.99919 3.35208 8.02328 3.14097 8.14106C3.05674 8.18806 2.97823 8.24464 2.90701 8.30969C2.5 8.68143 2.5 9.37264 2.5 10.755V14.8631C2.5 15.7328 2.5 16.1676 2.73595 16.495C2.97189 16.8223 3.38441 16.9598 4.20943 17.2349L4.52907 17.3414C5.84322 17.7794 6.50029 17.9985 7.1724 17.9997C7.37483 18.0001 7.57702 17.9858 7.77736 17.9568C8.44253 17.8604 9.06742 17.548 10.3172 16.9231C11.2749 16.4442 11.7538 16.2048 12.2625 16.0937C12.441 16.0547 12.6219 16.0275 12.804 16.0123C13.3229 15.9689 13.8464 16.0561 14.8934 16.2306C15.9546 16.4075 16.4851 16.4959 16.8725 16.2734C17.004 16.1979 17.1207 16.099 17.2169 15.9817C17.5 15.6362 17.5 15.0983 17.5 14.0225Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M10 1.66797C7.23858 1.66797 5 3.79473 5 6.41822C5 9.02116 6.59583 12.0585 9.08567 13.1447C9.66609 13.3979 10.3339 13.3979 10.9143 13.1447C13.4042 12.0585 15 9.02116 15 6.41822C15 3.79473 12.7614 1.66797 10 1.66797ZM10 8.33464C10.9205 8.33464 11.6667 7.58844 11.6667 6.66797C11.6667 5.74749 10.9205 5.0013 10 5.0013C9.07953 5.0013 8.33333 5.74749 8.33333 6.66797C8.33333 7.58844 9.07953 8.33464 10 8.33464Z" fill="currentColor"/></svg>`,
 top:`<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M1.66669 10.0013C1.66669 10.3224 1.92699 10.5827 2.24808 10.5827H3.82536C4.10067 13.5437 6.45763 15.9007 9.41862 16.176V17.7532C9.41862 18.0743 9.67892 18.3346 10 18.3346C10.3211 18.3346 10.5814 18.0743 10.5814 17.7532V16.176C13.5424 15.9007 15.8994 13.5437 16.1747 10.5827H17.752C18.0731 10.5827 18.3334 10.3224 18.3334 10.0013C18.3334 9.68021 18.0731 9.41991 17.752 9.41991H16.1747C15.8994 6.45892 13.5424 4.10195 10.5814 3.82665V2.24936C10.5814 1.92827 10.3211 1.66797 10 1.66797C9.67892 1.66797 9.41862 1.92827 9.41862 2.24936V3.82665C6.45763 4.10195 4.10067 6.45891 3.82536 9.41991H2.24808C1.92699 9.41991 1.66669 9.68021 1.66669 10.0013ZM7.09304 10.0013C7.09304 8.39582 8.39454 7.09433 10 7.09433C11.6055 7.09433 12.907 8.39582 12.907 10.0013C12.907 11.6068 11.6055 12.9083 10 12.9083C8.39454 12.9083 7.09304 11.6068 7.09304 10.0013Z" fill="currentColor"/><path d="M8.25583 10.0013C8.25583 9.03801 9.03673 8.25712 10 8.25712C10.9633 8.25712 11.7442 9.03801 11.7442 10.0013C11.7442 10.9646 10.9633 11.7455 10 11.7455C9.03673 11.7455 8.25583 10.9646 8.25583 10.0013Z" fill="currentColor"/></svg>`,
 plan:`<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2.03024 4.28758C1.66669 4.70141 1.66669 5.41093 1.66669 6.82998V14.6577C1.66669 15.6627 1.66669 16.1652 1.92885 16.5435C2.19101 16.9218 2.64936 17.0807 3.56605 17.3985L4.64454 17.7724C5.22866 17.9749 5.67811 18.1307 6.05529 18.2311C6.30136 18.2965 6.5278 18.1034 6.5278 17.8488V5.22362C6.5278 5.01619 6.37472 4.84113 6.17366 4.79013C5.8493 4.70785 5.45941 4.57268 4.92503 4.38742C3.63066 3.93868 2.98347 3.71431 2.49103 3.94216C2.3162 4.02305 2.15932 4.14065 2.03024 4.28758Z" fill="currentColor"/><path d="M10.517 2.89933L9.23703 3.78683C8.77397 4.1079 8.43462 4.3432 8.14481 4.51096C8.00748 4.59047 7.91669 4.73429 7.91669 4.89299V17.4321C7.91669 17.7409 8.23667 17.9337 8.49682 17.7673C8.77605 17.5887 9.09577 17.367 9.48303 17.0985L10.763 16.211C11.2261 15.8899 11.5654 15.6546 11.8552 15.4869C11.9926 15.4074 12.0834 15.2635 12.0834 15.1048V2.56573C12.0834 2.2569 11.7634 2.06409 11.5032 2.23051C11.224 2.40912 10.9043 2.63082 10.517 2.89933Z" fill="currentColor"/><path d="M16.434 2.59931L15.3555 2.22542C14.7713 2.02289 14.322 1.8671 13.9447 1.76676C13.6987 1.70131 13.4722 1.89445 13.4722 2.14907V14.7742C13.4722 14.9816 13.6253 15.1567 13.8264 15.2077C14.1507 15.29 14.5407 15.4252 15.075 15.6104C16.3694 16.0591 17.0166 16.2835 17.509 16.0557C17.6838 15.9748 17.8407 15.8572 17.9698 15.7102C18.3334 15.2964 18.3334 14.5869 18.3334 13.1678V5.34011C18.3334 4.33512 18.3334 3.83263 18.0712 3.45432C17.809 3.07602 17.3507 2.91712 16.434 2.59931Z" fill="currentColor"/></svg>`,
 port:`<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M18.2409 5.97768C18.3334 7.02893 18.3334 8.33934 18.3334 10.0013C18.3334 13.446 18.3334 15.3804 17.5105 16.6274L12.5509 11.6678L18.2409 5.97768Z" fill="currentColor"/><path d="M16.6267 17.5114L11.6671 12.5517L5.97641 18.2422C7.02766 18.3346 8.33806 18.3346 10 18.3346C13.4453 18.3346 15.3798 18.3346 16.6267 17.5114Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M10 1.66797C13.9284 1.66797 15.8926 1.66797 17.113 2.88836C17.5329 3.30825 17.8083 3.81619 17.9889 4.46189L4.4606 17.9902C3.81491 17.8096 3.30697 17.5341 2.88708 17.1142C1.66669 15.8939 1.66669 13.9297 1.66669 10.0013C1.66669 6.07293 1.66669 4.10875 2.88708 2.88836C4.10746 1.66797 6.07165 1.66797 10 1.66797ZM4.58335 7.29907C4.58335 8.78646 5.51425 10.5221 6.96666 11.1428C7.30524 11.2875 7.6948 11.2875 8.03338 11.1428C9.48579 10.5221 10.4167 8.78646 10.4167 7.29907C10.4167 5.79993 9.11085 4.58464 7.50002 4.58464C5.88919 4.58464 4.58335 5.79993 4.58335 7.29907Z" fill="currentColor"/><path d="M8.75002 7.5013C8.75002 8.19166 8.19038 8.7513 7.50002 8.7513C6.80966 8.7513 6.25002 8.19166 6.25002 7.5013C6.25002 6.81095 6.80966 6.2513 7.50002 6.2513C8.19038 6.2513 8.75002 6.81095 8.75002 7.5013Z" fill="currentColor"/></svg>`
};
function renderViewSpeedDial(){
 if(!viewMount)return;
 viewMount.innerHTML=window.BNTUI?.speedDialSecondary?.({
  label:'\u0412\u0438\u0434',
  ariaLabel:'\u0412\u0438\u0434',
  className:'dt3-view-select speed-dial-secondary--up',
  rootAttributes:{id:'dt-view-select'},
  triggerAttributes:{id:'dt-view-trigger'},
  menuAttributes:{id:'dt-view-menu','aria-label':'\u0412\u0438\u0434 3D-\u0441\u0446\u0435\u043d\u044b'},
  items:[
   {label:'\u041e\u0431\u044a\u0451\u043c',icon:viewIcons.iso,attributes:{'data-dt-view':'iso'}},
   {label:'\u0412\u0438\u0434 \u0441\u0432\u0435\u0440\u0445\u0443',icon:viewIcons.top,attributes:{'data-dt-view':'top'}},
   {label:'\u041f\u043b\u0430\u043d \u0443\u0447\u0430\u0441\u0442\u043a\u0430',icon:viewIcons.plan,attributes:{'data-dt-view':'plan'}},
   {label:'\u0412\u0435\u0441\u044c \u043f\u043e\u0440\u0442',icon:viewIcons.port,attributes:{'data-dt-view':'port'}}
  ]
 })||'';
}
renderViewSpeedDial();
const viewTrigger=$('#dt-view-trigger'),viewMenu=$('#dt-view-menu'),viewOptions=[...document.querySelectorAll('[data-dt-view]')];
const renderSpeedDial=actions=>window.BNTUI?.speedDialSecondary?.({items:actions})||'';
const closeSpeedDials=()=>window.BNTUI?.closeSpeedDials?.();
function row(node){const a=node.asset,tone=riskTone(node),caption=`${a?a.status:node.type==='zone'?`${node.children.length} объектов`:node.type==='tank'?`${node.product} · ${node.fill}%`:node.illustrative?'Демонстрационное оборудование':labels[node.type]}${node.children.length&&node.type!=='zone'?` · ${node.children.length} узла`:''}`;return window.BNTUI.renderWorkspaceItem({label:node.name,caption,icon:itemBadgeIcon,actionIcon:itemChevron,attributes:{'data-node':node.id,'data-risk':String(Boolean(tone)),'data-risk-tone':tone}});}
function metric(label,value){return `<div><span>${escape(label)}</span><strong>${escape(value)}</strong></div>`;}
function metrics(items){return `<div class="dt3-metrics scenario-impact">${items.map(item=>metric(item[0],item[1])).join('')}</div>`;}
function sectionTitle(label,count){return `<span class="dt3-section-title__text">${escape(label)}</span><span class="dt3-section-title__dot" aria-hidden="true">·</span><span class="dt3-section-title__count">${escape(count)}</span>`;}
function statusPill(label,tone='model'){return window.BNTUI.badge(label,({model:'purple','product-gas':'neutral','product-diesel':'mustard','product-gasoline':'turquoise','product-oil':'purple'})[tone]||tone);}
function productTone(product){const value=String(product||'').toLocaleLowerCase('ru');if(value.includes('диз'))return 'product-diesel';if(value.includes('бенз'))return 'product-gasoline';if(value.includes('неф'))return 'product-oil';if(value.includes('газ'))return 'product-gas';return 'model';}
function productPill(product){return statusPill(product,productTone(product));}
function pillRow(items){return `<div class="scenario-source-row">${items.filter(Boolean).join('')}</div>`;}
function infoText(node,asset){
 if(asset)return `${asset.location} · ${asset.model}. Показатели из демонстрационного реестра Batumi Oil Terminal.`;
 if(node.type==='terminal')return 'Выберите зону терминала на модели или из выпадающего списка. Откройте резервуар и связанное с ним оборудование для просмотра подробной информации.';
 if(node.type==='zone')return 'Границы и размещение оборудования показаны условно. Выберите объект для детального просмотра.';
 if(node.type==='building')return 'Контур здания перенесён со спутникового снимка. Назначение и высота требуют сверки с паспортом объекта.';
 if(node.type==='tank')return 'Демонстрационный резервуар. Технические показатели не подключены к реестру. Наполнение изменяет только 3D-визуализацию, без записи в реестр.';
 return node.note||'Демонстрационная компоновка. Паспорт и технические показатели не заведены.';
}
const breadcrumbSeparator='<span class="context-separator" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M6 12.0564L10.0878 4" stroke="currentColor" stroke-width="1.5" stroke-miterlimit="10" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></span>';
function render(){
 const node=nodes.get(current),asset=node.asset,query=searchQuery,scope=getScope();
 const path=ancestors(nodes,current);
 $('#dt-breadcrumbs').innerHTML=path.map((n,i)=>`<span class="breadcrumb-segment">${i?breadcrumbSeparator:''}${n.id===current?`<span class="typography-body-smallest" aria-current="location">${escape(n.code)}</span>`:`<button class="dt3-breadcrumb-link typography-body-smallest" type="button" data-node="${escape(n.id)}">${escape(n.id==='terminal'?'Терминал':n.code)}</button>`}</span>`).join('');
 $('#dt-drawer-type').textContent=labels[node.type];$('#dt-drawer-title').textContent=node.name;$('#dt-focus-label').textContent=node.name;if(focusLine)focusLine.dataset.focusTone=focusTone(node);$('#dt-drawer-info-text').textContent=infoText(node,asset);
 const zone=zoneOf(current);$('#dt-zone-buttons').innerHTML='';renderZoneSelect(zone,node);
 let summary='',backAction='',actionItems=[];
 if(asset){const pills=[statusPill(asset.status,asset.tone)];if(node.type==='tank')pills.push(productPill(node.product));summary+=`${pillRow(pills)}${metrics([['Загрузка',asset.load+'%'],['Износ',asset.wear+'%'],['Следующее ТО',asset.nextService],['Расходы на ремонт',asset.cost]])}`;}
 else if(node.type==='terminal'){summary+=metrics([['Зоны',6],['Резервуары',tankDescriptors.length]]);}
 else if(node.type==='zone'){const all=descendants(nodes,node.id);summary+=metrics([['Резервуары',all.filter(n=>n.type==='tank').length],['Объекты с риском',all.filter(isRisk).length]]);}
 else if(node.type==='building'){summary+=metrics([['Высота · оценка',node.estimatedHeight+' м']]);}
 else if(node.type==='tank'){summary+=`${pillRow([productPill(node.product)])}<div class="range-line" style="--scenario-progress:${node.fill}%"><label for="dt-fill"><span>Наполнение · демо</span><b id="dt-fill-value">${node.fill}%</b></label><div class="scenario-range"><span class="scenario-range__track" aria-hidden="true"><span class="scenario-range__line"></span></span><input id="dt-fill" type="range" min="0" max="100" value="${node.fill}" ${telemetry.read(node.id).quality==='stale'?'disabled':''} aria-label="Демонстрационное наполнение резервуара"></div></div>`;}
 if(node.type==='tank')summary+=telemetrySummary(node.id);
 if(asset?.recommendation)summary+=`<div class="decision-note">${escape(asset.recommendation)}</div>`;
 let list=node.children.map(id=>nodes.get(id)),heading=node.type==='terminal'?'Зоны терминала':node.type==='zone'?'Объекты зоны':node.type==='tank'?'Оборудование резервуара':'Состав оборудования';
 if(query||riskOnly||scope!=='all'){list=[...nodes.values()].filter(n=>n.id!=='terminal'&&matchesScope(n,scope)&&(!riskOnly||isRisk(n))&&(!query||`${n.name} ${n.code} ${n.asset?.internal||''}`.toLocaleLowerCase('ru').includes(query)));heading=riskOnly?'Объекты с риском':scope==='zone'?'Зоны':scope==='tank'?'Резервуары':scope==='equipment'?'Оборудование':'Результаты поиска';}
 const showList=list.length||query||riskOnly||scope!=='all';
 $('#dt-drawer-summary').innerHTML=summary;
 $('#dt-drawer-summary').hidden=!summary;
 $('#dt-drawer-section-title').innerHTML=showList?sectionTitle(heading,list.length):'';
 $('#dt-drawer-section-title').hidden=!showList;
 drawerListGroup.hidden=!showList&&!(node.type==='tank'&&industrialOpen);
 document.querySelector('.layout-drawer-content > .dt3-back')?.remove();
 if(node.parent)backAction=`<button class="dt3-back button-smallest-ghost typography-button-smallest" type="button" data-node="${escape(node.parent)}"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10.7325 7.56152C11.0426 7.28694 11.0714 6.81294 10.7968 6.50282C10.5222 6.1927 10.0482 6.16389 9.73811 6.43848L10.2353 7L10.7325 7.56152ZM6 10.75L5.50282 10.1885C5.34204 10.3308 5.25 10.5353 5.25 10.75C5.25 10.9647 5.34204 11.1692 5.50282 11.3115L6 10.75ZM9.73811 15.0615C10.0482 15.3361 10.5222 15.3073 10.7968 14.9972C11.0714 14.6871 11.0426 14.2131 10.7325 13.9385L10.2353 14.5L9.73811 15.0615ZM6.70588 10C6.29167 10 5.95588 10.3358 5.95588 10.75C5.95588 11.1642 6.29167 11.5 6.70588 11.5V10.75V10ZM17.25 17C17.25 17.4142 17.5858 17.75 18 17.75C18.4142 17.75 18.75 17.4142 18.75 17H18H17.25ZM10.2353 7L9.73811 6.43848L5.50282 10.1885L6 10.75L6.49718 11.3115L10.7325 7.56152L10.2353 7ZM6 10.75L5.50282 11.3115L9.73811 15.0615L10.2353 14.5L10.7325 13.9385L6.49718 10.1885L6 10.75ZM6.70588 10.75V11.5H12.3529V10.75V10H6.70588V10.75ZM12.3529 10.75V11.5C15.1457 11.5 17.25 13.4861 17.25 15.75H18H18.75C18.75 12.4914 15.7974 10 12.3529 10V10.75ZM18 15.75H17.25V17H18H18.75V15.75H18Z" fill="currentColor"/></svg><span>${escape(nodes.get(node.parent).name)}</span></button>`;
 drawerBody.innerHTML=(node.type==='tank'&&industrialOpen?telemetryDetail(node.id):'')+(showList?(list.length?`<div class="layout-list">${list.map(row).join('')}</div>`:window.BNTUI.renderEmptyState('Ничего не найдено. Попробуйте код или название объекта.',{size:'smallest'})):'');
 if(backAction)drawerListGroup.insertAdjacentHTML('afterend',backAction);
 requestAnimationFrame(updateDrawerScrollFades);
 if(asset)actionItems=[{href:window.BNTShell.routeHref(`/equipment-detail?id=${encodeURIComponent(asset.id)}`),label:'Паспорт',icon:actionIcons.passport},{href:`/toir?action=repair&asset=${encodeURIComponent(asset.name)}`,label:'Заявка ТОиР',icon:actionIcons.repair},{href:'/analytics',label:'Прогноз и риски',icon:actionIcons.risk},{href:'/procurement',label:'ЗИП и закупки',icon:actionIcons.procurement}];
 else if(node.module)actionItems=[{href:node.module,label:node.module==='/logistics'?'Логистика':'Закупки и склад',icon:node.module==='/logistics'?actionIcons.logistics:actionIcons.procurement}];
 drawerMenu.innerHTML=renderSpeedDial(actionItems);
 drawerMenu.hidden=!actionItems.length;
}
function select(id,{focus=true,history=true}={}){
 if(!nodes?.has(id))return;
 if(current!==id){industrialOpen=false;selectedSensor='all';}current=id;riskOnly=false;$('#dt-risks').setAttribute('aria-pressed','false');window.BNTUI.syncDropdown(searchScope,'all');window.BNTUI.applyScopedSearch(searchForm,{reset:true});
 scene?.select(id,focus);if(telemetry.has(id))scene?.showTankDetail(id,decoratedReading(telemetry.read(id)),selectedSensor);else scene?.clearTankDetail();render();drawerBody.scrollTop=0;requestAnimationFrame(updateDrawerScrollFades);
 if(history){const url=new URL(location.href);if(id==='terminal')url.searchParams.delete('object');else url.searchParams.set('object',id);window.history.replaceState(null,'',url);}
}
document.querySelector('.dt3-workspace').addEventListener('click',e=>{const btn=e.target.closest('[data-node]');if(btn){select(btn.dataset.node);return;}const toggle=e.target.closest('[data-dt-industrial]');if(toggle){industrialOpen=!industrialOpen;render();return;}const sensor=e.target.closest('[data-dt-sensor]');if(sensor&&telemetry.has(current)){chooseSensor(current,sensor.dataset.dtSensor);return;}const scenario=e.target.closest('[data-dt-scenario]');if(scenario)runScenario(scenario.dataset.dtScenario);});
searchForm.addEventListener('scopedsearchchange',event=>{searchQuery=event.detail.query.toLocaleLowerCase('ru');render();});
searchScope.querySelector('.ui-dropdown__trigger').addEventListener('click',()=>{closeZoneSelect();closeSpeedDials();});
zoneSelectButton.addEventListener('click',()=>{closeScope();closeSpeedDials();});
zoneSelectButton.closest('[data-ui-dropdown]').addEventListener('change',e=>{select(e.currentTarget.dataset.value);});
viewMenu?.addEventListener('click',e=>{const option=e.target.closest('[data-dt-view]');if(!option)return;setView(option.dataset.dtView);closeSpeedDials();viewTrigger?.focus();});
legendToggle?.addEventListener('click',()=>setLegendOpen(legendToggle.getAttribute('aria-expanded')!=='true'));
setView('iso',{apply:false});setLegendOpen(true);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.dt3-search-scope'))closeScope();if(!e.target.closest('.dt3-zone-dropdown'))closeZoneSelect();if(!e.target.closest('[data-speed-dial-secondary]'))closeSpeedDials();});
$('#dt-risks').addEventListener('click',()=>{riskOnly=!riskOnly;$('#dt-risks').setAttribute('aria-pressed',String(riskOnly));render();});
workspace.addEventListener('workspacechange',event=>{if(!event.detail.open)closeZoneSelect();});
$('#dt-plus').addEventListener('click',()=>applyZoom(zoomPercent+5));$('#dt-minus').addEventListener('click',()=>applyZoom(zoomPercent-5));zoomRange?.addEventListener('input',()=>applyZoom(Number(zoomRange.value)));setZoomUi(zoomPercent);
setMotionLabel(true);$('#dt-motion').addEventListener('click',()=>setMotionLabel(scene.pause()));
$('.layout-drawer-content').addEventListener('input',e=>{if(e.target.id!=='dt-fill')return;const fill=Number(e.target.value);if(!telemetry.has(current))return;if(telemetry.read(current).quality==='stale')return;const reading=telemetry.setLevel(current,fill,false);nodes.get(current).fill=fill;scene?.setFill(current,fill);scene?.setTankAlert(current,assessDemoReading(reading).tone);scene?.showTankDetail(current,decoratedReading(reading),selectedSensor);$('#dt-fill-value').textContent=fill+'%';e.target.closest('.range-line')?.style.setProperty('--scenario-progress',fill+'%');const summary=document.querySelector('.dt3-industrial-summary');if(summary)summary.outerHTML=telemetrySummary(current);});
$('.layout-drawer-content').addEventListener('change',e=>{if(e.target.id==='dt-fill'&&telemetry.has(current)&&telemetry.read(current).quality!=='stale')syncReading(telemetry.setLevel(current,Number(e.target.value)));});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const openSpeedDial=document.querySelector('[data-speed-dial-secondary] .speed-dial-secondary__trigger[aria-expanded="true"]');if(openSpeedDial){closeSpeedDials();return;}if(searchScope.classList.contains('is-open')){closeScope();return;}if(zoneSelectButton.getAttribute('aria-expanded')==='true'){closeZoneSelect();return;}if(legendToggle?.getAttribute('aria-expanded')==='true'){setLegendOpen(false);return;}if(current!=='terminal')select(nodes.get(current).parent||'terminal');});
const infoPopoverPortals=new WeakMap(),infoPopoverRoots=new WeakMap();
function getInfoPopover(infoRoot){return infoRoot?.querySelector('[data-analytics-info-popover]')||infoPopoverPortals.get(infoRoot)?.popover||null;}
function mountInfoPopover(infoRoot,infoPopover){let portal=infoPopoverPortals.get(infoRoot);if(!portal){const marker=document.createComment('dt3-info-popover');infoPopover.before(marker);portal={marker,popover:infoPopover};infoPopoverPortals.set(infoRoot,portal);infoPopoverRoots.set(infoPopover,infoRoot);}infoPopover.dataset.dt3InfoPopover=infoRoot.closest('.dt3-control-panel')?'control':'drawer';if(infoPopover.parentElement!==document.body)document.body.appendChild(infoPopover);}
function restoreInfoPopover(infoRoot,infoPopover){const portal=infoPopoverPortals.get(infoRoot);if(portal?.marker?.parentNode&&infoPopover.parentElement===document.body)portal.marker.after(infoPopover);}
function positionInfoPopover(infoRoot){const infoButton=infoRoot?.querySelector('[data-analytics-info-trigger]'),infoPopover=getInfoPopover(infoRoot);if(!infoButton||!infoPopover||infoPopover.hidden)return;const gap=8,margin=12;infoPopover.style.removeProperty('--dt3-popover-left');infoPopover.style.removeProperty('--dt3-popover-top');infoPopover.style.removeProperty('--dt3-popover-arrow-left');infoPopover.removeAttribute('data-dt3-popover-placement');const buttonRect=infoButton.getBoundingClientRect(),popoverRect=infoPopover.getBoundingClientRect(),viewportWidth=document.documentElement.clientWidth||window.innerWidth,viewportHeight=document.documentElement.clientHeight||window.innerHeight,popoverWidth=Math.min(popoverRect.width,viewportWidth-margin*2),popoverHeight=Math.min(popoverRect.height,viewportHeight-margin*2);let placement=buttonRect.top>=popoverHeight+gap+margin?'top':'bottom';if(placement==='bottom'&&buttonRect.bottom+gap+popoverHeight>viewportHeight-margin&&buttonRect.top>viewportHeight-buttonRect.bottom)placement='top';let left=buttonRect.left+buttonRect.width/2-popoverWidth/2,top=placement==='top'?buttonRect.top-popoverHeight-gap:buttonRect.bottom+gap;left=Math.min(Math.max(margin,left),viewportWidth-margin-popoverWidth);top=Math.min(Math.max(margin,top),viewportHeight-margin-popoverHeight);const arrowLeft=Math.min(Math.max(14,buttonRect.left+buttonRect.width/2-left),popoverWidth-14);infoPopover.style.setProperty('--dt3-popover-left',`${left}px`);infoPopover.style.setProperty('--dt3-popover-top',`${top}px`);infoPopover.style.setProperty('--dt3-popover-arrow-left',`${arrowLeft}px`);infoPopover.setAttribute('data-dt3-popover-placement',placement);}
function repositionOpenInfoPopovers(){document.querySelectorAll('[data-analytics-info-root]').forEach(infoRoot=>{const infoPopover=getInfoPopover(infoRoot);if(infoPopover&&!infoPopover.hidden)positionInfoPopover(infoRoot);});}
function setInfoOpen(infoRoot,open){const infoButton=infoRoot?.querySelector('[data-analytics-info-trigger]'),infoPopover=getInfoPopover(infoRoot);if(!infoButton||!infoPopover)return;if(open)mountInfoPopover(infoRoot,infoPopover);infoPopover.hidden=!open;infoButton.setAttribute('aria-expanded',String(open));if(open)positionInfoPopover(infoRoot);else{infoPopover.style.removeProperty('--dt3-popover-left');infoPopover.style.removeProperty('--dt3-popover-top');infoPopover.style.removeProperty('--dt3-popover-arrow-left');infoPopover.removeAttribute('data-dt3-popover-placement');restoreInfoPopover(infoRoot,infoPopover);}}
function closeInfoPopovers(exceptRoot=null){document.querySelectorAll('[data-analytics-info-root]').forEach(infoRoot=>{if(infoRoot!==exceptRoot)setInfoOpen(infoRoot,false);});}
document.addEventListener('click',event=>{const infoClose=event.target.closest('[data-analytics-info-close]');if(infoClose){const infoPopover=infoClose.closest('[data-analytics-info-popover]');setInfoOpen(infoPopoverRoots.get(infoPopover)||infoClose.closest('[data-analytics-info-root]'),false);return;}const infoButton=event.target.closest('[data-analytics-info-trigger]');if(infoButton){const infoRoot=infoButton.closest('[data-analytics-info-root]'),infoPopover=getInfoPopover(infoRoot),shouldOpen=Boolean(infoPopover?.hidden);closeInfoPopovers(infoRoot);setInfoOpen(infoRoot,shouldOpen);return;}if(event.target.closest('[data-analytics-info-root]')||event.target.closest('[data-analytics-info-popover]'))return;closeInfoPopovers();});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeInfoPopovers();});
window.addEventListener('resize',repositionOpenInfoPopovers);
window.addEventListener('scroll',repositionOpenInfoPopovers,{passive:true});
drawerBody?.addEventListener('scroll',repositionOpenInfoPopovers,{passive:true});
// Assistant is local command dispatch, not a language model or industrial controller.
const assistantForm=$('#dt-command-form'),assistantInput=$('#dt-command-input'),assistantResult=$('#dt-command-result'),micButton=$('#dt-command-mic'),speakButton=$('#dt-command-speak');
let recognition=null,recognizing=false;
function reply(text){assistantResult.textContent=text;return text;}
function selectedTank(){
 for(let n=nodes.get(current);n;n=nodes.get(n.parent))if(n.type==='tank')return n;
 return null;
}
function executeCommand(input){
 const command=parseDemoCommand(input,nodes);
 if(command.type==='select'){select(command.id);return reply('Открыт объект: '+nodes.get(command.id).name);}
 if(command.type==='overview'){select('terminal');return reply('Общий вид терминала.');}
 if(command.type==='view'){setView(command.mode);return reply(scene?'Вид сверху.':'3D пока недоступно.');}
 if(command.type==='risk'){
  riskOnly=true;$('#dt-risks').setAttribute('aria-pressed','true');render();
  return reply('Открыт список объектов с рисками из демонстрационного реестра.');
 }
 if(command.type==='summary'||command.type==='sensor'){
  const tank=selectedTank();
  if(!tank)return reply('Сначала выберите резервуар. Например: «Покажи резервуар 3».');
  if(current!==tank.id)select(tank.id);
  const r=telemetry.read(tank.id),a=assessDemoReading(r);
  if(command.type==='sensor')chooseSensor(tank.id,command.sensor);
  return reply(tank.name+'. '+(command.type==='sensor'?sensorNames[command.sensor]+'. ':'')+'Демо: уровень '+r.levelPct+'%, температура '+r.temperatureC+' °C, вода '+r.waterMm+' мм. '+a.reason+'. Измерение: '+sampleTime(r)+'.');
 }
 if(command.type==='not-found'||command.type==='ambiguous')return reply('Объект не найден однозначно. Уточните код из списка оборудования.');
 return reply('Команда не поддерживается. Доступны только просмотр объектов, показаний и рисков.');
}
assistantForm?.addEventListener('submit',e=>{e.preventDefault();executeCommand(assistantInput.value);});
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(micButton){
 micButton.disabled=!Recognition;
 if(!Recognition)micButton.title='Распознавание речи недоступно; используйте текст';
 micButton.addEventListener('click',()=>{
  if(recognizing){recognition?.abort();return;}
  if(!Recognition)return;
  // Only explicit one-shot microphone use. The browser's recognition provider may use the network.
  try{
   recognition=new Recognition();recognition.lang='ru-RU';recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;
   const instance=recognition;
   recognition.onstart=()=>{recognizing=true;micButton.textContent='Стоп';reply('Слушаю команду…');};
   recognition.onresult=e=>{if(recognition!==instance)return;const text=e.results?.[0]?.[0]?.transcript||'';assistantInput.value=text;executeCommand(text);};
   recognition.onerror=()=>reply('Голос недоступен. Введите команду текстом.');
   recognition.onend=()=>{if(recognition!==instance)return;recognizing=false;recognition=null;micButton.textContent='Микрофон';};
   recognition.start();
  }catch{recognizing=false;recognition=null;micButton.textContent='Микрофон';reply('Не удалось открыть микрофон. Используйте текст.');}
 });
}
speakButton?.addEventListener('click',()=>{
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return reply('Озвучивание недоступно в браузере.');
 const voice=window.speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith('ru'));
 if(!voice)return reply('Локальный русский голос недоступен. Текст ответа остаётся доступным.');
 const u=new SpeechSynthesisUtterance(assistantResult.textContent);u.voice=voice;u.lang=voice.lang;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);
});
$('#dt-command-panel')?.addEventListener('toggle',e=>{if(!e.currentTarget.open&&recognition)recognition.abort();});
const fullscreenButton=$('#dt-fullscreen'),qualityButton=$('#dt-quality'),perfOutput=$('#dt-performance');
fullscreenButton?.addEventListener('click',async()=>{
 try{if(document.fullscreenElement===workspace)await document.exitFullscreen();else if(workspace.requestFullscreen)await workspace.requestFullscreen();else reply('Полноэкранный режим недоступен.');}
 catch{reply('Браузер не разрешил полноэкранный режим.');}
});
document.addEventListener('fullscreenchange',()=>{if(fullscreenButton)fullscreenButton.textContent=document.fullscreenElement===workspace?'Выйти из полного экрана':'Полный экран';});
function syncQuality(){
 if(!qualityButton)return;
 const high=new URL(location.href).searchParams.get('quality')==='high';
 qualityButton.textContent=high?'Графика: детально':'Графика: быстро';
 qualityButton.title='Изменить качество с перезагрузкой сцены';
}
qualityButton?.addEventListener('click',()=>{
 if(!window.confirm('Смена качества перезагрузит 3D и сбросит демонстрационные показания. Продолжить?'))return;
 const url=new URL(location.href);url.searchParams.set('quality',url.searchParams.get('quality')==='high'?'fast':'high');location.assign(url.href);
});
syncQuality();
let perfTimer=null;
if(perfOutput&&new URL(location.href).searchParams.get('debug3d')==='1'){
 perfOutput.hidden=false;
 perfTimer=setInterval(()=>{const d=scene?.diagnostics();if(d)perfOutput.textContent='3D '+d.quality+' · первый кадр '+Math.round(d.firstFrameMs??0)+' мс · CPU отрисовки '+d.lastDrawMs.toFixed(1)+' мс · вызовы '+(d.drawCalls??'—')+' · отложено '+d.deferredEquipment;},1000);
}
window.addEventListener('pagehide',e=>{recognition?.abort();window.speechSynthesis?.cancel();if(!e.persisted&&perfTimer)clearInterval(perfTimer);});

const initial=new URL(location.href).searchParams.get('object')||new URL(location.href).searchParams.get('id')||'terminal';
select(nodes.has(initial)?initial:'terminal',{history:false,focus:initial!=='terminal'});
telemetryTimer=setInterval(()=>{const reading=telemetry.tick();if(reading)syncReading(reading);},1000);
window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(telemetryTimer);themeObserver?.disconnect();scene?.dispose();}});
const cameraButtons=[...document.querySelectorAll('.dt3-view-select button,#dt-motion,.dt3-zoom button,.dt3-zoom input')];
cameraButtons.forEach(button=>button.disabled=true);
try {
 const {createTerminalScene}=await import('/assets/3d/terminal-scene-realistic.js?v=11014');
 scene=createTerminalScene(viewport,id=>select(id),undefined,{onSensor:chooseSensor});
 syncSceneTheme();
 themeObserver=new MutationObserver(syncSceneTheme);
 themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 themeObserver.observe(document.body,{attributes:true,attributeFilter:['data-theme']});
 scene.bind(nodes);scene.select(current,current!=='terminal');if(telemetry.has(current))scene.showTankDetail(current,decoratedReading(telemetry.read(current)),selectedSensor);
 cameraButtons.forEach(button=>button.disabled=false);
 setMotionLabel(scene.animating);
 $('#dt-loading').hidden=true;
} catch(e) {
 console.error('BNT 3D initialization failed',e);
 error('В этом браузере недоступно 3D. Включите аппаратное ускорение и обновите страницу. Зоны и карточки доступны справа.');
}
