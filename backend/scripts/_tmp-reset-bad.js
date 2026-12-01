require("dotenv").config({path: require("path").join(__dirname,"..",".env")});
const mysql=require("mysql2/promise");
function clean(v){return String(v==null?"":v).replace(/\s+/g," ").trim();}
function slugify(v){return clean(v).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,180);}
(async()=>{
  const conn=await mysql.createConnection({host:process.env.DB_HOST||"127.0.0.1",port:+(process.env.DB_PORT||3306),user:process.env.DB_USER||"root",password:process.env.DB_PASSWORD||"",database:process.env.DB_NAME||"ieee_projects_madurai_new"});
  const fixes=[
    {id:504, oldTitle:"Alzheimer’s & Depression Prediction Using EEG Signals"},
    {id:505, oldTitle:"BloodEye: Blood Group Detection with Eye Images"},
    {id:506, oldTitle:"DeepFlix: AI Powered OTT Content Recommendation System"},
  ];
  for(const f of fixes){
    const [[p]]=await conn.query("SELECT project_code FROM projects WHERE id=?",[f.id]);
    if(!p) continue;
    const slug=slugify(`${f.oldTitle}-${p.project_code}`);
    await conn.query(`UPDATE projects SET title=?, slug=?, base_paper_title=NULL, base_paper_authors=NULL, base_paper_journal=NULL, base_paper_year=NULL, base_paper_doi=NULL, base_paper_summary=NULL, base_paper_contribution=NULL, base_paper_publisher=NULL, base_paper_publication=NULL, base_paper_keywords=NULL, base_paper_publication_type=NULL, base_paper_citation=NULL, base_paper_pdf_url=NULL, base_paper_verified=0, base_paper_source=NULL, base_paper_abstract=NULL, base_paper_url=NULL, base_paper_file=NULL, reference_status='unverified', reference_doi=NULL, reference_link=NULL, reference_year=NULL, ieee_reference=NULL WHERE id=?`,[f.oldTitle, slug, f.id]);
    console.log('reset',f.id,f.oldTitle);
  }
  await conn.end();
})().catch(e=>{console.error(e);process.exit(1)});
