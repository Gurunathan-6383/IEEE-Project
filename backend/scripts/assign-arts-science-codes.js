require('dotenv').config({path:require('path').join(__dirname,'..','.env')});
const mysql=require('mysql2/promise');
(async()=>{
  const conn=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:+(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'ieee_projects_madurai_new'});
  const prefixes={10:'CS',11:'BCA',13:'DS',15:'CF',16:'MATH',17:'PHY',18:'CHEM',19:'BIO',31:'IT',32:'AI',33:'BA',34:'STAT',35:'ECO',36:'ENG'};
  try{
    await conn.beginTransaction();
    let total=0;
    for(const [deptId,pfx] of Object.entries(prefixes)){
      const [maxRows]=await conn.query("SELECT project_code FROM projects WHERE department_id=? AND project_code LIKE ? ORDER BY CAST(SUBSTRING_INDEX(project_code,'_',-1) AS UNSIGNED) DESC LIMIT 1",[deptId,`AS_${pfx}_%`]);
      let next=1;
      if(maxRows.length){ const m=String(maxRows[0].project_code).match(/(\d+)$/); if(m) next=Number(m[1])+1; }
      const [rows]=await conn.query("SELECT id FROM projects WHERE category_id=2 AND department_id=? AND (project_code IS NULL OR TRIM(project_code)='') ORDER BY id",[deptId]);
      for(const r of rows){
        const code=`AS_${pfx}_${String(next).padStart(2,'0')}`;
        await conn.query('UPDATE projects SET project_code=? WHERE id=?',[code,r.id]);
        next++; total++;
      }
    }
    await conn.commit();
    console.log('coded',total);
  }catch(e){ await conn.rollback(); throw e; } finally{ await conn.end(); }
})().catch(e=>{console.error(e.message); process.exit(1);});
