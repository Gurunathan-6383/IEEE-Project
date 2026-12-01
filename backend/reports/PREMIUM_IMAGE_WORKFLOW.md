# Premium project image workflow

All project cover images are generated into `frontend/public/images/projects/` as 1280x720 WebP files.

## Source of truth

`backend/reports/project-image-map.json` stores:

- project ID
- exact project title
- department/domain
- generated filename and public URL
- full generation prompt and seed
- byte size and SHA-256 hash

The generator writes the map atomically after every image, so an interrupted run resumes without replacing completed images.

## Commands

```bash
# Generate missing project-specific covers (resumable)
node backend/reports/generate-premium-images.js

# Reapply the map to MySQL and frontend/src/data/fallback.js
node backend/reports/apply-premium-image-map.js

# Verify dimensions, uniqueness, title mapping, DB URLs, API URLs and preservation totals
node backend/reports/verify-premium-images.js
```

The generator uses the working Pollinations FLUX endpoint with a 45-second keyless rate limit. It never retries the failed OpenCode provider.

`backend/scripts/generate-project-images.js` and the admin image-generation endpoint preserve existing WebP/uploaded covers unless `force` is explicitly passed, so future unique uploads are not overwritten.
