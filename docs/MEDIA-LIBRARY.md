# Media Library deployment

The Media Library stores image metadata in PostgreSQL and image files in the existing Cloudinary account.

## Database migration

Before using the new Media Library endpoints, apply the additive Prisma migration:

```bash
npm run prisma:migrate --prefix backend
```

This applies `backend/src/prisma/migrations/20261203000000_add_media_library/migration.sql`. It creates only the `media_assets` table and indexes; it does not reset or rewrite existing content.

Then deploy the backend and frontend. The existing Render service must retain its current Cloudinary environment variables:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## Usage

- Open Admin → Media Library to upload, search, copy URLs and remove unused assets.
- In Admin → Settings, use the Media Library picker for the site logo and favicon.
- The reusable `MediaPicker` component can be used by other admin image fields as those forms are migrated.
- Deletion is blocked when the URL is referenced by the supported structured content records.

Existing Cloudinary images are not imported automatically. New uploads made through the library are registered for reuse. Existing images continue to work as before.
