'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const symbols={
  calc:'M5 2h14v20H5zM8 6h8v2H8zM9 12h.4m2.6 0h.4m2.6 0h.4M9 15h.4m2.6 0h.4m2.6 0h.4M9 18h.4m2.6 0h.4m2.6 0h.4',
  globe:'M22 12a10 10 0 1 0-10 10 10 10 0 0 0 10-10M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  arrow:'M3 12h17m-7-7 7 7-7 7',
  book:'M12 6c-3-2-6-2-10-1v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14',
  share:'M8 11 16 6M8 13l8 5M8 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0M22 5a3 3 0 1 0-6 0 3 3 0 1 0 6 0M22 19a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  reset:'M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7',
  target:'M21 12a9 9 0 1 0-9 9 9 9 0 0 0 9-9M17 12a5 5 0 1 0-5 5 5 5 0 0 0 5-5M12 11v2m1-1h-2',
  info:'M22 12a10 10 0 1 0-10 10 10 10 0 0 0 10-10M12 11v5M12 7v.5',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'m6 6 12 12M6 18 18 6',
  bookmark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4zM9 7h6',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  flow:'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  external:'M14 4h6v6m0-6-10 10M10 5H4v15h15v-6',
  down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6',
  search:'M17 10a7 7 0 1 0-7 7 7 7 0 0 0 7-7m-2 5 6 6',
  check:'m4 12 5 5L20 6'
};
function icon(key) {
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[key]+'"/></svg>';
}
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));

// Sprite coordinates in source pixels. Keep item and building symbols aligned
// with the families in planner.js, with a little breathing room at each edge.
const sprites={};
function register(file,size,keys,xs,ys) {
  const cols=xs.length-1;
  keys.forEach((key,i)=>{
    const x=i%cols,y=Math.floor(i/cols);
    sprites[key]=[file,size,xs[x],ys[y],xs[x+1]-xs[x],ys[y+1]-ys[y]];
  });
}
const wares=Object.keys(items).filter(id=>items[id].house);
const kits=Object.keys(items).filter(id=>!items[id].house);
register('wares',1254,[...Object.keys(buildings),...wares],
  [10,191,368,541,719,889,1069,1245],[10,197,385,585,761,913,1071,1244]);
sprites.mill=['wares',1254,205,10,158,185];
sprites.vineyard=['wares',1254,547,10,170,185];
sprites.sausage=['wares',1254,190,605,172,148];
sprites.grain=['wares',1254,725,590,162,171];
sprites.horse=['wares',1254,368,762,167,151];
sprites.axe=['wares',1254,717,915,168,157];
register('people',1254,['农夫','面包师','伐木工','木匠','饲养员','屠夫','石匠','矿工','铁匠','渔夫','炼金师','staff','village','scroll','scale',...kits],
  [0,250,500,750,1000,1254],[0,250,500,750,1000,1254]);
function art(key,px=32) {
  const [file,size,x,y,w,h]=sprites[key];
  const k=px/Math.max(w,h);
  return `<span class="art" aria-hidden="true" style="width:${px}px;height:${px}px"><i style="width:${Math.floor(k*w)}px;height:${Math.floor(k*h)}px;background-image:url(${file}.webp);background-size:${size*k}px;background-position:-${x*k}px -${y*k}px"></i></span>`;
}

function shareHash(data) {
  return '#p='+encodeURIComponent(JSON.stringify(data));
}
