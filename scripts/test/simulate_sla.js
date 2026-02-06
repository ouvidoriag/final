
import mongoose from 'mongoose';
import { slaSummary } from '../../src/api/controllers/slaController.js';

// Mock response object
const mockRes = {
    json: (data) => console.log('JSON Response:', JSON.stringify(data, null, 2)),
    status: (code) => ({
        json: (data) => console.log(`Status ${code} JSON:`, JSON.stringify(data, null, 2))
    }),
    setHeader: () => { },
    send: (data) => console.log('Send:', data)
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

        console.log('\n--- Testing /api/sla/summary ---');
        // Bypass withCache wrapper if needed, but slaSummary uses it internally.
        // We hope it prints to the mockRes.
        await slaSummary(mockReq, mockRes);

        console.log('\n--- Done ---');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

main();
