require('dotenv').config({path:require('path').join(__dirname,'..','.env')});
const mysql=require('mysql2/promise');
(async()=>{
  const conn=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:+(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'ieee_projects_madurai_new'});
  const [rows]=await conn.query("SELECT project_code FROM projects WHERE project_code REGEXP '^(AS|IEEE)_[A-Z0-9]+_[0-9]+$'");
  const max={};
  for(const r of rows){ const m=String(r.project_code).match(/^((?:AS|IEEE)_[A-Z0-9]+)_(\d+)$/); if(!m) continue; const p=m[1]; const n=Number(m[2]); max[p]=Math.max(max[p]||0,n); }
  for(const [p,n] of Object.entries(max)){
    await conn.query(`INSERT INTO project_code_counters (prefix,next_value) VALUES (?,?) ON DUPLICATE KEY UPDATE next_value=GREATEST(next_value,VALUES(next_value))`,[p,n+1]);
  }
  console.log('synced',Object.keys(max).length);
  await conn.end();
})().catch(e=>{console.error(e.message); process.exit(1);});
