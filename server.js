// server.js COMPLETO para MongoDB
const express = require('express');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb'); // Importa ObjectId
require('dotenv').config(); // Carrega variáveis do arquivo .env

const app = express();
const port = 3000;

// Middleware para JSON e arquivos estáticos
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Variáveis de conexão
const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);
let db; // Variável global para o banco de dados

// Função de Conexão
async function connectToMongo() {
    try {
        await client.connect();
        db = client.db('ClienteDB'); // Nome do seu Banco de Dados no Atlas (pode ser o que você quiser)
        console.log('Conexão ao MongoDB Atlas estabelecida com sucesso!');
    } catch (err) {
        console.error('Erro ao conectar ao MongoDB Atlas:', err);
        process.exit(1); // Sai do processo se a conexão falhar
    }
}

// Inicia a conexão e o servidor
connectToMongo().then(() => {
    app.listen(port, () => {
        console.log(`Servidor rodando em http://localhost:${port}`);
    });
});

// --- ROTA DE ADIÇÃO (CREATE) ---
app.post('/adicionar-cliente', async (req, res) => {
    const { nome, email, tamanho, telefone } = req.body;
    if (!nome || !tamanho) {
        return res.status(400).json({ error: 'Nome e Tamanho são obrigatórios.' });
    }

    try {
        const result = await db.collection('clientes').insertOne({ nome, email, tamanho, telefone });
        res.status(201).json({ 
            message: 'Cliente adicionado com sucesso!', 
            id: result.insertedId 
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro ao adicionar cliente.' });
    }
});

// --- ROTA DE FILTRAGEM (READ) ---
app.post('/filtrar-clientes', async (req, res) => {
    const { tamanho } = req.body;
    let query = {};
    if (tamanho && tamanho !== 'Todos') {
        query = { tamanho };
    }

    try {
        const clientes = await db.collection('clientes').find(query).toArray();
        // Mapeia _id para id para compatibilidade com o front-end
        const clientesFormatados = clientes.map(c => ({
            id: c._id, // MongoDB usa _id
            nome: c.nome,
            email: c.email,
            tamanho: c.tamanho,
            telefone: c.telefone
        }));
        res.json({ clientes: clientesFormatados });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro ao buscar clientes.' });
    }
});

// --- ROTA DE ATUALIZAÇÃO (UPDATE) ---
app.put('/editar-cliente/:id', async (req, res) => {
    const id = req.params.id;
    const { nome, email, tamanho, telefone } = req.body;
    
    // Converte a string ID para o formato ObjectId do MongoDB
    let objectId;
    try {
        objectId = new ObjectId(id);
    } catch (e) {
        return res.status(400).json({ error: 'ID de cliente inválido.' });
    }

    try {
        const result = await db.collection('clientes').updateOne(
            { _id: objectId },
            { $set: { nome, email, tamanho, telefone } }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Cliente não encontrado.' });
        }
        res.json({ message: 'Cliente atualizado com sucesso!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro ao atualizar cliente.' });
    }
});

// --- ROTA DE DELEÇÃO (DELETE) ---
app.delete('/deletar-cliente/:id', async (req, res) => {
    const id = req.params.id;
    
    // Converte a string ID para o formato ObjectId do MongoDB
    let objectId;
    try {
        objectId = new ObjectId(id);
    } catch (e) {
        return res.status(400).json({ error: 'ID de cliente inválido.' });
    }

    try {
        const result = await db.collection('clientes').deleteOne({ _id: objectId });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Cliente não encontrado.' });
        }
        res.json({ message: 'Cliente deletado com sucesso!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro ao deletar cliente.' });
    }
});