import mongoose, { Schema, Document, Types } from 'mongoose';

export const PAPERS = ['ruled', 'grid', 'dots', 'plain'] as const;

/** A handwritten notebook. Its ink lives in DrawingPage so opening or saving one page never moves the rest. */
export interface IDrawing extends Document {
    title: string;
    category: string;
    paper: (typeof PAPERS)[number];
    pageIds: Types.ObjectId[];
    /** Small image (data URL) of the first page, for the shelf. */
    thumbnail: string;
    createdAt: Date;
    updatedAt: Date;
}

const drawingSchema: Schema = new Schema({
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, trim: true, default: '' },
    paper: { type: String, enum: PAPERS, default: 'ruled' },
    pageIds: [{ type: Schema.Types.ObjectId, ref: 'DrawingPage' }],
    thumbnail: { type: String, default: '', maxlength: 200_000 },
}, {
    timestamps: true,
    versionKey: false
});

drawingSchema.index({ updatedAt: -1 });
drawingSchema.index({ category: 1, updatedAt: -1 });

export const Drawing = mongoose.model<IDrawing>('Drawing', drawingSchema);

export interface IDrawingPage extends Document {
    drawingId: Types.ObjectId;
    /** Compact JSON written and read only by the client. */
    ink: string;
    /** Goes up by one on every save, so a stale device cannot silently overwrite newer ink. */
    rev: number;
    /** Client id of the last accepted save: lets a client recognise its own save after a lost response. */
    lastSaveId: string;
}

const drawingPageSchema: Schema = new Schema({
    drawingId: { type: Schema.Types.ObjectId, ref: 'Drawing', required: true, index: true },
    ink: { type: String, default: '' },
    rev: { type: Number, default: 0 },
    lastSaveId: { type: String, default: '' },
}, {
    timestamps: true,
    versionKey: false
});

export const DrawingPage = mongoose.model<IDrawingPage>('DrawingPage', drawingPageSchema);
