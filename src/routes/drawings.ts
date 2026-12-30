import express, { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Drawing, DrawingPage } from '../models/Drawing';

const router = express.Router();

/** API Gateway + Lambda cap a request near 4.5 MB once encoded; stay well under it. */
const MAX_INK = 3_500_000;

// Failures go to the shared error handler, which maps validation errors to 400.
const handle = (fn: (req: Request, res: Response) => Promise<unknown>) =>
    (req: Request, res: Response, next: NextFunction) => { fn(req, res).catch(next); };

for (const name of ['id', 'pageId']) {
    router.param(name, (req, res, next, value) => {
        if (!mongoose.isValidObjectId(value)) return res.status(404).json({ error: 'Drawing not found' });
        next();
    });
}

/** Only these fields can be set by a client; pages and ink have their own routes. */
const pickMeta = (body: any) => {
    const meta: Record<string, string> = {};
    for (const key of ['title', 'category', 'paper', 'thumbnail']) {
        if (typeof body?.[key] === 'string') meta[key] = body[key];
    }
    return meta;
};

// GET /api/drawings - every notebook, newest first, without ink
router.get('/', handle(async (req, res) => {
    const query: any = {};
    if (req.query.category) query.category = String(req.query.category);
    const drawings = await Drawing.find(query).sort({ updatedAt: -1 });
    res.json({ drawings, total: drawings.length });
}));

// POST /api/drawings - a new notebook with one blank page
router.post('/', handle(async (req, res) => {
    const drawing = new Drawing(pickMeta(req.body));
    await drawing.validate();
    const page = await DrawingPage.create({ drawingId: drawing._id });
    drawing.pageIds = [page._id as mongoose.Types.ObjectId];
    await drawing.save();
    res.status(201).json(drawing);
}));

router.get('/:id', handle(async (req, res) => {
    const drawing = await Drawing.findById(req.params.id);
    if (!drawing) return res.status(404).json({ error: 'Drawing not found' });
    res.json(drawing);
}));

router.put('/:id', handle(async (req, res) => {
    const drawing = await Drawing.findByIdAndUpdate(req.params.id, { $set: pickMeta(req.body) }, { new: true, runValidators: true });
    if (!drawing) return res.status(404).json({ error: 'Drawing not found' });
    res.json(drawing);
}));

router.delete('/:id', handle(async (req, res) => {
    const drawing = await Drawing.findByIdAndDelete(req.params.id);
    if (!drawing) return res.status(404).json({ error: 'Drawing not found' });
    await DrawingPage.deleteMany({ drawingId: drawing._id });
    res.json({ message: 'Drawing deleted successfully' });
}));

// PUT /api/drawings/:id/order - rearrange pages; the list must hold exactly the pages the notebook has now
router.put('/:id/order', handle(async (req, res) => {
    const pageIds: unknown = req.body?.pageIds;
    if (!Array.isArray(pageIds) || !pageIds.length || new Set(pageIds).size !== pageIds.length ||
        !pageIds.every((p) => typeof p === 'string' && mongoose.isValidObjectId(p))) {
        return res.status(400).json({ error: 'pageIds must be a list of pages' });
    }
    const drawing = await Drawing.findOneAndUpdate(
        { _id: req.params.id, pageIds: { $size: pageIds.length, $all: pageIds } },
        { $set: { pageIds } },
        { new: true }
    );
    if (!drawing) return res.status(409).json({ error: 'The pages changed on another device' });
    res.json(drawing);
}));

// PUT /api/drawings/:id/pages - make sure these pages exist, adding the missing ones at the end in this order.
// The client picks the ids, so a page can be written on offline, and repeating a request adds nothing twice.
router.put('/:id/pages', handle(async (req, res) => {
    const pageIds: unknown = req.body?.pageIds;
    if (!Array.isArray(pageIds) || !pageIds.length || pageIds.length > 1000 ||
        !pageIds.every((p) => typeof p === 'string' && /^[0-9a-f]{24}$/.test(p))) {
        return res.status(400).json({ error: 'pageIds must be a list of pages' });
    }
    const drawingId = req.params.id;
    if (!await Drawing.exists({ _id: drawingId })) return res.status(404).json({ error: 'Drawing not found' });
    if (await DrawingPage.exists({ _id: { $in: pageIds }, drawingId: { $ne: drawingId } })) {
        return res.status(400).json({ error: 'A page belongs to another notebook' });
    }
    await DrawingPage.bulkWrite(pageIds.map((p) => ({
        updateOne: {
            filter: { _id: new mongoose.Types.ObjectId(p as string), drawingId: new mongoose.Types.ObjectId(drawingId) },
            update: { $setOnInsert: { ink: '', rev: 0, lastSaveId: '' } },
            upsert: true,
        },
    })));
    const drawing = await Drawing.findByIdAndUpdate(drawingId, { $addToSet: { pageIds: { $each: pageIds } } }, { new: true });
    if (!drawing) return res.status(404).json({ error: 'Drawing not found' });
    res.json(drawing);
}));

// POST /api/drawings/:id/pages - add a page after `afterId` (or at the end), blank or a copy of `copyOf`
router.post('/:id/pages', handle(async (req, res) => {
    const drawing = await Drawing.findById(req.params.id);
    if (!drawing) return res.status(404).json({ error: 'Drawing not found' });
    let ink = '';
    if (req.body?.copyOf !== undefined) {
        const source = mongoose.isValidObjectId(req.body.copyOf)
            && await DrawingPage.findOne({ _id: String(req.body.copyOf), drawingId: drawing._id });
        if (!source) return res.status(404).json({ error: 'Page not found' });
        ink = source.ink;
    }
    const page = await DrawingPage.create({ drawingId: drawing._id, ink });
    const after = drawing.pageIds.findIndex((p) => String(p) === String(req.body?.afterId));
    const updated = await Drawing.findByIdAndUpdate(
        drawing._id,
        { $push: { pageIds: { $each: [page._id], ...(after >= 0 ? { $position: after + 1 } : {}) } } },
        { new: true }
    );
    res.status(201).json({ drawing: updated, pageId: page._id });
}));

router.get('/:id/pages/:pageId', handle(async (req, res) => {
    const page = await DrawingPage.findOne({ _id: req.params.pageId, drawingId: req.params.id });
    if (!page) return res.status(404).json({ error: 'Page not found' });
    res.json({ ink: page.ink, rev: page.rev, lastSaveId: page.lastSaveId });
}));

// PUT /api/drawings/:id/pages/:pageId - save one page's ink, if it is still based on the stored version
router.put('/:id/pages/:pageId', handle(async (req, res) => {
    const { ink, baseRev, saveId } = req.body ?? {};
    if (typeof ink !== 'string' || !Number.isInteger(baseRev) || typeof saveId !== 'string') {
        return res.status(400).json({ error: 'ink, baseRev and saveId are required' });
    }
    if (ink.length > MAX_INK) return res.status(413).json({ error: 'This page is full' });

    const where = { _id: req.params.pageId, drawingId: req.params.id };
    const page = await DrawingPage.findOneAndUpdate(
        { ...where, rev: baseRev },
        { $set: { ink, lastSaveId: saveId }, $inc: { rev: 1 } },
        { new: true }
    );
    if (!page) {
        const current = await DrawingPage.findOne(where);
        if (!current) return res.status(404).json({ error: 'Page not found' });
        return res.status(409).json({ error: 'Page changed on another device', rev: current.rev, lastSaveId: current.lastSaveId });
    }
    // Moves the notebook to the top of the shelf.
    await Drawing.updateOne({ _id: req.params.id }, { $set: { updatedAt: new Date() } });
    res.json({ rev: page.rev });
}));

router.delete('/:id/pages/:pageId', handle(async (req, res) => {
    // The "at least two pages" condition keeps a notebook from ever losing its last page.
    const drawing = await Drawing.findOneAndUpdate(
        { _id: req.params.id, pageIds: req.params.pageId, 'pageIds.1': { $exists: true } },
        { $pull: { pageIds: req.params.pageId } },
        { new: true }
    );
    if (!drawing) return res.status(400).json({ error: 'This page cannot be removed' });
    await DrawingPage.deleteOne({ _id: req.params.pageId, drawingId: req.params.id });
    res.json(drawing);
}));

export default router;
