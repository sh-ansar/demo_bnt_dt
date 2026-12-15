// Read-only demonstration provider; no production I/O. A real adapter must implement the same reading/quality/time contract.
export function createDemoTelemetry(nodes,now=()=>Date.now()){
  const base=new Map(),values=new Map(),histories=new Map(),events=[];
  let running=null;
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const round=(x,n=1)=>Math.round(x*10**n)/10**n;
  const copy=x=>({...x,temperatures:[...x.temperatures]});
  function requireTank(id){if(!values.has(id))throw new Error("Unknown demonstration tank");return values.get(id);}
  function log(id,kind,message){events.push({id,kind,message,at:now(),source:"simulation"});if(events.length>60)events.shift();}
  function store(id,reading,record=true){values.set(id,reading);if(record){const h=histories.get(id);h.push(copy(reading));if(h.length>60)h.shift();}return copy(reading);}
  for(const node of nodes.values()){
    if(node.type!=="tank")continue;
    const index=Number(node.tankIndex)||1;
    const level=clamp(Number.isFinite(Number(node.fill))?Number(node.fill):0,0,100);
    const temperature=round(22+(index%11)*.35);
    const reading={id:node.id,levelPct:level,temperatureC:temperature,temperatures:Array.from({length:8},(_,i)=>round(temperature+(i-3.5)*.18)),waterMm:12+index%17,quality:"simulated",source:"simulation",sampleAt:now(),scenario:"normal"};
    base.set(node.id,copy(reading));values.set(node.id,copy(reading));histories.set(node.id,[copy(reading)]);
  }
  function read(id){return copy(requireTank(id));}
  function reset(id){
    requireTank(id);if(running?.id===id)running=null;
    const reading={...copy(base.get(id)),sampleAt:now()};
    log(id,"reset","Демонстрационные показания восстановлены");
    return store(id,reading);
  }
  function setLevel(id,level,record=true){
    if(!Number.isFinite(level)||level<0||level>100)throw new Error("Level must be between 0 and 100");
    if(running?.id===id)running=null;
    const previous=requireTank(id);
    if(previous.quality==='stale')throw new Error('Восстановите связь перед изменением уровня');
    const reading={...copy(previous),levelPct:round(level),quality:"simulated",scenario:"manual",sampleAt:now()};
    if(record)log(id,"manual","Демонстрационный уровень изменён");
    return store(id,reading,record);
  }
  function start(id,kind){
    requireTank(id);
    if(!["fill","water","temperature","offline"].includes(kind))throw new Error("Unknown scenario");
    if(running)throw new Error("Сначала остановите текущий сценарий");
    const previous=read(id);
    if(previous.quality==="stale")throw new Error("Сначала восстановите связь в демонстрации");
    if(kind==="offline"){
      const reading={...previous,quality:"stale",scenario:"offline"};
      log(id,"offline","Симуляция потери связи; последнее измерение сохранено");
      return store(id,reading,false);
    }
    running={id,kind,started:now(),lastStep:0,from:previous};
    log(id,kind,"Запущен демонстрационный сценарий");
    return store(id,{...previous,scenario:kind},false);
  }
  function stop(){
    if(!running)return null;
    const id=running.id;running=null;log(id,"stop","Сценарий остановлен");return read(id);
  }
  function tick(){
    if(!running)return null;
    const run=running,step=clamp(Math.floor((now()-run.started)/1000),0,12);
    if(step<=run.lastStep)return null;
    run.lastStep=step;
    const fraction=step/12,from=run.from,reading={...copy(from),sampleAt:now(),scenario:run.kind};
    if(run.kind==="fill")reading.levelPct=round(from.levelPct+Math.min(20,100-from.levelPct)*fraction);
    if(run.kind==="water")reading.waterMm=round(from.waterMm+60*fraction);
    if(run.kind==="temperature"){
      reading.temperatureC=round(from.temperatureC+8*fraction);
      reading.temperatures=from.temperatures.map((v,i)=>round(v+(6+i*.5)*fraction));
    }
    if(step===12){running=null;log(run.id,"complete","Сценарий завершён");}
    return store(run.id,reading);
  }
  return {read,reset,setLevel,start,stop,tick,has:id=>values.has(id),active:()=>running?{id:running.id,kind:running.kind}:null,history:id=>{requireTank(id);return histories.get(id).map(copy)},events:()=>events.map(e=>({...e}))};
}

export function assessDemoReading(r){
 if(r.quality==="stale")return {tone:"stale",label:"Нет связи",reason:"Последнее измерение; данные не обновляются"};
 if(r.scenario==="fill"&&r.levelPct>=90)return {tone:"warning",label:"Высокий уровень",reason:"Условный демонстрационный порог: 90%"};
 if(r.scenario==="water"&&r.waterMm>=50)return {tone:"warning",label:"Рост воды",reason:"Условный демонстрационный порог: 50 мм"};
 if(r.scenario==="temperature"&&r.temperatureC>=30)return {tone:"warning",label:"Рост температуры",reason:"Условный демонстрационный порог: 30 °C"};
 return {tone:"normal",label:"Модельные данные",reason:"Демонстрационные показания, не технологические нормативы"};
}
