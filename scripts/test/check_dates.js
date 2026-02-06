
import mongoose from 'mongoose';
const { Schema } = mongoose;

const recordSchema = new Schema({}, { strict: false, collection: 'records' });
const Record = mongoose.model('Record', recordSchema);

const MONGODB_URI = "mongodb+srv://ouvidoriadb:f7tgqnD46RV3lVg3@colabouvidoria.gk8g0dq.mongodb.net/ouvidoria?retryWrites=true&w=majority";

async function main() {
    try {
        console.log('🚀 Checking Dates...');
        await mongoose.connect(MONGODB_URI);

        const count = await Record.countDocuments();
        console.log(`Total Records: ${count}`);

        const sample = await Record.find({ dataCriacaoIso: { $ne: null } }).limit(5).select('dataCriacaoIso dataDaCriacao');
        console.log('Sample Records with ISO Date:', sample);

        const today = new Date();
        const twoYearsAgo = new Date(today);
        twoYearsAgo.setMonth(today.getMonth() - 24);
        const minDateStr = twoYearsAgo.toISOString().slice(0, 10);
        console.log(`Checking records after: ${minDateStr}`);

        const recentCount = await Record.countDocuments({ dataCriacaoIso: { $gte: minDateStr } });
        console.log(`Records with dataCriacaoIso >= ${minDateStr}: ${recentCount}`);

        // Check regex match for 2024/2025/2026
        const regex2024 = await Record.countDocuments({ dataDaCriacao: { $regex: '2024' } });
        const regex2025 = await Record.countDocuments({ dataDaCriacao: { $regex: '2025' } });
        const regex2026 = await Record.countDocuments({ dataDaCriacao: { $regex: '2026' } });
        console.log(`Regex 2024: ${regex2024}`);
        console.log(`Regex 2025: ${regex2025}`);
        console.log(`Regex 2026: ${regex2026}`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

main();
