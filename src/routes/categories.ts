import express, { Request, Response } from 'express';
import multer from 'multer';
import { storage } from '../config/cloudinary';
import { Category } from '../models/Category';
import { Drawing } from '../models/Drawing';
import { Note } from '../models/Note';

const router = express.Router();
const upload = multer({ storage });

// GET /api/categories - Get all categories
router.get('/', async (req: Request, res: Response) => {
    try {
        const categories = await Category.find().sort({ order: 1 }).lean();
        res.json(categories);
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// POST /api/categories - Create a new category
router.post('/', upload.single('image'), async (req: Request, res: Response) => {
    try {
        const { name } = req.body;
        const imageUrl = (req as any).file?.path;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        const existingCategory = await Category.findOne({ name });
        if (existingCategory) {
            return res.status(400).json({ error: 'Category already exists' });
        }

        // Get max order
        const maxOrderCategory = await Category.findOne().sort({ order: -1 });
        const order = maxOrderCategory ? maxOrderCategory.order + 1 : 0;

        const category = new Category({
            name,
            imageUrl,
            order,
        });

        await category.save();
        res.status(201).json(category);
    } catch (error) {
        console.error('Error creating category:', error);
        res.status(500).json({ error: 'Failed to create category' });
    }
});

// PUT /api/categories/reorder - Reorder categories
router.put('/reorder', async (req: Request, res: Response) => {
    try {
        const { orders } = req.body; // Array of { id: string, order: number }

        if (!Array.isArray(orders)) {
            return res.status(400).json({ error: 'Orders must be an array' });
        }

        const bulkOps = orders.map((item: { id: string; order: number }) => ({
            updateOne: {
                filter: { _id: item.id },
                update: { $set: { order: item.order } },
            },
        }));

        if (bulkOps.length > 0) {
            await Category.bulkWrite(bulkOps);
        }

        res.json({ message: 'Categories reordered successfully' });
    } catch (error) {
        console.error('Error reordering categories:', error);
        res.status(500).json({ error: 'Failed to reorder categories' });
    }
});

// PUT /api/categories/:id - Update a category
router.put('/:id', upload.single('image'), async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name } = req.body;
        const imageUrl = (req as any).file?.path;

        const category = await Category.findById(id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        // If name changes, we might need to update Notes too (if we want to keep them in sync)
        // For now, let's assume name change is allowed and we update notes.
        if (name && name !== category.name) {
            const existingCategory = await Category.findOne({ name });
            if (existingCategory) {
                return res.status(400).json({ error: 'Category name already exists' });
            }

            // Update notes with old category name to new category name
            await Note.updateMany({ category: category.name }, { category: name });
            await Drawing.updateMany({ category: category.name }, { category: name }, { timestamps: false });
            category.name = name;
        }

        if (imageUrl) {
            category.imageUrl = imageUrl;
        }

        await category.save();
        res.json(category);
    } catch (error) {
        console.error('Error updating category:', error);
        res.status(500).json({ error: 'Failed to update category' });
    }
});

// DELETE /api/categories/:id - Delete a category
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const category = await Category.findById(id);

        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        // Check if there are notes in this category
        const notesCount = await Note.countDocuments({ category: category.name });
        if (notesCount > 0) {
            return res.status(400).json({ error: 'Cannot delete category with existing notes' });
        }

        await Category.findByIdAndDelete(id);
        res.json({ message: 'Category deleted successfully' });
    } catch (error) {
        console.error('Error deleting category:', error);
        res.status(500).json({ error: 'Failed to delete category' });
    }
});

export default router;
