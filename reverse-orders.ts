import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { NoteOrder } from './src/models/NoteOrder';
import { connectToDatabase } from './src/config/database';

dotenv.config();

const reverseOrders = async () => {
    try {
        await connectToDatabase();

        console.log('🔄 Fetching current orders...');
        const currentOrders = await NoteOrder.find().sort({ order: 1 });

        if (currentOrders.length === 0) {
            console.log('⚠️ No orders found to reverse.');
            return;
        }

        console.log(`Found ${currentOrders.length} orders.`);

        // Get all order numbers
        const orderNumbers = currentOrders.map(doc => doc.order);

        // Reverse the order numbers
        const reversedOrderNumbers = [...orderNumbers].reverse();

        console.log('🔄 Reversing orders...');

        // Update each document with the new order
        for (let i = 0; i < currentOrders.length; i++) {
            const doc = currentOrders[i];
            const newOrder = reversedOrderNumbers[i];

            await NoteOrder.updateOne(
                { _id: doc._id },
                { $set: { order: newOrder } }
            );

            console.log(`Updated note ${doc.noteId}: ${doc.order} -> ${newOrder}`);
        }

        console.log('✅ Successfully reversed all note orders.');

    } catch (error) {
        console.error('❌ Error reversing orders:', error);
    } finally {
        await mongoose.connection.close();
        console.log('👋 Database connection closed.');
    }
};

reverseOrders();
