
import mongoose from 'mongoose';
import { byMonth } from '../../src/api/controllers/aggregateController.js';

// Mock response object
const mockRes = {
    json: (data) => console.log('JSON Response:', JSON.stringify(data, null, 2)),
    status: (code) => ({
        json: (data) => console.log(`Status ${code} JSON:`, JSON.stringify(data, null, 2))
    })
};

// Mock request object
const mockReq = {
    query: {}
};

const MONGODB_URI = "mongodb+srv://ouvidoriadb:f7tgqnD46RV3lVg3@colabouvidoria.gk8g0dq.mongodb.net/ouvidoria?retryWrites=true&w=majority";

async function main() {
    try {
        console.log('🚀 Connecting to DB...');
        await mongoose.connect(MONGODB_URI);

        console.log('\n--- Testing /api/aggregate/by-month ---');
        await byMonth(mockReq, mockRes);

        console.log('\n--- Done ---');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

main();
