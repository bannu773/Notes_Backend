import express, { Request, Response } from 'express';
import multer from 'multer';
import { storage } from '../config/cloudinary';

const router = express.Router();
const upload = multer({ storage });

// POST /api/upload - Upload an image and get the URL
router.post('/', upload.single('image'), (req: Request, res: Response) => {
    try {
        if (!(req as any).file) {
            return res.status(400).json({ error: 'No image file provided' });
        }
        const imageUrl = (req as any).file.path;
        res.json({ url: imageUrl });
    } catch (error) {
        console.error('Error uploading image:', error);
        res.status(500).json({ error: 'Failed to upload image' });
    }
});

export default router;
