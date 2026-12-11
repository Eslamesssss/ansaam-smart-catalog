export const clampQty=v=>Math.max(1,Math.min(99,Math.trunc(Number(v)||1)));
export const normalize=s=>String(s||'').normalize('NFKC').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\u064b-\u065f\u0670ـ]/g,'').toLowerCase();
export const scentAllowed=(offer,group,product)=>{
  if(!product||!group)return false;
  if(offer.id==='collection-ry3cwffg5sqesuj7wkgu'&&group.category==='sticks90'){
    if(['6223007571777','6224009969203'].includes(product.id))return false;
    if(['6224009969241','6223007571173','6223007571166','6223007571180'].includes(product.id))return true;
  }
  return product.group===group.category;
};
export function readScents(offer,raw,products){
  const byId=new Map(products.map(p=>[p.id,p]));
  return (offer.scentGroups||[]).map((group,i)=>{
    const {count}=group;
    const picked=new Map();let remaining=count;
    const rows=Array.isArray(raw?.[i])?raw[i]:[];
    for(const entry of rows){
      if(!Array.isArray(entry))continue;
      const [id,value]=entry,q=Number.isSafeInteger(value)?Math.min(remaining,value):0;
      if(q<=0||!scentAllowed(offer,group,byId.get(id)))continue;
      picked.set(id,(picked.get(id)||0)+q);remaining-=q;
    }
    return [...picked].sort(([a],[b])=>a.localeCompare(b));
  });
}
export const scentTotal=selection=>(selection||[]).reduce((n,[,q])=>n+q,0);
export const scentsComplete=(offer,scents)=>(offer.scentGroups||[]).every((g,i)=>scentTotal(scents?.[i])===g.count);
export const itemKey=(id,color='',scents)=>id+'~'+color+(scents?.length?'~'+JSON.stringify(scents):'');
export const cartKey=x=>itemKey(x.id,x.color,x.scents);
export function cleanCart(raw,products){
  const map=new Map(products.map(p=>[p.id,p]));if(!Array.isArray(raw))return [];
  return raw.reduce((out,x)=>{
    const p=map.get(x?.id);if(!p)return out;
    const color=p.colors?.length?(p.colors.includes(x.color)?x.color:p.colors[0]):'';
    return addItem(out,p.id,color,clampQty(x.qty),p.scentGroups?readScents(p,x.scents,products):undefined);
  },[]);
}
export function addItem(cart,id,color,qty,scents){
  const next=cart.map(x=>({...x})),key=itemKey(id,color,scents),prev=next.find(x=>cartKey(x)===key);
  if(prev)prev.qty=clampQty(prev.qty+clampQty(qty));
  else next.push({id,color,qty:clampQty(qty),...(scents?.length?{scents}:{})});
  return next;
}
export function scentSummary(offer,scents,products){
  const map=new Map(products.map(p=>[p.id,p]));
  return (offer.scentGroups||[]).flatMap((g,i)=>{
    const rows=(scents?.[i]||[]).flatMap(([id,q])=>map.has(id)?[map.get(id).name+' × '+q]:[]);
    return rows.length?[g.label+' ('+g.unit+'): '+rows.join('، ')]:[];
  });
}
export function buildMessage(cart,products,note='',delivery=''){
  const map=new Map(products.map(p=>[p.id,p]));
  const lines=cart.flatMap((x,i)=>{
    const p=map.get(x.id);if(!p)return [];
    const unit=p.group==='burners'?(p.id==='gift_set'?'طقم':'قطعة'):p.group==='packages'?'باكج':p.group==='distributions'?'توزيعة':p.group==='offers'?'عرض':'عبوة';
    const digit=n=>n.toLocaleString('ar-KW-u-nu-arab',{useGrouping:false});
    const feminine=['عبوة','قطعة','توزيعة'].includes(unit);
    const plural={عبوة:'عبوات',قطعة:'قطع',توزيعة:'توزيعات',طقم:'أطقم',باكج:'باكجات',عرض:'عروض'};
    const dual={عبوة:'عبوتين',قطعة:'قطعتين',توزيعة:'توزيعتين',طقم:'طقمين',باكج:'باكجين',عرض:'عرضين'};
    const quantity=x.qty===1?unit+(feminine?' وحدة':' واحد'):x.qty===2?dual[unit]:digit(x.qty)+' '+(x.qty<=10?plural[unit]:unit);
    const variant=p.group==='mini3'?'٣ ساعات':p.variant;
    const composite=['offers','packages','distributions'].includes(p.group);
    if(composite){
      const title=p.name.startsWith(unit+' ')?p.name:unit+': '+p.name;
      const line=digit(i+1)+'. '+title+(x.color?'، اللون: '+x.color:'')+(x.qty===1?'':' × '+quantity);
      const groups=p.scentGroups||[];
      const selections=groups.flatMap((g,j)=>{
        const rows=(x.scents?.[j]||[]).flatMap(([id,q])=>{
          const scent=map.get(id);
          return scent?['   • '+scent.name+' × '+digit(q)]:[];
        });
        return rows.length&&groups.length>1?['   '+g.label+':',...rows]:rows;
      });
      return selections.length?[line,x.qty===1?'   اختيارات الروايح:':'   اختيارات الروايح لكل '+unit+':',...selections]:[line];
    }
    const line=digit(i+1)+'. '+p.name+(variant?' ('+variant+')':'')+(x.color?'، اللون: '+x.color:'')+' × '+quantity;
    return [line,...(x.scents?.length?scentSummary(p,x.scents,products).map(s=>'   • '+s):[])];
  });
  return ['السلام عليكم، يعطيكم العافية','', 'اخترت هالمنتجات من دليل أنسام الكويت:',...lines,'',...(delivery?[delivery,'']:[]),...(note.trim()?['ملاحظتي: '+note.trim(),'']:[]),'بس حبيت أسأل، اللي اخترته متوفّر؟'].join('\n');
}
