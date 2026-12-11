import * as readline from 'readline';
import { HermesAgent } from './agent';

const agent = new HermesAgent();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🤖 Agente Aurora Pronto! Digite sua mensagem (ou "sair" para encerrar):');
console.log('💡 Dica: Pressione Win + H para usar a voz se desejar ditar.');

function promptUser() {
  rl.question('\nVocê: ', async (input) => {
    if (input.toLowerCase() === 'sair') {
      rl.close();
      return;
    }

    try {
      const response = await agent.ask(input);
      console.log(`\nAurora: ${response}`);
    } catch (error: any) {
      console.error('\n❌ Erro ao processar:', error.message);
    }

    promptUser();
  });
}

promptUser();