import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { NoteOrder } from './src/models/NoteOrder';
import { connectToDatabase } from './src/config/database';
import fs from 'fs';

dotenv.config();

const verifyOrders = async () => {
    const logStream = fs.createWriteStream('verification-result-2.txt', { flags: 'a' });
    const log = (msg: string) => {
        console.log(msg);
        logStream.write(msg + '\n');
    };

    try {
        await connectToDatabase();

        log('🔄 Fetching current orders...');
        const currentOrders = await NoteOrder.find().sort({ order: 1 });

        if (currentOrders.length === 0) {
            log('⚠️ No orders found.');
            return;
        }

        log(`Found ${currentOrders.length} orders.`);
        currentOrders.forEach(doc => {
            log(`Note ${doc.noteId}: Order ${doc.order} (Updated: ${doc.updatedAt})`);
        });

    } catch (error) {
        log(`❌ Error verifying orders: ${error}`);
    } finally {
        await mongoose.connection.close();
        log('👋 Database connection closed.');
        logStream.end();
    }
};

verifyOrders();
