
import mongoose from 'mongoose';
// Schema for AggregationCache to avoid importing model that might have other dependencies
const { Schema } = mongoose;

const aggregationCacheSchema = new Schema({
    key: { type: String, required: true, unique: true },
    data: { type: Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, required: true }
}, { timestamps: true, collection: 'aggregation_cache' });

const AggregationCache = mongoose.models.AggregationCache || mongoose.model('AggregationCache', aggregationCacheSchema);

// Connection String Hardcoded for Maintenance
const MONGODB_URI = "mongodb+srv://ouvidoriadb:f7tgqnD46RV3lVg3@colabouvidoria.gk8g0dq.mongodb.net/ouvidoria?retryWrites=true&w=majority";

async function main() {
    try {
        console.log('🚀 Iniciando limpeza de cache (Standalone)...');

        await mongoose.connect(MONGODB_URI);
        console.log('✅ Conectado ao banco de dados');

        const result = await AggregationCache.deleteMany({});
        console.log(`🗑️  Total de itens deletados do cache: ${result.deletedCount}`);

        console.log('✅ Limpeza concluída com sucesso!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Erro ao limpar cache:', error);
        process.exit(1);
    }
}

main();
