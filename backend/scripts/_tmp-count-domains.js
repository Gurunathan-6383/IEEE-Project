require('dotenv').config({path:require('path').join(__dirname,'..','.env')});
const mysql=require('mysql2/promise');
(async()=>{
 const c=await mysql.createConnection({host:process.env.DB_HOST,port:+process.env.DB_PORT,user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME});
 const [rows]=await c.query(`SELECT d.slug,COUNT(*) total,MIN(p.project_code) minc,MAX(p.project_code) maxc FROM projects p JOIN domains d ON d.id=p.domain_id WHERE d.slug IN ('java','android','php','matlab','python','vlsi','ns2') GROUP BY d.slug ORDER BY d.slug`);
 console.log(rows);
 await c.end();
})().catch(e=>{console.error(e.message);process.exit(1)});