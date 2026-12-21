require('dotenv').config({path:require('path').join(__dirname,'..','.env')});
const mysql=require('mysql2/promise');
(async()=>{
 const c=await mysql.createConnection({host:process.env.DB_HOST,port:+process.env.DB_PORT,user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME});
 const [d]=await c.query(`SELECT dm.id,dm.slug,dm.name,dpt.slug dslug,c.slug cslug,c.id cid,dpt.id did FROM domains dm JOIN departments dpt ON dpt.id=dm.department_id JOIN categories c ON c.id=dpt.category_id WHERE c.slug IN ('application-projects','hardware-projects') ORDER BY c.slug,dm.sort_order,dm.id`);
 console.log(JSON.stringify(d,null,2));
 const [codes]=await c.query(`SELECT prefix,next_value FROM project_code_counters WHERE prefix IN ('JA','JV','AN','PH','ML','MT','PY','VL','NS','DN') ORDER BY prefix`);
 console.log(JSON.stringify(codes));
 await c.end();
})().catch(e=>{console.error(e);process.exit(1)});