// app.js
const http = require('http');
const { URL } = require('url');

// "Banco de dados" em memória
let alunos = [
  { id: 1, nome: 'João', nota1: 8, nota2: 7, nota3: 9 },
  { id: 2, nome: 'Maria', nota1: 6, nota2: 5, nota3: 7 },
];

// Função para calcular média e situação
const calcularMedia = (aluno) => {
  const media = (aluno.nota1 + aluno.nota2 + aluno.nota3) / 3;
  const situacao = media >= 7 ? "Aprovado" : "Reprovado";
  return { media: media.toFixed(2), situacao };
};

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const path = parsedUrl.pathname;
  const method = req.method;

  const sendJSON = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };

  // -------------------------------
  // GET /alunos → lista todos
  // -------------------------------
  if (method === 'GET' && path === '/alunos') {
    return sendJSON(200, alunos);
  }

  // -------------------------------
  // POST /alunos → cadastra aluno
  // -------------------------------
  if (method === 'POST' && path === '/alunos') {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      try {
        const novoAluno = JSON.parse(body);
        if (!novoAluno.nome || novoAluno.nota1 == null || novoAluno.nota2 == null || novoAluno.nota3 == null) {
          return sendJSON(400, { erro: 'Todos os campos são obrigatórios: nome, nota1, nota2, nota3' });
        }
        novoAluno.id = alunos.length + 1;
        alunos.push(novoAluno);
        sendJSON(201, { mensagem: 'Aluno cadastrado com sucesso!', aluno: novoAluno });
      } catch (error) {
        sendJSON(400, { erro: 'Corpo da requisição inválido' });
      }
    });
    return;
  }

  // -------------------------------
  // GET /alunos/:id → retorna aluno específico
  // -------------------------------
  if (method === 'GET' && path.startsWith('/alunos/') && !path.includes('/media/')) {
    const id = parseInt(path.split('/')[2]);
    const aluno = alunos.find(a => a.id === id);
    if (!aluno) return sendJSON(404, { erro: 'Aluno não encontrado' });
    return sendJSON(200, aluno);
  }

  // -------------------------------
  // GET /alunos/media/:id → calcula média
  // -------------------------------
  if (method === 'GET' && path.startsWith('/alunos/media/')) {
    const id = parseInt(path.split('/')[3]);
    const aluno = alunos.find(a => a.id === id);
    if (!aluno) return sendJSON(404, { erro: 'Aluno não encontrado' });

    const { media, situacao } = calcularMedia(aluno);
    return sendJSON(200, { aluno: aluno.nome, media, situacao });
  }

  // -------------------------------
  // PUT /alunos/:id → atualizar notas
  // -------------------------------
  if (method === 'PUT' && path.startsWith('/alunos/') && !path.includes('/recuperacao/')) {
    const id = parseInt(path.split('/')[2]);
    const alunoIndex = alunos.findIndex(a => a.id === id);

    if (alunoIndex === -1) return sendJSON(404, { erro: 'Aluno não encontrado' });

    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      try {
        const novosDados = JSON.parse(body);
        alunos[alunoIndex] = { ...alunos[alunoIndex], ...novosDados };
        sendJSON(200, { mensagem: 'Aluno atualizado com sucesso!', aluno: alunos[alunoIndex] });
      } catch (error) {
        sendJSON(400, { erro: 'Corpo da requisição inválido' });
      }
    });
    return;
  }

 // Versão 2.0 - Novas funcionalidades

  // GET /alunos/ordenados → ordenar pela maior média
  if (method === 'GET' && path === '/alunos/ordenados') {
    const ordenados = [...alunos].sort((a, b) => {
      const ma = (a.nota1 + a.nota2 + a.nota3) / 3;
      const mb = (b.nota1 + b.nota2 + b.nota3) / 3;
      return mb - ma;
    });
    return sendJSON(200, ordenados);
  }

  // GET /alunos?nome=Maria → busca por nome (query param)
  if (method === 'GET' && path === '/alunos' && parsedUrl.searchParams.get("nome")) {
    const filtro = parsedUrl.searchParams.get("nome").toLowerCase();
    const resultado = alunos.filter(a => a.nome.toLowerCase().includes(filtro));
    return sendJSON(200, resultado);
  }

  // GET /alunos/ranking → retorna top 3 alunos
  if (method === 'GET' && path === '/alunos/ranking') {
    const ranking = [...alunos]
      .map(a => ({ ...a, ...calcularMedia(a) }))
      .sort((a, b) => b.media - a.media)
      .slice(0, 3);
    return sendJSON(200, ranking);
  }

  // GET /alunos/aprovados
  if (method === 'GET' && path === '/alunos/aprovados') {
    const aprovados = alunos.filter(a => calcularMedia(a).situacao === "Aprovado");
    return sendJSON(200, aprovados);
  }

  // GET /alunos/reprovados
  if (method === 'GET' && path === '/alunos/reprovados') {
    const reprovados = alunos.filter(a => calcularMedia(a).situacao === "Reprovado");
    return sendJSON(200, reprovados);
  }

  // PUT /alunos/recuperacao/:id → recalcula média e situação
  if (method === 'PUT' && path.startsWith('/alunos/recuperacao/')) {
    const id = parseInt(path.split('/')[3]);
    const aluno = alunos.find(a => a.id === id);

    if (!aluno) return sendJSON(404, { erro: 'Aluno não encontrado' });

    const { media, situacao } = calcularMedia(aluno);
    return sendJSON(200, { mensagem: "Média atualizada!", media, situacao });
  }

  // Default → rota não existe
  sendJSON(404, { erro: 'Rota não encontrada' });
});

server.listen(3000, () => {
  console.log('Servidor rodando em http://localhost:3000');
});
