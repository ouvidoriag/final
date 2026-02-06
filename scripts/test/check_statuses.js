
import mongoose from 'mongoose';
const { Schema } = mongoose;

// Minimal Schema
const recordSchema = new Schema({}, { strict: false, collection: 'records' });
const Record = mongoose.model('Record', recordSchema);

const MONGODB_URI = "mongodb+srv://ouvidoriadb:f7tgqnD46RV3lVg3@colabouvidoria.gk8g0dq.mongodb.net/ouvidoria?retryWrites=true&w=majority";

async function main() {
    try {
        console.log('🚀 Checking Distinct Statuses...');
        await mongoose.connect(MONGODB_URI);

        const statuses = await Record.distinct('status');
        console.log('Unique "status" values:', statuses);

        const statusDemandas = await Record.distinct('statusDemanda');
        console.log('Unique "statusDemanda" values:', statusDemandas);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

main();
