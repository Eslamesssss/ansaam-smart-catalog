import {clampQty,normalize,cartKey,cleanCart,addItem,buildMessage,readScents,scentTotal,scentsComplete,scentSummary,scentAllowed} from './model.mjs';
import {areas,threshold,kwd,isArea,deliveryQuote,shippingMessage} from './shipping.mjs';
let shipGov='',shipArea='';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),ar=n=>Number(n).toLocaleString('ar-KW');
const groups=[['','كل المنتجات'],['distributions','توزيعات'],['offers','عروض'],['packages','باكجات'],['galaxy5','جلاكسي ٥ ساعات'],['mini3','ميني جلاكسي ٣ ساعات'],['sticks90','أعواد ٩٠ دقيقة'],['sticks150','أعواد ساعتين ونصف'],['assorted','تشكيلات متنوعة'],['relax','ريلاكس'],['cones','المخروطي'],['pyramids','الهرمي'],['cubes','المكعبات'],['pouches','البخور العربي'],['burners','المباخر والهدايا']];
const tastes=[['wood','العود والأخشاب',['عود','صندل','أرز','خشب','باتشولي','كشمير']],['musk','المسك',['مسك']],['floral','الزهور',['ورد','زهور','ياسمين','زهر','لافندر','بنفسج','يلانغ','لوتس']],['spice','العنبر والتوابل',['عنبر','قرفة','قرنفل','زعفران','هيل','فلفل','توابل']],['sweet','الحلوة والدافية',['فانيليا','تونكا','عسل','خوخ']],['fresh','المنعشة',['حمضيات','ليمون','برغموت','برتقال','نعناع','أوكالبتوس']]];
const productsPerPage = 12;
let visibleCount = productsPerPage;
let lastFilter = '';
let products=[],config={},cart=[],saved=new Set(),note='',filters={q:'',group:'',taste:'',duration:'',occasion:'',saved:false},toastTimer;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function persist(){try{localStorage.setItem('ansaam-selection-v1',JSON.stringify({cart,saved:[...saved],note,shipGov,shipArea}))}catch{toast('اختياراتك متاحة بهالجلسة، بس تعذّر حفظها على الجهاز.')}}
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
function updateCounters(){const qty=cart.reduce((s,x)=>s+x.qty,0);document.querySelectorAll('.cart-count').forEach(e=>e.textContent=ar(qty));$('#savedCount').textContent=ar(saved.size);$('#bottomCount').textContent=cart.length?`${ar(cart.length)} اختيار · ${ar(qty)} عبوة/قطعة`:'ما اخترت شي للحين';$('#savedBtn').setAttribute('aria-pressed',String(filters.saved));}
function match(p){if(filters.saved&&!saved.has(p.id))return false;if(filters.group&&p.group!==filters.group)return false;if(filters.duration&&p.duration!==filters.duration)return false;if(filters.q&&!normalize([p.name,p.variant,p.desc,p.notes].join(' ')).includes(normalize(filters.q)))return false;if(filters.taste){if(p.group==='burners')return false;const terms=tastes.find(t=>t[0]===filters.taste)[2];if(!terms.some(x=>normalize([p.name,p.desc,p.notes].join(' ')).includes(normalize(x))))return false}const occ={home:['sticks90','sticks150','cones'],diwaniya:['galaxy5','mini3'],hospitality:['galaxy5','pyramids','cubes','pouches'],relax:['relax'],gift:['burners','packages','distributions','offers'],try:['assorted','packages','distributions','offers']};return !filters.occasion||occ[filters.occasion].includes(p.group)}
const priceFormat = new Intl.NumberFormat('ar-KW', {minimumFractionDigits: 3, maximumFractionDigits: 3});
function priceLabel(p) {
  return Number.isFinite(p.priceKwd) ? priceFormat.format(p.priceKwd) + ' د.ك' : 'استفسر عن السعر';
}
function render(){
  const filterKey = JSON.stringify(filters);
  if (filterKey !== lastFilter) {
    visibleCount = productsPerPage;
    lastFilter = filterKey;
  }
  const list = products.filter(match);
  $('#showMore').hidden = list.length <= visibleCount;
  $('#products').innerHTML = list.slice(0, visibleCount).map(p=>`<article class="product-card"><button class="save-product ${saved.has(p.id)?'saved':''}" data-save="${p.id}" aria-label="${saved.has(p.id)?'إلغاء حفظ':'حفظ'} ${esc(p.name)}" aria-pressed="${saved.has(p.id)}">${saved.has(p.id)?'♥':'♡'}</button><button class="product-photo" data-detail="${p.id}" aria-label="تفاصيل ${esc(p.name)} — ${esc(p.variant)}"><img src="${p.image}" loading="lazy" width="220" height="240" alt="${esc(p.name)} — ${esc(p.variant)}"></button><div class="card-body"><p class="variant">${esc(p.variant)}</p><h3>${esc(p.name)}</h3><strong class="product-price">${priceLabel(p)}</strong><p class="card-notes">${esc(p.notes||p.desc.slice(0,85))}</p><div class="card-actions"><button class="add-button" data-add="${p.id}">${p.scentGroups?'اختَر روايحك':p.colors.length?'اختَر اللون وأضف':'أضف لاختياراتي'}</button><button class="detail-button" data-detail="${p.id}">${p.group==='burners'?'تفاصيل الموديل':['packages','distributions','offers'].includes(p.group)?'تفاصيل المحتويات':'تفاصيل النفحات'}</button></div></div></article>`).join('');$('#heroResult').textContent=list.length?`${ar(list.length)} خيار يناسب اختياراتك`:'جرّب تغيّر اختيارك عشان نلقى لك خيارات أكثر';$('#resultCount').textContent=`${ar(list.length)} من ${ar(products.length)} صنف وموديل`;$('#emptyResults').hidden=!!list.length;document.querySelectorAll('[data-group]').forEach(b=>{b.classList.toggle('active',b.dataset.group===filters.group);b.setAttribute('aria-pressed',b.dataset.group===filters.group)});document.querySelectorAll('[data-taste]').forEach(b=>{b.classList.toggle('active',b.dataset.taste===filters.taste);b.setAttribute('aria-pressed',b.dataset.taste===filters.taste)});$('#activeFilter').hidden=!filters.saved;$('#activeFilter').textContent='أنت تتصفّح منتجاتك المحفوظة';updateCounters()}
$('#showMore').addEventListener('click', () => {
  const firstNewCard = visibleCount;
  visibleCount += productsPerPage;
  render();
  $('#products').children[firstNewCard]?.querySelector('.product-photo')?.focus();
});
function reset(){filters={q:'',group:'',taste:'',duration:'',occasion:'',saved:false};$('#search').value='';$('#duration').value='';$('#occasion').value='';$('#groupSelect').value='';syncDuration();render()}
function add(id,color='',qty=1){cart=addItem(cart,id,color,qty);persist();updateCounters();toast('انضاف لاختياراتك');}
function quantityHTML(q,attrs=''){return `<div class="quantity"><button data-delta="-1" ${attrs} aria-label="تقليل الكمية">−</button><input type="number" min="1" max="99" inputmode="numeric" value="${q}" ${attrs} aria-label="الكمية"><button data-delta="1" ${attrs} aria-label="زيادة الكمية">+</button></div>`}
let offerDraft=null, editKey=null;
function scentPicker(p) {
  return `<section class="scent-picker" aria-label="اختيار الروايح"><h3>اختَر روايحك</h3>
    <p>زِد أو قلّل الكمية لكل ريحة. سعر العرض ما يتغيّر.</p>
    ${p.scentGroups.map((g,i)=>`<details class="scent-group" ${i===0?'open':''}>
      <summary><span>${esc(g.label)} <small>· ${ar(g.count)} ${esc(g.unit)}</small></span><b data-scent-count="${i}"></b></summary>
      <div class="scent-options">${products.filter(x=>scentAllowed(p,g,x)).map(x=>`<div class="scent-row">
        <img src="${esc(x.image)}" loading="lazy" alt="">
        <span>${esc(x.name)}</span>
        <div class="scent-controls">
          <button type="button" data-scent-step="-1" data-scent-group="${i}" data-scent-id="${esc(x.id)}" aria-label="قلّل ${esc(x.name)}">−</button>
          <output data-scent-qty="${i}" data-scent-id="${esc(x.id)}" aria-label="كمية ${esc(x.name)}">٠</output>
          <button type="button" data-scent-step="1" data-scent-group="${i}" data-scent-id="${esc(x.id)}" aria-label="زِد ${esc(x.name)}">+</button>
        </div></div>`).join('')}</div></details>`).join('')}
      <p id="scentProgress" class="scent-progress" role="status"></p></section>`;
}
function syncScentPicker() {
  const {product:p,scents}=offerDraft;
  for(const [i,g] of p.scentGroups.entries()){
    const counts=new Map(scents[i]),total=scentTotal(scents[i]);
    const badge=$('[data-scent-count="'+i+'"]');
    badge.textContent=ar(total)+' من '+ar(g.count);badge.classList.toggle('filled',total===g.count);
    document.querySelectorAll('[data-scent-group="'+i+'"]').forEach(b=>{
      const q=counts.get(b.dataset.scentId)||0;
      b.disabled=Number(b.dataset.scentStep)>0?total>=g.count:q===0;
    });
    document.querySelectorAll('[data-scent-qty="'+i+'"]').forEach(el=>el.textContent=ar(counts.get(el.dataset.scentId)||0));
  }
  const remaining=p.scentGroups.reduce((sum,g,i)=>sum+g.count-scentTotal(scents[i]),0);
  $('#scentProgress').textContent=remaining?'باقي '+ar(remaining)+' من الاختيارات':'روايحك جاهزة للإضافة';
  $('#addDetail').disabled=remaining!==0;
}
function openProduct(id,existing){const p=products.find(x=>x.id===id);if(!p)return;
  offerDraft=p.scentGroups?{product:p,scents:readScents(p,existing?.scents,products)}:null;$('#detailContent').innerHTML=`<div class="detail-layout"><div class="detail-photo"><img src="${p.image}" alt="${esc(p.name)}"></div><div class="detail-copy"><p class="variant">${esc(p.variant)}</p><h2 id="detailTitle">${esc(p.name)}</h2><strong class="product-price">${priceLabel(p)}</strong><p>${esc(p.desc)}</p><div class="facts">${p.facts.map(x=>`<span>${esc(x)}</span>`).join('')}</div>${p.notes?`<div class="detail-notes">${esc(p.notes)}</div>`:''}${p.colors.length?`<fieldset class="color-row"><legend>اختَر اللون</legend>${p.colors.map((c,i)=>`<label><input type="radio" name="productColor" value="${c}" ${i?'':'checked'}>${c}</label>`).join('')}</fieldset>`:''}${offerDraft?scentPicker(p):''}<div class="detail-add ${offerDraft?'scent-add':''}">${offerDraft?'':quantityHTML(1,'data-detail-qty="true"')}<button class="primary" id="addDetail" data-id="${p.id}">${existing?'احفظ الروايح':'أضف لاختياراتي'}</button></div></div></div>`;if(offerDraft)syncScentPicker();$('#productDialog').showModal();$('#productDialog').scrollTop=0;}
$('#productDialog').addEventListener('close',()=>{offerDraft=null;if(editKey!==null){editKey=null;openCart();}});

function syncDeliveryFields(){
  const names=areas.find(([g])=>g===shipGov)?.[1]||[];
  $('#shipGov').innerHTML='<option value="">اختَر المحافظة</option>'+areas.map(([g])=>`<option value="${esc(g)}">${esc(g)}</option>`).join('');
  $('#shipGov').value=shipGov;
  $('#shipArea').innerHTML='<option value="">اختَر المنطقة</option>'+names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
  $('#shipArea').disabled=!names.length;
  $('#shipArea').value=shipArea;
}
function renderShipping(q) {
  $('#shippingPanel').hidden=!cart.length;
  $('#shipSubtotal').textContent=q.subtotal===null?'يتأكد على واتساب':kwd(q.subtotal);
  $('#shipFee').textContent=q.fee===null?(q.selected?'يتأكد على واتساب':'اختَر المنطقة'):q.fee===0?'مجاني':kwd(q.fee);
  $('#shipTotal').textContent=q.total===null?'—':kwd(q.total);
  const showProgress=q.remaining!==null&&!q.remote&&q.status!=='promo-free';
  $('#shipMeter').hidden=!showProgress;
  $('#shipMeter').value=showProgress?Math.min(q.subtotal,threshold):0;
  let caption;
  if(q.status==='remote')caption='توصيل هالمنطقة ثابت: ٥ د.ك، وما يشمله الشحن المجاني.';
  else if(q.status==='remote-promo')caption='رسوم توصيل هالعرض لمنطقتك تتأكد على واتساب.';
  else if(q.status==='promo-free')caption='هالعرض يشمل توصيل مجاني لمنطقتك.';
  else if(q.remaining===null)caption='نأكد المجموع ورسوم الشحن على واتساب.';
  else if(q.remaining===0)caption=q.selected?'وصلت للشحن المجاني!':'وصلت ١٥ د.ك! اختَر منطقتك عشان نأكد الشحن المجاني.';
  else caption='باقي '+kwd(q.remaining)+' للشحن المجاني'+(q.selected?'':' بالمناطق المشمولة')+'.';
  if(q.status==='mixed-promo')caption+=' رسوم التوصيل مع العرض تتأكد على واتساب.';
  const el=$('#shipHint');if(el.textContent!==caption)el.textContent=caption;
}
function quote(){return deliveryQuote(cart,products,shipGov,shipArea);}
function message(q=quote()){return buildMessage(cart,products,note,shippingMessage(q,shipGov,shipArea));}
$('#shipGov').addEventListener('change',e=>{shipGov=e.target.value;shipArea='';syncDeliveryFields();persist();updateMessage();});
$('#shipArea').addEventListener('change',e=>{shipArea=e.target.value;persist();updateMessage();});

function updateMessage() {
  const q=quote();
  renderShipping(q);
  const msg = message(q);
  const link = $('#whatsappLink');
  $('#messagePreview').textContent = msg;
  const pending=cart.some(x=>{const p=products.find(p=>p.id===x.id);return p&&!scentsComplete(p,x.scents);});
  $('#copyMessage').disabled=pending;
  if(pending){link.removeAttribute('href');link.textContent='كمّل اختيار الروايح قبل الواتساب';return;}
  if (/^[1-9]\d{6,14}$/.test(config.whatsapp || '')) {
    link.href = 'https://wa.me/' + config.whatsapp + '?text=' + encodeURIComponent(msg);
    link.textContent = 'افتح واتساب أنسام';
  } else {
    link.removeAttribute('href');
    link.textContent = 'تقدر تنسخ الرسالة من الزر التالي';
  }
}
async function loadContact() {
  try {
    const response = await fetch('api/contact');
    if (!response.ok) return;
    const contact = await response.json();
    if (contact.whatsapp) config.whatsapp = contact.whatsapp;
    updateMessage();
  } catch { /* The copy button remains available offline. */ }
}
function renderCart(){updateCounters();const isEmpty=!cart.length;$('#cartBottom').hidden=isEmpty;$('#shippingPanel').hidden=isEmpty;if(isEmpty){$('#cartContent').innerHTML='<div class="cart-empty"><span>♡</span><h3>اختياراتك ناطرتك</h3><p>تصفّح الروائح، وأضف اللي يعجبك هني.</p><button class="primary" data-close="cartDialog">كمّل اختيارك</button></div>';return}$('#cartContent').innerHTML=cart.map(x=>{const p=products.find(p=>p.id===x.id),key=cartKey(x);return `<div class="cart-item"><img src="${p.image}" alt="${esc(p.name)}"><div><h3>${esc(p.name)}</h3><strong class="product-price">${priceLabel(p)}</strong><p>${esc(p.variant)}${x.color?' · اللون: '+esc(x.color):''}</p>${p.scentGroups?`<ul class="cart-scents">${scentSummary(p,x.scents,products).map(s=>`<li>${esc(s)}</li>`).join('')}</ul><button class="detail-button scent-edit" data-edit-scents="${esc(key)}">${scentsComplete(p,x.scents)?'عدّل الروايح':'كمّل اختيار الروايح'}</button>`:''}<div class="cart-item-controls">${quantityHTML(x.qty,`data-key="${esc(key)}"`)}<button class="remove-item" data-remove="${esc(key)}" aria-label="حذف ${esc(p.name)}">حذف</button></div></div></div>`}).join('');$('#orderNote').value=note;updateMessage()}
function openCart(){renderCart();$('#cartDialog').showModal()}
function toggleSave(id){if(saved.has(id))saved.delete(id);else saved.add(id);persist();render()}
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;if(b.dataset.close){$('#'+b.dataset.close).close();return}if(b.dataset.save){toggleSave(b.dataset.save);return}if(b.dataset.detail){openProduct(b.dataset.detail);return}if(b.dataset.add){const p=products.find(p=>p.id===b.dataset.add);if(p?.colors.length||p?.scentGroups)openProduct(p.id);else if(p)add(p.id);return}if(b.dataset.editScents){const x=cart.find(x=>cartKey(x)===b.dataset.editScents);if(x){editKey=cartKey(x);$('#cartDialog').close();openProduct(x.id,x);}return;}
if(b.dataset.scentStep&&offerDraft){
  const i=Number(b.dataset.scentGroup),{product:p,scents}=offerDraft,g=p.scentGroups[i];
  const id=b.dataset.scentId,step=Number(b.dataset.scentStep),counts=new Map(scents[i]);
  if(!g||!products.some(x=>x.id===id&&scentAllowed(p,g,x))||![1,-1].includes(step))return;
  const n=(counts.get(id)||0)+step;
  if((step>0&&scentTotal(scents[i])>=g.count)||n<0)return;
  if(n)counts.set(id,n);else counts.delete(id);
  scents[i]=[...counts];syncScentPicker();
  if(b.disabled){const other=b.parentElement.querySelector('button:not(:disabled)');other?.focus();}
  return;
}
if(b.id==='addDetail'){
  if(offerDraft){
    const {product:p,scents:raw}=offerDraft,scents=readScents(p,raw,products);
    if(!scentsComplete(p,scents))return;
    const old=cart.find(x=>cartKey(x)===editKey);
    if(old)cart=cart.filter(x=>cartKey(x)!==editKey);
    cart=addItem(cart,p.id,'',old?.qty||1,scents);persist();updateCounters();
    toast(old?'تم تعديل الروايح':'انضاف لاختياراتك');$('#productDialog').close();return;
  }
  add(b.dataset.id,$('input[name="productColor"]:checked')?.value||'',clampQty($('input[data-detail-qty]').value));$('#productDialog').close();return}if(b.classList.contains('cart-trigger')){openCart();return}if('group' in b.dataset){filters.group=b.dataset.group;render();return}if('taste' in b.dataset){filters.taste=filters.taste===b.dataset.taste?'':b.dataset.taste;render();return}if(b.dataset.remove){cart=cart.filter(x=>cartKey(x)!==b.dataset.remove);persist();renderCart();return}if(b.dataset.delta){const input=b.closest('.quantity').querySelector('input'),q=clampQty(Number(input.value)+Number(b.dataset.delta));input.value=q;if(b.dataset.key){const x=cart.find(x=>cartKey(x)===b.dataset.key);if(x)x.qty=q;persist();updateCounters();updateMessage();}return}});
function syncDuration(){const opts=[['45m','حتى ٤٥ دقيقة'],['90m','حتى ٩٠ دقيقة'],['150m','حتى ساعتين ونصف'],['3h','حتى ٣ ساعات'],['5h','حتى ٥ ساعات']];const allowed=new Set(products.filter(p=>!filters.group||p.group===filters.group).map(p=>p.duration).filter(Boolean));const el=$('#duration');if(filters.duration&&!allowed.has(filters.duration))filters.duration='';el.disabled=allowed.size===0;el.innerHTML=`<option value="">${allowed.size?'كل المدد':'ما في مدة معلنة لهالنوع'}</option>`+opts.filter(x=>allowed.has(x[0])).map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('');el.value=filters.duration;$('#durationHint').textContent=allowed.size?'اختيار المدة اختياري؛ المدد حسب العبوة وقد تختلف بالاستخدام.':'تقدر تكمّل اختيار هالنوع بدون تحديد مدة تعطير.';}
$('#groupSelect').addEventListener('change',e=>{filters.group=e.target.value;if(['burners','packages','distributions','offers'].includes(filters.group))filters.taste='';syncDuration();render()});
$('#search').addEventListener('input',e=>{filters.q=e.target.value;render()});$('#duration').addEventListener('change',e=>{filters.duration=e.target.value;render()});$('#occasion').addEventListener('change',e=>{filters.occasion=e.target.value;if(filters.occasion==='gift'){filters.taste='';if(!['packages','distributions','offers','burners'].includes(filters.group))filters.group='';$('#groupSelect').value=filters.group;syncDuration()}render()});$('#savedBtn').addEventListener('click',()=>{filters.saved=!filters.saved;render();$('#catalog').scrollIntoView()});$('#resetFilters').onclick=reset;$('#emptyReset').onclick=reset;
$('#orderNote').addEventListener('input',e=>{note=e.target.value;persist();updateMessage()});$('#cartContent').addEventListener('input',e=>{if(!e.target.matches('input[data-key]'))return;const x=cart.find(x=>cartKey(x)===e.target.dataset.key);if(x){x.qty=clampQty(e.target.value);persist();updateCounters();updateMessage()}});$('#cartContent').addEventListener('change',e=>{if(!e.target.matches('input[data-key]'))return;const x=cart.find(x=>cartKey(x)===e.target.dataset.key);if(x){x.qty=clampQty(e.target.value);e.target.value=x.qty;persist();updateCounters();updateMessage()}});$('#detailContent').addEventListener('change',e=>{if(e.target.matches('input[data-detail-qty]'))e.target.value=clampQty(e.target.value)});
$('#clearCart').onclick=()=>{cart=[];note='';persist();renderCart();toast('تم إفراغ الاختيارات')};$('#clearSaved').onclick=()=>{saved.clear();persist();render();toast('تم مسح المحفوظة')};$('#copyMessage').onclick=async()=>{try{await navigator.clipboard.writeText(message());toast('تم نسخ الرسالة')}catch{$('#messageDetails').open=true;const r=document.createRange();r.selectNodeContents($('#messagePreview'));const s=window.getSelection();s.removeAllRanges();s.addRange(r);toast('حدّدنا الرسالة، اضغط نسخ من جهازك')}};
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
(async()=>{try{const results=await Promise.all([fetch('products.json'),fetch('config.json')]);if(results.some(r=>!r.ok))throw Error('load');[products,config]=await Promise.all(results.map(r=>r.json()));const state=read('ansaam-selection-v1',{});cart=cleanCart(state.cart,products);shipGov=areas.some(([g])=>g===state.shipGov)?state.shipGov:'';shipArea=isArea(shipGov,state.shipArea)?state.shipArea:'';syncDeliveryFields();saved=new Set((Array.isArray(state.saved)?state.saved:[]).filter(id=>products.some(p=>p.id===id)));note=typeof state.note==='string'?state.note.slice(0,500):'';$('#tasteOptions').innerHTML='<button data-taste="" aria-pressed="true">كل الروايح</button>'+tastes.map(t=>`<button data-taste="${t[0]}" aria-pressed="false">${t[1]}</button>`).join('');$('#groupSelect').innerHTML=groups.map(g=>`<option value="${g[0]}">${g[1]}</option>`).join('');syncDuration();render();void loadContact()}catch(err){$('#products').innerHTML='<div class="empty"><h3>تعذّر تحميل المجموعة</h3><p>تأكّد من اتصالك وحاول مرة ثانية.</p><button class="primary" onclick="location.reload()">إعادة المحاولة</button></div>';console.error('catalog initialization failed')}})();
