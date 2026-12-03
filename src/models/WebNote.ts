import mongoose, { Schema, Document } from 'mongoose';

export interface IWebNote extends Document {
    title: string;
    description: string;
    htmlContent: string;
    cssContent: string;
    jsContent: string;
    category: string;
    tags: string[];
    isRevision: boolean;
    priority: 'low' | 'medium' | 'high';
    type: string;
    createdAt: Date;
    updatedAt: Date;
}

const webNoteSchema: Schema = new Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200
    },
    description: {
        type: String,
        trim: true,
        default: ''
    },
    htmlContent: {
        type: String,
        required: true,
    },
    cssContent: {
        type: String,
        default: ''
    },
    jsContent: {
        type: String,
        default: ''
    },
    category: {
        type: String,
        required: true,
        trim: true,
    },
    tags: [{
        type: String,
        trim: true,
    }],
    isRevision: {
        type: Boolean,
        default: true
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    type: {
        type: String,
        default: 'webnote',
        immutable: true
    }
}, {
    timestamps: true,
    versionKey: false
});

// Indexes for better query performance
webNoteSchema.index({ category: 1 });
webNoteSchema.index({ tags: 1 });
webNoteSchema.index({ isRevision: 1 });
webNoteSchema.index({ priority: 1 });
webNoteSchema.index({ createdAt: -1 });

// Text search index
webNoteSchema.index({
    title: 'text',
    description: 'text',
    tags: 'text'
});

export const WebNote = mongoose.model<IWebNote>('WebNote', webNoteSchema);
