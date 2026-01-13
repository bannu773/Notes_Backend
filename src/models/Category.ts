import mongoose, { Schema, Document } from 'mongoose';

export interface ICategory extends Document {
    name: string;
    imageUrl?: string;
    order: number;
    createdAt: Date;
    updatedAt: Date;
}

const CategorySchema: Schema = new Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    imageUrl: {
        type: String,
        required: false,
    },
    order: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});

export const Category = mongoose.model<ICategory>('Category', CategorySchema);
