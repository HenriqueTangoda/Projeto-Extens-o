const express = require('express');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose(); // Importa o sqlite3

const app = express();
const port = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- CONFIGURAÇÃO DO BANCO DE DADOS (SQLite) ---
const DB_PATH = path.join(__dirname, 'data', 'clientes.db');
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Erro ao abrir o banco de dados:', err.message);
    } else {
        console.log('Conectado ao banco de dados SQLite.');
        db.run(`
            CREATE TABLE IF NOT EXISTS clientes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                email TEXT,
                tamanho TEXT NOT NULL,
                telefone TEXT
            )
        `, (err) => {
            if (err) {
                console.error('Erro ao criar tabela:', err.message);
            } else {
                console.log('Tabela "clientes" verificada/criada com sucesso.');
                
                // Opcional: Função para migrar dados do JSON APENAS na primeira execução
                migrarDadosIniciais();
            }
        });
    }
});

// Função para migrar dados do JSON para o DB se a tabela estiver vazia
function migrarDadosIniciais() {
    db.get("SELECT COUNT(*) AS count FROM clientes", (err, row) => {
        if (err || row.count > 0) return; // Não migra se já houver dados

        const jsonPath = path.join(__dirname, 'data', 'clientes.json');
        if (fs.existsSync(jsonPath)) {
            const data = fs.readFileSync(jsonPath, 'utf8');
            const clientes = JSON.parse(data);
            
            db.serialize(() => {
                const stmt = db.prepare("INSERT INTO clientes (nome, email, tamanho, telefone) VALUES (?, ?, ?, ?)");
                clientes.forEach(cliente => {
                    stmt.run(cliente.nome, cliente.email, cliente.tamanho, cliente.telefone);
                });
                stmt.finalize(() => {
                    console.log(`Migração inicial de ${clientes.length} clientes concluída.`);
                });
            });
        }
    });
}
// ----------------------------------------------------


// --- ROTA DE LEITURA (Read - Filtragem por Tamanho) ---
// Rota original modificada para ler do DB
app.post('/filtrar-clientes', (req, res) => {
    const { tamanho } = req.body;

    if (!tamanho) {
        return res.status(400).json({ error: 'Tamanho é obrigatório.' });
    }

    const sql = "SELECT * FROM clientes WHERE tamanho = ?";
    db.all(sql, [tamanho], (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'Erro ao buscar clientes no banco de dados.' });
        }
        res.json({ clientes: rows });
    });
});


app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});

// --- ROTA DE INSERÇÃO (Create) ---
app.post('/adicionar-cliente', (req, res) => {
    const { nome, email, tamanho, telefone } = req.body;

    if (!nome || !tamanho) {
        return res.status(400).json({ error: 'Nome e Tamanho são obrigatórios.' });
    }

    const sql = "INSERT INTO clientes (nome, email, tamanho, telefone) VALUES (?, ?, ?, ?)";
    db.run(sql, [nome, email, tamanho, telefone], function(err) {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'Erro ao adicionar cliente.' });
        }
        // Retorna a ID do novo cliente
        res.status(201).json({ 
            message: 'Cliente adicionado com sucesso!', 
            id: this.lastID 
        });
    });
});

// --- ROTA DE DELEÇÃO (Delete) ---
app.delete('/deletar-cliente/:id', (req, res) => {
    const id = req.params.id; // Captura o ID da URL

    const sql = "DELETE FROM clientes WHERE id = ?";
    db.run(sql, id, function(err) {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'Erro ao deletar cliente.' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Cliente não encontrado.' });
        }
        res.json({ message: 'Cliente deletado com sucesso!' });
    });
});

// --- ROTA DE ATUALIZAÇÃO (Update) ---
app.put('/editar-cliente/:id', (req, res) => {
    const id = req.params.id;
    const { nome, email, tamanho, telefone } = req.body;

    // Garante que os campos obrigatórios sejam fornecidos
    if (!nome || !tamanho) {
        return res.status(400).json({ error: 'Nome e Tamanho são obrigatórios.' });
    }

    const sql = `UPDATE clientes 
                 SET nome = ?, email = ?, tamanho = ?, telefone = ? 
                 WHERE id = ?`;

    db.run(sql, [nome, email, tamanho, telefone, id], function(err) {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'Erro ao atualizar cliente.' });
        }
        if (this.changes === 0) {
            // Se this.changes for 0, significa que o ID não foi encontrado
            return res.status(404).json({ error: 'Cliente não encontrado.' });
        }
        res.json({ message: 'Cliente atualizado com sucesso!' });
    });
});