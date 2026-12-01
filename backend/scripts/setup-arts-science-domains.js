require('dotenv').config({path:require('path').join(__dirname,'..','.env')});
const mysql=require('mysql2/promise');
(async()=>{
  const conn=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:+(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'ieee_projects_madurai_new'});
  try{
    await conn.beginTransaction();
    const catId=2;
    // Rename existing to align
    await conn.query("UPDATE departments SET name='Computer Science' WHERE id=10 AND category_id=2");
    await conn.query("UPDATE departments SET name='Computer Applications (BCA / MCA)' WHERE id=11 AND category_id=2");
    await conn.query("UPDATE departments SET name='Commerce & Finance' WHERE id=15 AND category_id=2");

    const wanted=[
      {name:'Information Technology', slug:'information-technology', code:'IT'},
      {name:'Artificial Intelligence', slug:'artificial-intelligence', code:'AI'},
      {name:'Business Administration / Management', slug:'business-administration-management', code:'BA'},
      {name:'Statistics', slug:'statistics', code:'STAT'},
      {name:'Economics', slug:'economics', code:'ECO'},
      {name:'English / Language Studies', slug:'english-language-studies', code:'ENG'},
    ];
    for(const w of wanted){
      const [ex]=await conn.query('SELECT id FROM departments WHERE category_id=? AND (slug=? OR name=?) LIMIT 1',[catId,w.slug,w.name]);
      let deptId;
      if(ex.length){ deptId=ex[0].id; await conn.query('UPDATE departments SET name=? WHERE id=?',[w.name,deptId]); }
      else { const [r]=await conn.query('INSERT INTO departments (category_id,name,slug,sort_order) VALUES (?,?,?,99)',[catId,w.name,w.slug]); deptId=r.insertId; }
      const [dom]=await conn.query('SELECT id FROM domains WHERE department_id=? LIMIT 1',[deptId]);
      if(!dom.length){ await conn.query('INSERT INTO domains (department_id,name,slug,sort_order) VALUES (?,?,?,0)',[deptId,w.name,w.slug]); }
      console.log(w.name, deptId);
    }
    await conn.commit();
    console.log('ok');
  }catch(e){ await conn.rollback(); throw e; } finally{ await conn.end(); }
})().catch(e=>{console.error(e.message); process.exit(1);});
