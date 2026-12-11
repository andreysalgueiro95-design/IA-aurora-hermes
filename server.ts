import express from 'express';
import path from 'path';
import { exec } from 'child_process'; // Importa a função para executar comandos do sistema
import { HermesAgent } from './agent';

const app = express();
const port = 3000;
const agent = new HermesAgent();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Mensagem vazia' });
  }

  try {
    const response = await agent.ask(message);
    res.json({ response });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`🚀 Aurora Web App rodando em http://localhost:${port}`);
  
  // ⚡ COMANDO MÁGICO: Abre o navegador padrão direto no endereço do seu app
  exec(`start http://localhost:${port}`);
});