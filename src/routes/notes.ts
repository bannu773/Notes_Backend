import express, { Request, Response } from 'express';
import { Note } from '../models/Note';
import mongoose from 'mongoose';

const router = express.Router();

// GET /api/notes - Get all notes with search and filtering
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
        const limitNum = parseInt(limit as string); // Don't default here yet

        // If limit is 0, we want all documents. If it's undefined/NaN, default to 50.
        const effectiveLimit = (!isNaN(limitNum) && limitNum === 0) ? 0 : (limitNum || 50);

        const skip = (pageNum - 1) * (effectiveLimit === 0 ? 0 : effectiveLimit);

        let queryBuilder = Note.find(query).sort({ createdAt: -1 }).skip(skip);

        if (effectiveLimit > 0) {
            queryBuilder = queryBuilder.limit(effectiveLimit);
        }

        const notes = await queryBuilder;

        const total = await Note.countDocuments(query);

        res.json({
            notes,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum)
        });
    } catch (error) {
        console.error('Error fetching notes:', error);
        res.status(500).json({ error: 'Failed to fetch notes' });
    }
});

// GET /api/notes/:id - Get a single note
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const note = await Note.findById(req.params.id);
        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }
        res.json(note);
    } catch (error) {
        console.error('Error fetching note:', error);
        res.status(500).json({ error: 'Failed to fetch note' });
    }
});

import multer from 'multer';
import { storage } from '../config/cloudinary';

const upload = multer({ storage });

// POST /api/notes - Create a new note
router.post('/', upload.single('image'), async (req: Request, res: Response) => {
    try {
        const noteData = req.body;
        if ((req as any).file) {
            noteData.imageUrl = (req as any).file.path;
        }

        // Parse tags if they are sent as a string (FormData limitation)
        if (typeof noteData.tags === 'string') {
            noteData.tags = noteData.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
        }

        const note = new Note(noteData);
        await note.save();
        res.status(201).json(note);
    } catch (error) {
        console.error('Error creating note:', error);
        res.status(400).json({ error: 'Failed to create note' });
    }
});

// PUT /api/notes/:id - Update a note
router.put('/:id', upload.single('image'), async (req: Request, res: Response) => {
    try {
        const noteData = req.body;
        if ((req as any).file) {
            noteData.imageUrl = (req as any).file.path;
        }

        // Parse tags if they are sent as a string
        if (typeof noteData.tags === 'string') {
            noteData.tags = noteData.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
        }

        const note = await Note.findByIdAndUpdate(
            req.params.id,
            { ...noteData, updatedAt: new Date() },
            { new: true, runValidators: true }
        );

        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }

        res.json(note);
    } catch (error) {
        console.error('Error updating note:', error);
        res.status(400).json({ error: 'Failed to update note' });
    }
});

// DELETE /api/notes/:id - Delete a note
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const note = await Note.findByIdAndDelete(req.params.id);
        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }
        res.json({ message: 'Note deleted successfully' });
    } catch (error) {
        console.error('Error deleting note:', error);
        res.status(500).json({ error: 'Failed to delete note' });
    }
});

export default router;
