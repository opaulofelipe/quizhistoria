// Após editar perguntas.json, execute "node scripts/atualizar-offline.mjs"
// para atualizar a versão que roda por duplo clique (file://).
// O índice de "correta" começa em 0 e termina em 3.
// O campo "tema" deve ser antiguidade, medieval, modernidade ou contemporaneidade,
// e cada tema precisa de pelo menos 5 questões em cada nível.
import { readFile, writeFile } from 'node:fs/promises';

const raiz = new URL('../', import.meta.url);
const banco = JSON.parse(await readFile(new URL('perguntas.json', raiz), 'utf8'));
const enunciados = new Set();
const preenchido = texto => typeof texto === 'string' && texto.trim().length > 0;
const temas = ['antiguidade', 'medieval', 'modernidade', 'contemporaneidade'];
const porNivel = 5;

for (const nivel of ['facil', 'medio', 'dificil']) {
  const grupo = banco[nivel];
  if (!Array.isArray(grupo) || grupo.length < porNivel) throw new Error('Faltam questões no nível ' + nivel);
  grupo.forEach(({ tema, pergunta, opcoes, correta, explicacao }, i) => {
    if (!temas.includes(tema) ||
        !preenchido(pergunta) || !preenchido(explicacao) || enunciados.has(pergunta.trim()) ||
        !Array.isArray(opcoes) || opcoes.length !== 4 || !opcoes.every(preenchido) ||
        new Set(opcoes.map(o => o.trim().toLowerCase())).size !== 4 || ![0, 1, 2, 3].includes(correta)) {
      throw new Error('Confira a questão ' + (i + 1) + ' do nível ' + nivel);
    }
    enunciados.add(pergunta.trim());
  });
  for (const tema of temas) {
    const total = grupo.filter(item => item.tema === tema).length;
    if (total < porNivel) throw new Error('Faltam questões de ' + tema + ' no nível ' + nivel);
  }
}

const aviso = '// Gerado de perguntas.json por scripts/atualizar-offline.mjs. Não edite esta cópia.\n';
await writeFile(new URL('assets/offline.js', raiz), aviso + 'window.perguntasLocais = ' + JSON.stringify(banco) + ';\n');
