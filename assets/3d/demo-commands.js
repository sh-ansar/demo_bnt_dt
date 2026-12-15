// Exact read-only navigation/inspection grammar; never executes industrial control commands.
export function parseDemoCommand(input,nodes){
 const normalize=s=>String(s??"").normalize("NFKC").toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[–—−]/g,"-").replace(/[^\p{L}\p{N}\s-]/gu," ").replace(/\s+/g," ").trim();
 const cmd=normalize(input).replace(/^(?:itp|итп|ай ти пи|айти пи)[,\s-]+/u,"");
 const key=s=>normalize(s).replace(/\s+/g,"").replace(/-/g,"").replace(/[рp]/g,"r").replace(/н/g,"n");
 if(!cmd||cmd.length>160)return {type:"unknown"};
 if(/^(?:общий вид|весь терминал|покажи терминал|верни общий вид|покажи общий вид|назад к терминалу)$/.test(cmd))return {type:"overview"};
 if(/^(?:вид сверху|покажи вид сверху)$/.test(cmd))return {type:"view",mode:"top"};
 if(/^(?:покажи (?:риски|объекты с риском)|какие объекты требуют внимания|риски)$/.test(cmd))return {type:"risk"};
 if(/^(?:покажи )?(?:уровень(?: продукта)?|уровнемер)$/.test(cmd))return {type:"sensor",sensor:"level"};
 if(/^(?:покажи )?(?:температуру|температурный профиль|температурные датчики)$/.test(cmd))return {type:"sensor",sensor:"temperature"};
 if(/^(?:покажи )?(?:воду|подтоварную воду|слой воды)$/.test(cmd))return {type:"sensor",sensor:"water"};
 if(/^(?:покажи )?(?:датчики|историю|историю измерений|разрез)$/.test(cmd))return {type:"sensor",sensor:"all"};
 if(/^(?:сводка|состояние|сформируй сводку|покажи состояние(?: выбранного резервуара)?|состояние резервуара)$/.test(cmd))return {type:"summary"};
 const match=/^(?:(?:покажи|найди|открой|выбери) )?(резервуар|насос|клапан|задвижку|объект) ([\p{L}\p{N}\s-]+)$/u.exec(cmd);
 if(!match)return {type:"unknown"};
 const types={резервуар:"tank",насос:"pump",клапан:"valve",задвижку:"valve",объект:null},type=types[match[1]],value=key(match[2]);
 const candidates=[...nodes.values()].filter(n=>!type||n.type===type).filter(n=>{
  if([n.id,n.code].some(v=>key(v)===value))return true;
  if(type==="tank"&&/^\d+$/.test(value))return n.tankIndex===Number(value);
  if(/^\d+$/.test(value)&&["pump","valve"].includes(type))return key(n.code).replace(/^[^\d]*/,"")===value&&!n.illustrative;
  return normalize(n.name)===normalize(match[2])||normalize(n.name)===normalize(match[1]+" "+match[2]);
 });
 return candidates.length===1?{type:"select",id:candidates[0].id}:{type:candidates.length?"ambiguous":"not-found"};
}
