function v(t){return window.google?.maps?.importLibrary?Promise.resolve():new Promise((a,e)=>{let r=`__gm${Date.now()}`;window[r]=()=>a();let n=document.createElement("script");n.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(t)}&v=weekly&loading=async&language=fr&region=FR&callback=${r}`,n.async=!0,n.onerror=e,document.head.append(n)})}var l=t=>String(t??"").replace(/[&<>"]/g,a=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[a]),p=t=>{let a=Math.round((t||0)*2)/2;return`<span class="stars" role="img" aria-label="${String(a).replace(".",",")} sur 5">${[1,2,3,4,5].map(e=>`<i class="${a>=e?"on":a>=e-.5?"half":""}"></i>`).join("")}</span>`},d=null;function w(t,a){return d||(d=(async()=>{await v(t);let{Place:e}=await window.google.maps.importLibrary("places"),r=new e({id:a,requestedLanguage:"fr"});return await r.fetchFields({fields:["displayName","rating","userRatingCount","reviews","googleMapsURI"]}),r})()),d}async function m(t){let a=t[0],e=await w(a.dataset.key,a.dataset.place),r=e.userRatingCount||0;if(!e.rating||!r)return;let n=e.rating.toFixed(1).replace(".",",");for(let o of t)o.innerHTML=`<strong>${n}</strong>${p(e.rating)}<span>${r} avis Google</span>`,o.setAttribute("aria-label",`Note Google : ${n} sur 5, ${r} avis`),o.classList.add("is-live")}async function $(t){let a=t.querySelector("[data-reviews-list]"),e=await w(t.dataset.key,t.dataset.place),r=[...e.reviews||[]].sort((s,i)=>new Date(i.publishTime||0)-new Date(s.publishTime||0)).slice(0,5);if(!r.length)return;let n=e.userRatingCount||0,o=r.map(s=>{let i=s.authorAttribution||{},c=l(i.displayName||"Client Google"),u=l(s.text||s.originalText||"");return`<li class="review-card">
      <div class="review-card__head">
        ${i.photoURI?`<img src="${l(i.photoURI)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer" data-initial="${c.charAt(0)}">`:`<span class="review-card__initial" aria-hidden="true">${c.charAt(0)}</span>`}
        <div><strong>${i.uri?`<a href="${l(i.uri)}" target="_blank" rel="noopener">${c}</a>`:c}</strong><small>${l(s.relativePublishTimeDescription||"")}</small></div>
      </div>
      ${p(s.rating)}
      ${u?`<p>${u}</p>`:""}
    </li>`}).join("");a.innerHTML=`
    <div class="reviews__summary">
      ${e.rating?`<strong class="reviews__score">${String(e.rating.toFixed(1)).replace(".",",")}</strong>${p(e.rating)}`:""}
      <span>${n} avis sur Google</span>
      ${e.googleMapsURI?`<a href="${l(e.googleMapsURI)}" target="_blank" rel="noopener">Voir tous les avis</a>`:""}
    </div>
    <div class="reviews__band">
      <ul class="reviews__track" aria-label="Avis Google de nos clients">${o}</ul>
      <ul class="reviews__track" aria-hidden="true" inert>${o}</ul>
    </div>
    <p class="reviews__attribution">Avis fournis par Google</p>`;for(let s of a.querySelectorAll(".review-card__head img"))s.addEventListener("error",()=>{let i=document.createElement("span");i.className="review-card__initial",i.setAttribute("aria-hidden","true"),i.textContent=s.dataset.initial,s.replaceWith(i)},{once:!0});let g=a.querySelector(".reviews__band");g.addEventListener("pointerdown",s=>s.pointerType!=="mouse"&&g.classList.toggle("is-paused")),a.hidden=!1}export{m as showRating,$ as showReviews};
