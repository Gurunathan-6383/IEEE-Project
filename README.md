# IEEE Projects Madurai — New Website

Brand-new React + Vite frontend, Express backend and dedicated MySQL database for S3 Technologies, Madurai. This project was created from scratch in its own folder and uses its own database (`ieee_projects_madurai_new`). No existing project, code or database is used.

## Ports

- Frontend: **http://localhost:5175** (configured in `frontend/vite.config.js`)
- Backend API: **http://localhost:4001**
- Buy Now button: **http://localhost:5175/projects**

## First-time setup

```powershell
# From this folder
npm install
npm run setup
npm run dev
```

`npm run setup` installs dependencies in `frontend/` and `backend/` and creates/seeds the new MySQL database using XAMPP's MySQL on port 3306 (root user with no password by default). Change credentials in `backend/.env` if your XAMPP setup differs.

## Admin panel

- URL: `http://localhost:5175/admin/login`
- Email: `admin@s3technologies.in`
- Password: `Admin@123`

The admin panel includes dashboard, project add/edit/delete, categories, departments, domains, project images, prices, students, orders and contact enquiries.

## Database

Run `npm run db:init` any time to create missing tables or seed initial data if the database is empty. It never touches other databases.

## Contact details shown on the site

S3 Technologies, #43, First Floor, North Masi Street, (Opp to Krishnan Kovil), Subburaja Lorry Services Upstairs, Simmakkal, Madurai – 625001.
Mobile: 97893-39435 / 96298-68306. Landline: 0452-4373398.

## Project structure

```
ieee-projects-madurai/
├── frontend/   React + Vite app (pages, components, assets, local project images)
├── backend/    Express API, MySQL config, database init script and uploads
└── package.json  Root dev orchestration scripts
```
