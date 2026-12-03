import express, { Request, Response } from 'express';
import { WebNote } from '../models/WebNote';

const router = express.Router();

// GET /api/webnotes - Get all web notes (lightweight - without content)
router.get('/', async (req: Request, res: Response) => {
    try {
        const { search, category, tag, limit, page } = req.query;

        const query: any = {};

        if (search) {
            query.$text = { $search: search as string };
        }

        if (category) {
            query.category = category;
        }

        if (tag) {
            query.tags = tag;
        }

        const pageNum = parseInt(page as string) || 1;
        const limitNum = parseInt(limit as string);

        const effectiveLimit = (!isNaN(limitNum) && limitNum === 0) ? 0 : (limitNum || 50);
        const skip = (pageNum - 1) * (effectiveLimit === 0 ? 0 : effectiveLimit);

        // Only select metadata, not the actual content for lightweight listing
        let queryBuilder = WebNote.find(query)
            .select('-htmlContent -cssContent -jsContent')
            .sort({ createdAt: -1 })
            .skip(skip);

        if (effectiveLimit > 0) {
            queryBuilder = queryBuilder.limit(effectiveLimit);
        }

        const webNotes = await queryBuilder;
        const total = await WebNote.countDocuments(query);

        res.json({
            webNotes,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum)
        });
    } catch (error) {
        console.error('Error fetching web notes:', error);
        res.status(500).json({ error: 'Failed to fetch web notes' });
    }
});

// GET /api/webnotes/:id - Get a single web note with full content
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const webNote = await WebNote.findById(req.params.id);
        if (!webNote) {
            return res.status(404).json({ error: 'Web note not found' });
        }
        res.json(webNote);
    } catch (error) {
        console.error('Error fetching web note:', error);
        res.status(500).json({ error: 'Failed to fetch web note' });
    }
});

// GET /api/webnotes/:id/content - Get only the content of a web note (for lazy loading)
router.get('/:id/content', async (req: Request, res: Response) => {
    try {
        const webNote = await WebNote.findById(req.params.id).select('htmlContent cssContent jsContent');
        if (!webNote) {
            return res.status(404).json({ error: 'Web note not found' });
        }
        res.json({
            htmlContent: webNote.htmlContent,
            cssContent: webNote.cssContent,
            jsContent: webNote.jsContent
        });
    } catch (error) {
        console.error('Error fetching web note content:', error);
        res.status(500).json({ error: 'Failed to fetch web note content' });
    }
});

// POST /api/webnotes - Create a new web note
router.post('/', async (req: Request, res: Response) => {
    try {
        const webNoteData = req.body;

        // Parse tags if they are sent as a string
        if (typeof webNoteData.tags === 'string') {
            webNoteData.tags = webNoteData.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
        }

        const webNote = new WebNote(webNoteData);
        await webNote.save();
        res.status(201).json(webNote);
    } catch (error) {
        console.error('Error creating web note:', error);
        res.status(400).json({ error: 'Failed to create web note' });
    }
});

// PUT /api/webnotes/:id - Update a web note
router.put('/:id', async (req: Request, res: Response) => {
    try {
        const webNoteData = req.body;

        // Parse tags if they are sent as a string
        if (typeof webNoteData.tags === 'string') {
            webNoteData.tags = webNoteData.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
        }

        const webNote = await WebNote.findByIdAndUpdate(
            req.params.id,
            { ...webNoteData, updatedAt: new Date() },
            { new: true, runValidators: true }
        );

        if (!webNote) {
            return res.status(404).json({ error: 'Web note not found' });
        }

        res.json(webNote);
    } catch (error) {
        console.error('Error updating web note:', error);
        res.status(400).json({ error: 'Failed to update web note' });
    }
});

// DELETE /api/webnotes/:id - Delete a web note
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const webNote = await WebNote.findByIdAndDelete(req.params.id);
        if (!webNote) {
            return res.status(404).json({ error: 'Web note not found' });
        }
        res.json({ message: 'Web note deleted successfully' });
    } catch (error) {
        console.error('Error deleting web note:', error);
        res.status(500).json({ error: 'Failed to delete web note' });
    }
});

export default router;
