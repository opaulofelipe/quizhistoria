'use strict';

const niveis = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };
const porNivel = 5;
const limiteAjudas = 3;
const id = nome => document.getElementById(nome);
const opcoes = id('opcoes');
const ajuda = id('ajuda');
const avancar = id('avancar');

let banco;
let partida;
let indice;
let respostas;
let saldo;
let usouAjuda;

async function carregarBanco() {
  // Acesso por arquivo local não permite fetch em vários navegadores.
  if (location.protocol === 'file:') {
    return new Promise((resolve, reject) => {
      const copia = document.createElement('script');
      copia.src = 'assets/offline.js';
      copia.onload = () => resolve(window.perguntasLocais);
      copia.onerror = reject;
      document.head.append(copia);
    });
  }
  const resposta = await fetch('perguntas.json');
  if (!resposta.ok) throw new Error('Falha ao abrir perguntas.json');
  return resposta.json();
}

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function sortearPartida() {
  return Object.keys(niveis).flatMap(nivel =>
    embaralhar(banco[nivel]).slice(0, porNivel).map(item => ({
      nivel,
      pergunta: item.pergunta,
      explicacao: item.explicacao,
      alternativas: embaralhar(item.opcoes.map((texto, i) => ({
        texto, correta: i === item.correta
      })))
    }))
  );
}

function iniciar() {
  partida = sortearPartida();
  indice = 0;
  respostas = [];
  saldo = limiteAjudas;
  id('resultado').hidden = true;
  id('jogo').hidden = false;
  id('progresso').replaceChildren(...partida.map(() => document.createElement('span')));
  exibirPergunta();
}

function atualizarPlacar() {
  const pontos = respostas.filter(Boolean).length;
  id('acertos').textContent = pontos + (pontos === 1 ? ' acerto' : ' acertos');
  const segmento = id('progresso').children[indice];
  segmento.className = respostas[indice] === undefined ? 'atual' :
    respostas[indice] ? 'acerto' : 'erro';
}

function atualizarAjuda() {
  ajuda.disabled = usouAjuda || saldo === 0;
  id('saldo').textContent = saldo;
  id('rotulo-ajuda').textContent = usouAjuda ? 'Ajuda usada' : 'Ajuda 50/50';
  const descricao = saldo === 1 ? '1 ajuda restante' : saldo + ' ajudas restantes';
  ajuda.setAttribute('aria-label', id('rotulo-ajuda').textContent + '. ' + descricao);
}

function exibirPergunta() {
  const atual = partida[indice];
  usouAjuda = false;
  id('anuncio').textContent = '';
  id('contador').textContent = 'Pergunta ' + (indice + 1) + ' de ' + partida.length;
  id('nivel').textContent = niveis[atual.nivel];
  id('nivel').className = atual.nivel;
  id('pergunta').textContent = atual.pergunta;
  id('retorno').hidden = true;
  id('controles').hidden = false;
  atualizarPlacar();
  atualizarAjuda();

  opcoes.replaceChildren(...atual.alternativas.map(({ texto }, i) => {
    const botao = document.createElement('button');
    const letra = document.createElement('span');
    const resposta = document.createElement('span');
    botao.className = 'opcao';
    letra.className = 'letra';
    letra.textContent = 'ABCD'[i];
    resposta.textContent = texto;
    botao.append(letra, resposta);
    botao.addEventListener('click', () => responder(i));
    return botao;
  }));
  id('pergunta').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function usarAjuda() {
  if (usouAjuda || saldo === 0 || respostas.length !== indice) return;
  const erradas = [...opcoes.children].filter((_, i) => !partida[indice].alternativas[i].correta);
  for (const botao of embaralhar(erradas).slice(0, 2)) {
    botao.disabled = true;
    botao.hidden = true;
  }
  usouAjuda = true;
  saldo--;
  atualizarAjuda();
  id('anuncio').textContent = 'Duas opções eliminadas. ' + (saldo === 1 ? 'Resta uma ajuda.' : 'Restam ' + saldo + ' ajudas.');
  opcoes.querySelector('button:enabled').focus({ preventScroll: true });
}

function responder(escolha) {
  if (respostas.length !== indice || opcoes.children[escolha].disabled) return;
  const atual = partida[indice];
  const acertou = atual.alternativas[escolha].correta;
  respostas.push(acertou);
  atualizarPlacar();

  [...opcoes.children].forEach((botao, i) => {
    botao.disabled = true;
    if (atual.alternativas[i].correta) {
      botao.classList.add('acerto');
      botao.setAttribute('aria-label', botao.lastChild.textContent + ', resposta correta');
    } else if (i === escolha) {
      botao.classList.add('erro');
      botao.setAttribute('aria-label', botao.lastChild.textContent + ', sua resposta, incorreta');
    }
  });

  const mensagem = document.createElement('strong');
  mensagem.className = acertou ? 'positivo' : 'negativo';
  mensagem.textContent = acertou ? 'Acertou! ' : 'Resposta incorreta. ';
  id('explicacao').replaceChildren(mensagem, atual.explicacao);
  id('rotulo-avancar').textContent = indice === partida.length - 1 ? 'Ver resultado' : 'Próxima';
  id('controles').hidden = true;
  id('retorno').hidden = false;
  const correta = atual.alternativas.find(item => item.correta).texto;
  id('anuncio').textContent = mensagem.textContent + correta + '. ' + atual.explicacao;
  avancar.focus({ preventScroll: true });
  if (avancar.getBoundingClientRect().bottom > window.innerHeight - 12) {
    avancar.scrollIntoView({ block: 'end' });
  }
}

function finalizar() {
  id('jogo').hidden = true;
  id('resultado').hidden = false;
  const pontos = respostas.filter(Boolean).length;
  id('titulo-final').textContent = pontos === partida.length ? 'Você acertou todas!' : 'Fim de partida';
  id('total').textContent = 'Você acertou ' + pontos + ' de ' + partida.length + ' perguntas.';
  id('desempenho').replaceChildren(...Object.entries(niveis).map(([nivel, nome]) => {
    const linha = document.createElement('li');
    const pontosNivel = partida.filter((item, i) => item.nivel === nivel && respostas[i]).length;
    const contagem = document.createElement('strong');
    contagem.textContent = pontosNivel + ' / ' + porNivel;
    linha.append(nome, contagem);
    return linha;
  }));
  id('titulo-final').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

ajuda.addEventListener('click', usarAjuda);
avancar.addEventListener('click', () => {
  if (respostas.length !== indice + 1) return;
  if (++indice === partida.length) finalizar();
  else exibirPergunta();
});
id('repetir').addEventListener('click', iniciar);
id('regras').addEventListener('click', () => id('instrucoes').showModal());
id('reiniciar').addEventListener('click', () => {
  id('confirmacao').returnValue = '';
  id('confirmacao').showModal();
});
id('confirmacao').addEventListener('close', evento => {
  if (evento.target.returnValue === 'reiniciar') iniciar();
});

carregarBanco().then(dados => {
  banco = dados;
  iniciar();
  id('carregando').hidden = true;
}).catch(erro => {
  console.error(erro);
  id('carregando').textContent = 'Não foi possível carregar as perguntas. Confira os arquivos do jogo e recarregue a página.';
});
