import { prisma } from '../config/database.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { uploadFile, deleteFile } from '../services/storage.service.js';

const toAsset = (asset) => ({
  ...asset,
  size: Number(asset.size),
});

/** GET /api/admin/media */
export async function getMedia(req, res, next) {
  try {
    const { search = '', page = '1', limit = '30' } = req.query;
    const take = Math.min(Math.max(Number.parseInt(limit, 10) || 30, 1), 100);
    const currentPage = Math.max(Number.parseInt(page, 10) || 1, 1);
    const where = search.trim() ? {
      OR: [
        { filename: { contains: search.trim(), mode: 'insensitive' } },
        { altText: { contains: search.trim(), mode: 'insensitive' } },
        { folder: { contains: search.trim(), mode: 'insensitive' } },
      ],
    } : {};
    const [items, total] = await Promise.all([
      prisma.mediaAsset.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (currentPage - 1) * take, take }),
      prisma.mediaAsset.count({ where }),
    ]);
    return sendSuccess(res, { items: items.map(toAsset), total, page: currentPage, limit: take });
  } catch (err) { next(err); }
}

/** POST /api/admin/media */
export async function uploadMedia(req, res, next) {
  try {
    if (!req.file) return sendError(res, 'Choose an image to upload', 400);
    const folder = String(req.body.folder || 'library').trim().toLowerCase().replace(/[^a-z0-9/_-]/g, '-') || 'library';
    const uploaded = await uploadFile(req.file.buffer, req.file.mimetype, `media/${folder}`, req.file.originalname);
    const asset = await prisma.mediaAsset.create({
      data: {
        url: uploaded.url,
        publicId: uploaded.path,
        filename: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        folder,
        altText: String(req.body.altText || '').trim() || null,
      },
    });
    return sendSuccess(res, toAsset(asset), 'Image added to Media Library', 201);
  } catch (err) { next(err); }
}

/** PATCH /api/admin/media/:id */
export async function updateMedia(req, res, next) {
  try {
    const { altText, folder } = req.body;
    const asset = await prisma.mediaAsset.update({
      where: { id: req.params.id },
      data: {
        ...(altText !== undefined ? { altText: String(altText).trim() || null } : {}),
        ...(folder !== undefined ? { folder: String(folder).trim().toLowerCase().replace(/[^a-z0-9/_-]/g, '-') || 'library' } : {}),
      },
    });
    return sendSuccess(res, toAsset(asset), 'Media details updated');
  } catch (err) {
    if (err.code === 'P2025') return sendError(res, 'Media item not found', 404);
    next(err);
  }
}

/** DELETE /api/admin/media/:id — never delete a file still referenced by site content. */
export async function deleteMedia(req, res, next) {
  try {
    const asset = await prisma.mediaAsset.findUnique({ where: { id: req.params.id } });
    if (!asset) return sendError(res, 'Media item not found', 404);

    const checks = await Promise.all([
      prisma.siteSetting.count({ where: { OR: [{ logo: asset.url }, { favicon: asset.url }] } }),
      prisma.banner.count({ where: { imageUrl: asset.url } }),
      prisma.feature.count({ where: { imageUrl: asset.url } }),
      prisma.category.count({ where: { imageUrl: asset.url } }),
      prisma.product.count({ where: { OR: [{ mainImage: asset.url }] } }),
      prisma.productImage.count({ where: { url: asset.url } }),
      prisma.teamMember.count({ where: { imageUrl: asset.url } }),
      prisma.galleryAlbum.count({ where: { coverImageUrl: asset.url } }),
      prisma.galleryImage.count({ where: { url: asset.url } }),
      prisma.seOSetting.count({ where: { ogImage: asset.url } }),
    ]);
    const usedCount = checks.reduce((sum, count) => sum + count, 0);
    if (usedCount > 0) {
      return sendError(res, `This image is currently used in ${usedCount} site location(s). Remove it from those locations before deleting it.`, 409);
    }

    await deleteFile(asset.publicId);
    await prisma.mediaAsset.delete({ where: { id: asset.id } });
    return sendSuccess(res, null, 'Image deleted from Media Library');
  } catch (err) { next(err); }
}
