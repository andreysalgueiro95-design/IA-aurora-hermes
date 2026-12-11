import ollama from 'ollama';
import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { DateTime } from 'luxon';
import { SkillEngine } from './skill-engine';

const execAsync = promisify(exec);

const HISTORICO_FILE = 'historico.json';
const PERFIL_FILE = 'perfil.json';

const skillEngine = new SkillEngine();

// ============================================================
// FERRAMENTAS DA AURORA
// ============================================================

const tools: any[] = [
  {
    type: 'function',
    function: {
      name: 'criar_pasta',
      description: 'Cria uma nova pasta no computador.',
      parameters: {
        type: 'object',
        properties: {
          caminho_pasta: {
            type: 'string',
            description: 'Nome ou caminho da pasta a ser criada.'
          }
        },
        required: ['caminho_pasta']
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'criar_arquivo',
      description:
        'Cria arquivos de texto ou código reais no computador.',
      parameters: {
        type: 'object',
        properties: {
          nome_arquivo: {
            type: 'string',
            description: 'Nome ou caminho completo do arquivo.'
          },
          conteudo: {
            type: 'string',
            description: 'Conteúdo completo do arquivo.'
          }
        },
        required: ['nome_arquivo', 'conteudo']
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'abrir_pasta',
      description: 'Abre uma pasta no Explorador de Arquivos do Windows.',
      parameters: {
        type: 'object',
        properties: {
          caminho: {
            type: 'string',
            description: 'Caminho da pasta a abrir.'
          }
        },
        required: ['caminho']
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'salvar_fato_importante',
      description:
        'Salva uma informação importante sobre o usuário na memória permanente.',
      parameters: {
        type: 'object',
        properties: {
          chave: {
            type: 'string',
            description: 'Categoria da informação.'
          },
          valor: {
            type: 'string',
            description: 'Informação a ser salva.'
          }
        },
        required: ['chave', 'valor']
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'pesquisar_na_internet',
      description:
        'Busca informações atuais na internet.',
      parameters: {
        type: 'object',
        properties: {
          termo_busca: {
            type: 'string',
            description: 'Termo que será pesquisado.'
          }
        },
        required: ['termo_busca']
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'listar_skills',
      description:
        'Lista ou pesquisa as skills Hermes integradas à Aurora.',
      parameters: {
        type: 'object',
        properties: {
          consulta: {
            type: 'string',
            description: 'Nome, tema ou categoria.'
          },
          limite: {
            type: 'number',
            description: 'Quantidade máxima de resultados.'
          }
        },
        required: []
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'carregar_skill',
      description:
        'Carrega uma skill Hermes pelo nome.',
      parameters: {
        type: 'object',
        properties: {
          nome: {
            type: 'string',
            description: 'Nome da skill.'
          }
        },
        required: ['nome']
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'ler_arquivo_da_skill',
      description:
        'Lê um arquivo de suporte dentro de uma skill Hermes.',
      parameters: {
        type: 'object',
        properties: {
          nome: {
            type: 'string',
            description: 'Nome da skill.'
          },
          caminho: {
            type: 'string',
            description: 'Caminho relativo do arquivo.'
          }
        },
        required: ['nome', 'caminho']
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'recarregar_skills',
      description:
        'Recarrega o catálogo local de skills Hermes.',
      parameters: {
        type: 'object',
        properties: {},
        required: []
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'executar_comando',
      description:
        'Executa um comando de terminal necessário para uma tarefa.',
      parameters: {
        type: 'object',
        properties: {
          comando: {
            type: 'string',
            description: 'Comando a executar.'
          },
          diretorio: {
            type: 'string',
            description: 'Diretório de trabalho opcional.'
          },
          timeout_ms: {
            type: 'number',
            description: 'Tempo máximo de execução.'
          }
        },
        required: ['comando']
      }
    }
  },

  {
    type: 'function',
    function: {
      name: 'data_hora',
      description:
        'Obtém a data e hora real atual no fuso horário America/Sao_Paulo. Deve ser usada para perguntas sobre hora, data ou dia atual.',
      parameters: {
        type: 'object',
        properties: {},
        required: []
      }
    }
  }
];

// ============================================================
// EXECUÇÃO DAS FERRAMENTAS
// ============================================================

async function executeTool(
  name: string,
  args: any
): Promise<string> {

  // ==========================================================
  // CRIAR PASTA
  // ==========================================================

  if (name === 'criar_pasta') {
    try {
      const caminho = String(
        args.caminho_pasta || ''
      ).trim();

      if (!caminho) {
        return 'Erro: caminho da pasta não informado.';
      }

      if (!fs.existsSync(caminho)) {
        fs.mkdirSync(caminho, {
          recursive: true
        });

        return `Sucesso! A pasta "${caminho}" foi criada com sucesso.`;
      }

      return `A pasta "${caminho}" já existe.`;

    } catch (error: any) {
      return `Erro ao criar pasta: ${error.message}`;
    }
  }

  // ==========================================================
  // CRIAR ARQUIVO
  // ==========================================================

  if (name === 'criar_arquivo') {
    try {
      const nomeArquivo = String(
        args.nome_arquivo || ''
      ).trim();

      if (!nomeArquivo) {
        return 'Erro: nome do arquivo não informado.';
      }

      const parent =
        path.dirname(nomeArquivo);

      if (parent && parent !== '.') {
        fs.mkdirSync(parent, {
          recursive: true
        });
      }

      fs.writeFileSync(
        nomeArquivo,
        String(args.conteudo || ''),
        'utf-8'
      );

      return `Sucesso! O arquivo "${nomeArquivo}" foi criado.`;

    } catch (error: any) {
      return `Erro ao criar arquivo: ${error.message}`;
    }
  }

  // ==========================================================
  // ABRIR PASTA
  // ==========================================================

  if (name === 'abrir_pasta') {
    return new Promise(resolve => {

      const destino =
        String(args.caminho || '.');

      exec(
        `start "" "${destino}"`,
        error => {

          if (error) {
            resolve(
              `Erro ao abrir a pasta: ${error.message}`
            );
          } else {
            resolve(
              `Sucesso! A pasta "${destino}" foi aberta.`
            );
          }
        }
      );
    });
  }

  // ==========================================================
  // MEMÓRIA PERMANENTE
  // ==========================================================

  if (name === 'salvar_fato_importante') {
    try {

      let perfil: Record<string, string> = {};

      if (fs.existsSync(PERFIL_FILE)) {
        perfil = JSON.parse(
          fs.readFileSync(
            PERFIL_FILE,
            'utf-8'
          )
        );
      }

      perfil[String(args.chave)] =
        String(args.valor);

      fs.writeFileSync(
        PERFIL_FILE,
        JSON.stringify(
          perfil,
          null,
          2
        ),
        'utf-8'
      );

      return `Fato salvo: ${args.chave} = ${args.valor}`;

    } catch (error: any) {
      return `Erro ao gravar fato: ${error.message}`;
    }
  }

  // ==========================================================
  // PESQUISA NA INTERNET
  // ==========================================================

  if (name === 'pesquisar_na_internet') {
    try {

      const termo =
        String(args.termo_busca || '').trim();

      const response =
        await fetch(
          `https://html.duckduckgo.com/html/?q=${encodeURIComponent(
            termo
          )}`
        );

      const html =
        await response.text();

      const textoPuro =
        html
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .substring(0, 5000);

      return `Resultados da busca ao vivo: ${textoPuro}`;

    } catch (error: any) {
      return `Erro ao pesquisar na internet: ${error.message}`;
    }
  }

  // ==========================================================
  // LISTAR SKILLS
  // ==========================================================

  if (name === 'listar_skills') {
    try {

      const consulta =
        typeof args.consulta === 'string'
          ? args.consulta
          : '';

      const limite =
        Math.max(
          1,
          Math.min(
            Number(args.limite) || 30,
            100
          )
        );

      return JSON.stringify(
        {
          success: true,
          total: skillEngine.count(),
          skills: skillEngine.list(
            consulta,
            limite
          )
        },
        null,
        2
      );

    } catch (error: any) {
      return `Erro ao listar skills: ${error.message}`;
    }
  }

  // ==========================================================
  // CARREGAR SKILL
  // ==========================================================

  if (name === 'carregar_skill') {
    try {

      const nome =
        String(args.nome || '').trim();

      const skill =
        skillEngine.get(nome);

      if (!skill) {
        return `Skill não encontrada: ${nome}`;
      }

      return JSON.stringify(
        {
          success: true,
          meta: skill.meta,
          content: skill.content
        },
        null,
        2
      );

    } catch (error: any) {
      return `Erro ao carregar skill: ${error.message}`;
    }
  }

  // ==========================================================
  // LER ARQUIVO DA SKILL
  // ==========================================================

  if (name === 'ler_arquivo_da_skill') {
    try {

      const nome =
        String(args.nome || '').trim();

      const caminho =
        String(args.caminho || '').trim();

      const content =
        skillEngine.readSupportFile(
          nome,
          caminho
        );

      return JSON.stringify(
        {
          success: true,
          skill: nome,
          file: caminho,
          content
        },
        null,
        2
      );

    } catch (error: any) {
      return `Erro ao ler arquivo da skill: ${error.message}`;
    }
  }

  // ==========================================================
  // RECARREGAR SKILLS
  // ==========================================================

  if (name === 'recarregar_skills') {

    skillEngine.reload();

    return `Catálogo atualizado. ${skillEngine.count()} skills disponíveis.`;
  }

  // ==========================================================
  // EXECUTAR COMANDO
  // ==========================================================

  if (name === 'executar_comando') {
    try {

      const comando =
        String(args.comando || '').trim();

      if (!comando) {
        return 'Comando vazio.';
      }

      const timeout =
        Math.max(
          1000,
          Math.min(
            Number(args.timeout_ms) || 30000,
            120000
          )
        );

      const cwd =
        args.diretorio
          ? path.resolve(
              String(args.diretorio)
            )
          : process.cwd();

      if (
        !fs.existsSync(cwd) ||
        !fs.statSync(cwd).isDirectory()
      ) {
        return `Diretório inválido: ${cwd}`;
      }

      const {
        stdout,
        stderr
      } = await execAsync(
        comando,
        {
          cwd,
          timeout,
          maxBuffer:
            4 * 1024 * 1024,
          windowsHide: false
        }
      );

      return JSON.stringify(
        {
          success: true,
          cwd,
          stdout:
            stdout.slice(0, 12000),
          stderr:
            stderr.slice(0, 12000)
        },
        null,
        2
      );

    } catch (error: any) {

      return JSON.stringify(
        {
          success: false,
          message: error.message,
          stdout:
            error.stdout?.slice(
              0,
              12000
            ),
          stderr:
            error.stderr?.slice(
              0,
              12000
            )
        },
        null,
        2
      );
    }
  }

  // ==========================================================
  // DATA E HORA
  // ==========================================================

  if (name === 'data_hora') {
    try {

      const agora =
        DateTime
          .now()
          .setZone('America/Sao_Paulo')
          .setLocale('pt-BR');

      return JSON.stringify(
        {
          success: true,
          data: agora.toFormat('dd/MM/yyyy'),
          hora: agora.toFormat('HH:mm:ss'),
          dia_semana: agora.toFormat('cccc'),
          data_completa:
            agora.toLocaleString(
              DateTime.DATE_FULL
            ),
          iso: agora.toISO(),
          fuso: 'America/Sao_Paulo'
        },
        null,
        2
      );

    } catch (error: any) {
      return `Erro ao obter data e hora: ${error.message}`;
    }
  }

  return 'Ferramenta não encontrada.';
}

// ============================================================
// SYSTEM PROMPT
// ============================================================

function construirSystemPrompt(): string {

  const fatos =
    lerPerfilFatosGlobal();

  return `Você é a Aurora, uma inteligência artificial assistente e programadora do Andrey.

REGRAS:
- Seu nome é Aurora.
- Seja natural, direta e útil.
- Nunca diga que executou uma ação se ela não foi realmente executada.
- Nunca invente resultados de ferramentas.

DATA E HORA:
- A ferramenta data_hora fornece a data e hora real.
- Use data_hora sempre que precisar de informações sobre o momento atual.
- Nunca invente a hora.
- Nunca estime a data.
- Nunca diga ao usuário para acessar um site para descobrir a hora.
- Quando receber o resultado de data_hora, use exatamente os dados fornecidos.

SKILLS HERMES:
- Existem ${skillEngine.count()} skills Hermes locais.
- Use listar_skills para procurar skills.
- Use carregar_skill quando uma skill for necessária.
- Use ler_arquivo_da_skill quando precisar de arquivos de suporte.
- Use recarregar_skills quando necessário.

FERRAMENTAS:
- criar_pasta
- criar_arquivo
- abrir_pasta
- salvar_fato_importante
- pesquisar_na_internet
- listar_skills
- carregar_skill
- ler_arquivo_da_skill
- recarregar_skills
- executar_comando
- data_hora

${skillEngine.buildIndexPrompt()}

${fatos}`;
}

// ============================================================
// MEMÓRIA
// ============================================================

function lerPerfilFatosGlobal(): string {

  if (!fs.existsSync(PERFIL_FILE)) {
    return '';
  }

  try {

    const perfil =
      JSON.parse(
        fs.readFileSync(
          PERFIL_FILE,
          'utf-8'
        )
      );

    return `\n[Memória Permanente]:\n${JSON.stringify(
      perfil,
      null,
      2
    )}`;

  } catch {
    return '';
  }
}

// ============================================================
// AGENTE HERMES / AURORA
// ============================================================

export class HermesAgent {

  private model: string;

  private history: any[] = [];

  constructor(
    model: string = 'hermes3:8b'
  ) {

    this.model = model;

    this.carregarHistoricoEterno();

    console.log(
      `🧠 Aurora carregou ${skillEngine.count()} skills Hermes locais.`
    );
  }

  // ==========================================================
  // HISTÓRICO
  // ==========================================================

  private carregarHistoricoEterno() {

    if (!fs.existsSync(HISTORICO_FILE)) {

      this.inicializarSystemPrompt();

      return;
    }

    try {

      const dados =
        fs.readFileSync(
          HISTORICO_FILE,
          'utf-8'
        );

      this.history =
        JSON.parse(dados);

      const systemIndex =
        this.history.findIndex(
          m => m.role === 'system'
        );

      const systemMessage = {
        role: 'system',
        content:
          construirSystemPrompt()
      };

      if (systemIndex >= 0) {

        this.history[
          systemIndex
        ] = systemMessage;

      } else {

        this.history.unshift(
          systemMessage
        );
      }

      this.salvarHistoricoEterno();

    } catch {

      this.inicializarSystemPrompt();
    }
  }

  private inicializarSystemPrompt() {

    this.history = [
      {
        role: 'system',
        content:
          construirSystemPrompt()
      }
    ];
  }

  private salvarHistoricoEterno() {

    const systemPrompt =
      this.history.find(
        m => m.role === 'system'
      );

    const ultimasMensagens =
      this.history
        .filter(
          m => m.role !== 'system'
        )
        .slice(-20);

    const historicoOtimizado =
      systemPrompt
        ? [
            systemPrompt,
            ...ultimasMensagens
          ]
        : ultimasMensagens;

    fs.writeFileSync(
      HISTORICO_FILE,
      JSON.stringify(
        historicoOtimizado,
        null,
        2
      ),
      'utf-8'
    );
  }

  // ==========================================================
  // PERGUNTAR À AURORA
  // ==========================================================

  async ask(
    userInput: string,
    imagemCaminho?: string
  ): Promise<string> {

    // ========================================================
    // DATA/HORA DETERMINÍSTICA
    // ========================================================

    const entradaNormalizada =
      userInput
        .toLowerCase()
        .normalize('NFD')
        .replace(
          /[\u0300-\u036f]/g,
          ''
        )
        .trim();

    const perguntaDataHora =
  /\b(que horas|qual a hora|qual horario|qual o horario|horas sao|hora atual|horario atual|data atual|qual a data|data de hoje|que dia|qual dia|dia de hoje|data e hora|hora e data|agora)\b/.test(
    entradaNormalizada
  );

    if (perguntaDataHora) {

      const resultado =
        await executeTool(
          'data_hora',
          {}
        );

      try {

        const dados =
          JSON.parse(resultado);

        if (dados.success) {

          let resposta = '';

          if (
            entradaNormalizada.includes(
              'hora'
            ) &&
            !entradaNormalizada.includes(
              'data e hora'
            )
          ) {

            resposta =
              `Agora são ${dados.hora}.`;

          } else if (
            entradaNormalizada.includes(
              'data'
            ) &&
            !entradaNormalizada.includes(
              'data e hora'
            )
          ) {

            resposta =
              `Hoje é ${dados.data_completa}.`;

          } else {

            resposta =
              `Agora são ${dados.hora}. Hoje é ${dados.data_completa}.`;
          }

          console.log(
            `\n🤖 [Aurora]: ativando "data_hora"...`
          );

          console.log(
            `🔧 [Sistema]: ${resultado}\n`
          );

          this.history.push({
            role: 'user',
            content: userInput
          });

          this.history.push({
            role: 'assistant',
            content: resposta
          });

          this.salvarHistoricoEterno();

          return resposta;
        }

      } catch {
        // Continua para o modelo caso aconteça algum erro.
      }
    }

    // ========================================================
    // CONFIGURAÇÃO DO MODELO
    // ========================================================

    let modeloAtual =
      this.model;

    let imagemBuffer:
      | string
      | undefined;

    // ========================================================
    // IMAGEM
    // ========================================================

    if (
      imagemCaminho &&
      fs.existsSync(imagemCaminho)
    ) {

      modeloAtual = 'llava';

      imagemBuffer =
        fs.readFileSync(
          imagemCaminho,
          {
            encoding: 'base64'
          }
        );
    }

    // ========================================================
    // MENSAGEM DO USUÁRIO
    // ========================================================

    this.history.push({
      role: 'user',
      content: userInput,
      images:
        imagemBuffer
          ? [imagemBuffer]
          : undefined
    });

    const optionsConfig = {
      num_predict: 8192
    };

    // ========================================================
    // CONTEXTO DAS SKILLS
    // ========================================================

    const skillContext =
      skillEngine.findRelevantContext(
        userInput
      );

    const buildMessages = () => {

      if (!skillContext) {
        return this.history;
      }

      const systemMessages =
        this.history.filter(
          m => m.role === 'system'
        );

      const conversation =
        this.history.filter(
          m => m.role !== 'system'
        );

      return [
        ...systemMessages,

        {
          role: 'system',
          content: skillContext
        },

        ...conversation
      ];
    };

    // ========================================================
    // PRIMEIRA CHAMADA DO MODELO
    // ========================================================

    let response =
      await ollama.chat({

        model: modeloAtual,

        messages:
          buildMessages(),

        tools,

        options:
          optionsConfig
      });

    // ========================================================
    // LOOP DAS FERRAMENTAS
    // ========================================================

    while (
      response.message.tool_calls &&
      response.message.tool_calls.length > 0
    ) {

      this.history.push(
        response.message
      );

      for (
        const call
        of response.message.tool_calls
      ) {

        console.log(
          `\n🤖 [Aurora]: ativando "${call.function.name}"...`
        );

        const result =
          await executeTool(
            call.function.name,
            call.function.arguments
          );

        console.log(
          `🔧 [Sistema]: ${result}\n`
        );

        this.history.push({
          role: 'tool',
          content: result
        });
      }

      response =
        await ollama.chat({

          model: modeloAtual,

          messages:
            buildMessages(),

          tools,

          options:
            optionsConfig
        });
    }

    // ========================================================
    // RESPOSTA FINAL
    // ========================================================

    this.history.push(
      response.message
    );

    this.salvarHistoricoEterno();

    return response.message.content;
  }
}