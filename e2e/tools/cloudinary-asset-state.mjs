import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
const cfg=parseEnv(readFileSync('../../vigo-backend/.env','utf8'));
const [publicId,tripId]=process.argv.slice(2);
if(!/^[a-f0-9]{24}$/.test(tripId||'') || !publicId?.includes(tripId)) {
  console.log(JSON.stringify({available:false,reason:'Asset is not bound to the owned test trip'}));
} else {
  try {
    const target=`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.CLOUDINARY_CLOUD_NAME)}/resources/image/authenticated/${encodeURIComponent(publicId)}`;
    const r=await fetch(target,{headers:{Authorization:'Basic '+Buffer.from(cfg.CLOUDINARY_API_KEY+':'+cfg.CLOUDINARY_API_SECRET).toString('base64')},signal:AbortSignal.timeout(12000)});
    console.log(JSON.stringify({available:[200,404].includes(r.status),status:r.status,exists:r.status===200}));
  }catch{console.log(JSON.stringify({available:false,reason:'Cloudinary resource lookup unavailable'}));}
}
