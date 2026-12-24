export const styles=["Lotus Bloom", "Celestial", "Ivory Daisy", "Sunburst", "Papillon", "Joined Hearts", "Garden Rose", "Hummingbird", "Tree of Life", "Swallow", "True North", "Paisley", "Silk Bow", "Star Atlas", "Lily of the Valley", "Chantilly", "Deco Fan", "Honeycomb", "Endless Knot", "Ocean Crest", "Seashell", "Dragonfly", "Daisy Moon", "Plume", "Peacock", "Lionheart", "Secret Key", "Swan Lake"];
const boxes=[[147, 177, 326], [147, 178, 326], [143, 177, 329], [143, 177, 329], [148, 187, 319], [147, 184, 321], [146, 185, 321], [148, 187, 319], [143, 187, 327], [144, 187, 326], [144, 186, 326], [144, 188, 326], [149, 188, 312], [148, 191, 315], [148, 190, 315], [148, 190, 313], [142, 170, 325], [142, 166, 327], [139, 165, 328], [139, 166, 334], [160, 203, 291], [161, 204, 290], [161, 203, 290], [161, 203, 290], [127, 166, 346], [129, 167, 346], [127, 167, 347], [130, 167, 348]];
export function art(i,rose=false,thumb=false){
 const img=new Image();
 img.alt=styles[i];
 const url='../assets/images/collections/pendants/lock-'+String(i).padStart(2,'0')+'.webp';
 if(thumb){img.src=url;return img}
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d');
 g.fillStyle=rose?'#d79880':'#dba741';g.fillRect(0,0,512,512);
 img.onload=()=>{
  const [x,y,w]=boxes[i];
  if(Boolean(Math.floor(i/4)%2)!==rose)g.filter=rose?'hue-rotate(-25deg) saturate(.74)':'hue-rotate(24deg) saturate(1.32)';
  g.drawImage(img,x,y,w,w,0,0,512,512);c.onpaint?.()
 };
 img.src=url;return c
}
