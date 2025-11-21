// --- LÓGICA PARA FILTRAR E EXIBIR CLIENTES (READ) ---
document.getElementById('notification-form').addEventListener('submit', async function(event) {
    event.preventDefault();

    const tamanho = document.getElementById('tamanho-select').value;
    const resultadoDiv = document.getElementById('resultado');
    const listaClientesDiv = document.getElementById('lista-clientes');

    resultadoDiv.textContent = '';
    listaClientesDiv.innerHTML = '';
    resultadoDiv.classList.remove('alert-success', 'alert-info', 'alert-danger');

    try {
        const response = await fetch('/filtrar-clientes', { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tamanho })
        });

        const data = await response.json();

        if (response.ok) {
            if (data.clientes && data.clientes.length > 0) {
                resultadoDiv.textContent = `Encontrados ${data.clientes.length} clientes para o tamanho ${tamanho}:`;
                resultadoDiv.classList.add('alert-success');
                
                const ul = document.createElement('ul');
                ul.className = 'list-group';
                
                data.clientes.forEach(cliente => {
                    const li = document.createElement('li');
                    li.id = `cliente-${cliente.id}`; // Adiciona um ID para facilitar a edição
                    li.className = 'list-group-item d-flex justify-content-between align-items-center'; 
                    
                    // Exibe o cliente e os botões
                    li.innerHTML = criarVisualizacaoCliente(cliente); 
                    ul.appendChild(li);
                });
                
                listaClientesDiv.appendChild(ul);

            } else {
                resultadoDiv.textContent = `Nenhum cliente encontrado para o tamanho ${tamanho}.`;
                resultadoDiv.classList.add('alert-info');
            }
        } else {
            resultadoDiv.textContent = data.error;
            resultadoDiv.classList.add('alert-danger');
        }
    } catch (error) {
        resultadoDiv.textContent = 'Erro ao conectar com o servidor.';
        resultadoDiv.classList.add('alert-danger');
    }

    resultadoDiv.classList.remove('d-none');
});

// Função auxiliar para criar o HTML de visualização do cliente
function criarVisualizacaoCliente(cliente) {
    return `
        <div id="dados-cliente-${cliente.id}">
            <strong>Nome:</strong> ${cliente.nome} 
            <span class="badge badge-secondary">${cliente.tamanho}</span><br>
            <strong>Email:</strong> ${cliente.email || 'N/A'}<br>
            <strong>Telefone:</strong> ${cliente.telefone || 'N/A'}
        </div>
        <div class="btn-group">
            <button class="btn btn-warning btn-sm mr-2" onclick='abrirFormularioEdicao(${JSON.stringify(cliente)})'>Editar</button>
            <button class="btn btn-danger btn-sm" onclick="deletarCliente(${cliente.id})">Excluir</button>
        </div>
    `;
}

// --- LÓGICA PARA ADICIONAR NOVO CLIENTE (CREATE) ---
document.getElementById('adicionar-cliente-form').addEventListener('submit', async function(event) {
    event.preventDefault();

    const form = event.target;
    const nome = document.getElementById('nome-input').value;
    const email = document.getElementById('email-input').value;
    const telefone = document.getElementById('telefone-input').value;
    const tamanho = document.getElementById('tamanho-add-select').value;
    
    const resultadoDiv = document.getElementById('adicionar-resultado');
    resultadoDiv.classList.remove('d-none', 'alert-success', 'alert-danger');

    try {
        const response = await fetch('/adicionar-cliente', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, email, tamanho, telefone })
        });

        const data = await response.json();

        if (response.ok) {
            resultadoDiv.textContent = data.message;
            resultadoDiv.classList.add('alert-success');
            form.reset(); // Limpa o formulário
            // Tenta atualizar a lista de clientes para incluir o novo
            document.getElementById('notification-form').dispatchEvent(new Event('submit')); 
        } else {
            resultadoDiv.textContent = data.error || 'Erro ao adicionar cliente.';
            resultadoDiv.classList.add('alert-danger');
        }
    } catch (error) {
        resultadoDiv.textContent = 'Erro ao conectar com o servidor.';
        resultadoDiv.classList.add('alert-danger');
    }
});


// --- LÓGICA PARA DELETAR CLIENTE (DELETE) ---
async function deletarCliente(id) {
    if (!confirm("Tem certeza que deseja deletar este cliente?")) {
        return;
    }

    try {
        const response = await fetch(`/deletar-cliente/${id}`, {
            method: 'DELETE',
        });

        const data = await response.json();

        if (response.ok) {
            alert(data.message); 
            // Força a atualização da lista após a exclusão
            document.getElementById('notification-form').dispatchEvent(new Event('submit')); 
        } else {
            alert(data.error || 'Erro desconhecido ao deletar.');
        }
    } catch (error) {
        alert('Erro ao comunicar com o servidor para deletar o cliente.');
    }
}

// --- NOVAS FUNÇÕES PARA EDITAR CLIENTE (UPDATE) ---

// 1. Abre o formulário de edição em linha
function abrirFormularioEdicao(cliente) {
    const li = document.getElementById(`cliente-${cliente.id}`);
    
    // Cria o HTML do formulário de edição
    li.innerHTML = `
        <div class="row w-100">
            <div class="col-12 mb-2">
                <input type="text" id="edit-nome-${cliente.id}" class="form-control form-control-sm" value="${cliente.nome}" placeholder="Nome" required>
            </div>
            <div class="col-6 mb-2">
                <input type="email" id="edit-email-${cliente.id}" class="form-control form-control-sm" value="${cliente.email || ''}" placeholder="E-mail">
            </div>
            <div class="col-6 mb-2">
                <input type="text" id="edit-telefone-${cliente.id}" class="form-control form-control-sm" value="${cliente.telefone || ''}" placeholder="Telefone">
            </div>
            <div class="col-12 mb-2">
                <select id="edit-tamanho-${cliente.id}" class="form-control form-control-sm" required>
                    <option value="P" ${cliente.tamanho === 'P' ? 'selected' : ''}>P - Pequeno</option>
                    <option value="M" ${cliente.tamanho === 'M' ? 'selected' : ''}>M - Médio</option>
                    <option value="G" ${cliente.tamanho === 'G' ? 'selected' : ''}>G - Grande</option>
                </select>
            </div>
            <div class="col-12 d-flex justify-content-end">
                <button class="btn btn-success btn-sm mr-2" onclick="salvarEdicao(${cliente.id})">Salvar</button>
                <button class="btn btn-secondary btn-sm" onclick="cancelarEdicao(${cliente.id}, ${JSON.stringify(cliente)})">Cancelar</button>
            </div>
        </div>
    `;
}

// 2. Envia a requisição PUT para o servidor
async function salvarEdicao(id) {
    const nome = document.getElementById(`edit-nome-${id}`).value;
    const email = document.getElementById(`edit-email-${id}`).value;
    const telefone = document.getElementById(`edit-telefone-${id}`).value;
    const tamanho = document.getElementById(`edit-tamanho-${id}`).value;

    if (!nome || !tamanho) {
        alert("Nome e Tamanho são obrigatórios!");
        return;
    }

    try {
        const response = await fetch(`/editar-cliente/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, email, tamanho, telefone })
        });

        const data = await response.json();

        if (response.ok) {
            alert(data.message);
            // Atualiza a lista para mostrar os novos dados (melhor prática)
            document.getElementById('notification-form').dispatchEvent(new Event('submit')); 
        } else {
            alert(data.error || 'Erro ao salvar edição.');
        }
    } catch (error) {
        alert('Erro ao conectar com o servidor para salvar a edição.');
    }
}

// 3. Cancela a edição e volta para a visualização
function cancelarEdicao(id, clienteOriginal) {
    const li = document.getElementById(`cliente-${id}`);
    li.innerHTML = criarVisualizacaoCliente(clienteOriginal);
}