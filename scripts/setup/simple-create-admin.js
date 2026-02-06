import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    nomeCompleto: { type: String, required: true },
    dataNascimento: { type: Date, required: true },
    matriculaPrefeitura: { type: String, required: true, unique: true, uppercase: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    telefone: { type: String, required: true },
    cargo: { type: String, required: true },
    role: { type: String, enum: ['admin', 'manager', 'viewer'], default: 'viewer' }
}, { collection: 'users' });

const User = mongoose.models.User || mongoose.model('User', userSchema);

async function createAdmin() {
    console.log('🔄 Conectando ao MongoDB...');
    try {
        const mongoUrl = process.env.MONGODB_ATLAS_URL;
        if (!mongoUrl) throw new Error('MONGODB_ATLAS_URL não definido');

        await mongoose.connect(mongoUrl);
        console.log('✅ Conectado!');

        const adminData = {
            username: 'admin',
            nomeCompleto: 'Administrador do Sistema',
            email: 'admin@sistema.com',
            matriculaPrefeitura: 'ADMIN001',
            telefone: '21999999999',
            cargo: 'Administrador',
            dataNascimento: new Date('1990-01-01'),
            role: 'admin'
        };

        const hashedPassword = await bcrypt.hash('admin123', 10);

        let user = await User.findOne({ username: 'admin' });

        if (user) {
            console.log('🔄 Usuário admin já existe, atualizando...');
            user.password = hashedPassword;
            Object.assign(user, adminData);
            await user.save();
        } else {
            console.log('✨ Criando novo usuário admin...');
            user = new User({ ...adminData, password: hashedPassword });
            await user.save();
        }

        console.log('✅ Usuário admin criado/atualizado com sucesso!');
        console.log('👤 Usuário: admin');
        console.log('🔑 Senha: admin123');
        process.exit(0);
    } catch (err) {
        console.error('❌ Erro:', err);
        process.exit(1);
    }
}

createAdmin();
