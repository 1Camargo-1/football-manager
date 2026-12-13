import type { Match, Transfer, Club, Player } from '@/types/game'

// Rule-based/template news generator - no external API needed

const MATCH_WIN_TEMPLATES = [
  '{club} vence {opponent} por {score} em noite memorável',
  '{club} domina {opponent} e conquista três pontos importantes',
  'Vitória convincente: {club} despacha {opponent} com facilidade',
  '{club} mostra sua força e supera {opponent} no confronto direto',
  'Que atuação! {club} goleia {opponent} e sobe na tabela',
]

const MATCH_LOSS_TEMPLATES = [
  '{club} tropeça em casa diante de {opponent}',
  'Derrota amarga: {club} cede pontos para {opponent}',
  '{club} passa por noite difícil e perde para {opponent}',
  'Revés inesperado: {club} é superado por {opponent}',
  '{club} sofre derrota e vê suas pretensões abaladas',
]

const MATCH_DRAW_TEMPLATES = [
  '{club} e {opponent} ficam no empate em jogo movimentado',
  'Ponto conquistado: {club} arranca empate com {opponent}',
  'Duelo equilibrado termina sem vencedor entre {club} e {opponent}',
  '{club} e {opponent} dividem os pontos após jogo intenso',
]

const TRANSFER_IN_TEMPLATES = [
  '{club} anuncia a contratação de {player}',
  'Reforço confirmado: {player} chega ao {club}',
  '{player} é o novo reforço do {club}',
  'Done deal: {club} fecha a chegada de {player}',
  '{club} investe em {player} para reforçar o elenco',
]

const TRANSFER_OUT_TEMPLATES = [
  '{player} deixa o {club} e segue para novo destino',
  '{club} confirma saída de {player}',
  'Negócio fechado: {player} despede-se do {club}',
  '{player} encerra ciclo no {club}',
]

const INJURY_TEMPLATES = [
  '{player} se machuca e desfalca {club} por {days} dias',
  'Má notícia para o {club}: {player} lesionado',
  '{player} sai de campo com lesão no treino',
  'Desfalque confirmado: {player} ficará de fora por {days} dias',
]

const MANAGER_TEMPLATES = [
  'Técnico do {club} fala sobre o momento da equipe',
  'Treinador do {club} analisa a próxima rodada',
  'Coletiva de imprensa: treinador do {club} responde à imprensa',
  'Técnico do {club} defende estratégia utilizada na última partida',
]

const GENERAL_FOOTBALL_TEMPLATES = [
  'Rodada emocionante deixa a tabela ainda mais disputada',
  'Liga se consolida como uma das mais competitivas da temporada',
  'Resultados surpreendentes agitam a briga pelo título',
  'Clubes revelam mais sobre suas estratégias para o mercado',
  'Especialistas analisam os principais candidatos ao título',
]

const SPONSORSHIP_TEMPLATES = [
  '{club} anuncia novo patrocínio com {sponsor}',
  'Parceria confirmada: {club} fecha acordo com {sponsor}',
  '{sponsor} estampa a camisa do {club} a partir desta temporada',
]

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? k)
}

export function generateMatchNews(
  match: Match,
  homeClub: Club,
  awayClub: Club
): { headline: string; content: string } {
  const homeWon = match.home_score > match.away_score
  const awayWon = match.away_score > match.home_score
  const draw = match.home_score === match.away_score

  const score = `${match.home_score}-${match.away_score}`

  let headline: string
  let content: string

  if (draw) {
    headline = fill(pick(MATCH_DRAW_TEMPLATES), { club: homeClub.name, opponent: awayClub.name })
    content = generateMatchContent(match, homeClub, awayClub, 'draw')
  } else if (homeWon) {
    headline = fill(pick(MATCH_WIN_TEMPLATES), { club: homeClub.name, opponent: awayClub.name, score })
    content = generateMatchContent(match, homeClub, awayClub, 'home_win')
  } else {
    headline = fill(pick(MATCH_LOSS_TEMPLATES), { club: homeClub.name, opponent: awayClub.name })
    content = generateMatchContent(match, homeClub, awayClub, 'away_win')
  }

  return { headline, content }
}

function generateMatchContent(match: Match, homeClub: Club, awayClub: Club, type: string): string {
  const stats = match.match_data?.stats
  const score = `${match.home_score}-${match.away_score}`

  const homeGoalScorers = match.match_data?.events
    .filter(e => (e.type === 'goal' || e.type === 'penalty') && e.clubId === homeClub.id)
    .map(e => `${e.playerName} (${e.minute}')`)
    .join(', ') || '-'

  const awayGoalScorers = match.match_data?.events
    .filter(e => (e.type === 'goal' || e.type === 'penalty') && e.clubId === awayClub.id)
    .map(e => `${e.playerName} (${e.minute}')`)
    .join(', ') || '-'

  const possStr = stats ? `Posse de bola: ${stats.possession[0]}% x ${stats.possession[1]}%` : ''
  const shotsStr = stats ? `Chutes: ${stats.shots[0]} x ${stats.shots[1]}` : ''

  const introTexts = {
    home_win: [
      `Em noite de grande atuação, ${homeClub.name} superou ${awayClub.name} por ${score}.`,
      `${homeClub.name} mostrou seu melhor futebol e venceu ${awayClub.name} pelo placar de ${score}.`,
    ],
    away_win: [
      `${awayClub.name} surpreendeu o ${homeClub.name} e venceu por ${score} fora de casa.`,
      `Visitante brilhante, ${awayClub.name} derrotou ${homeClub.name} por ${score}.`,
    ],
    draw: [
      `Num duelo equilibrado, ${homeClub.name} e ${awayClub.name} empataram por ${score}.`,
      `Nenhum time conseguiu superar o adversário e o placar final foi ${score}.`,
    ],
  }

  const intro = pick(introTexts[type as keyof typeof introTexts] ?? introTexts.draw)

  return `${intro}

Gols ${homeClub.short_name}: ${homeGoalScorers}
Gols ${awayClub.short_name}: ${awayGoalScorers}

${possStr}
${shotsStr}

A partida foi válida pela rodada do campeonato. Os dois times agora se preparam para seus próximos compromissos.`
}

export function generateTransferNews(
  transfer: Transfer,
  player: Player,
  fromClub: Club | null,
  toClub: Club
): { headline: string; content: string } {
  const isArriving = transfer.type !== 'free'

  const headline = isArriving
    ? fill(pick(TRANSFER_IN_TEMPLATES), { club: toClub.name, player: player.name })
    : fill(pick(TRANSFER_OUT_TEMPLATES), { club: fromClub?.name ?? 'antigo clube', player: player.name })

  const feeText = transfer.fee > 0
    ? `pela quantia de €${(transfer.fee / 1_000_000).toFixed(1)} milhões`
    : 'a custo zero'

  const content = `${toClub.name} confirmou nesta ${new Date().toLocaleDateString('pt-BR', { weekday: 'long' })} a chegada de ${player.name} ${feeText}. O ${player.position} de ${player.age} anos assinou contrato ${transfer.contract_years > 1 ? `por ${transfer.contract_years} anos` : 'por 1 ano'}.

O jogador chega para reforçar o setor de ${
    ['LW','RW','ST','CF'].includes(player.position) ? 'ataque' :
    ['CDM','CM','CAM','LM','RM'].includes(player.position) ? 'meio-campo' :
    player.position === 'GK' ? 'goleiro' : 'defesa'
  } do clube.

${player.name} veste a camisa de número ${player.jersey_number} no novo clube.`

  return { headline, content }
}

export function generateInjuryNews(player: Player, club: Club, days: number): { headline: string; content: string } {
  const headline = fill(pick(INJURY_TEMPLATES), { player: player.name, club: club.name, days: String(days) })

  const content = `${club.name} confirmou que ${player.name} se machucou durante os treinos e ficará afastado por aproximadamente ${days} dias. O ${player.position} passará por reavaliação médica antes de voltar aos gramados.`

  return { headline, content }
}

export function generateManagerNews(club: Club, situation: 'win' | 'loss' | 'draw' | 'general'): { headline: string; content: string } {
  const headline = fill(pick(MANAGER_TEMPLATES), { club: club.name })

  const contents: Record<string, string[]> = {
    win: [
      `O técnico do ${club.name} destacou a dedicação do grupo após a vitória: "Estou muito satisfeito com a performance do time. Trabalhamos duro durante a semana e os jogadores entregaram em campo."`,
      `Satisfeito com o resultado, o treinador do ${club.name} falou sobre o desempenho: "Foi uma partida completa. Os jogadores entenderam bem a tática e executaram com precisão."`,
    ],
    loss: [
      `Visivelmente abatido, o técnico do ${club.name} reconheceu as falhas: "Não jogamos bem hoje. Precisamos melhorar em vários aspectos. O grupo tem qualidade para superar este momento."`,
      `Após a derrota, o treinador do ${club.name} cobrou mais dos seus jogadores: "Resultado ruim, mas precisamos manter a cabeça erguida e focar no próximo jogo."`,
    ],
    draw: [
      `O treinador do ${club.name} avaliou o empate de forma equilibrada: "Poderíamos ter vencido, mas um ponto fora de casa tem seu valor. Continuamos no caminho certo."`,
    ],
    general: [
      `O técnico do ${club.name} falou sobre as perspectivas para a temporada: "Temos um grupo comprometido. A evolução é visível e acredito muito nas nossas possibilidades."`,
      `Em entrevista coletiva, o treinador do ${club.name} abordou a situação do clube: "Estamos trabalhando intensamente. Os resultados virão se continuarmos nesse ritmo."`,
    ],
  }

  const content = pick(contents[situation] ?? contents.general)
  return { headline, content }
}

export function generatePressConferenceResponses(
  question: string,
  clubName: string,
  recentResult: 'win' | 'loss' | 'draw' | 'upcoming',
  standing: number
): string {
  const q = question.toLowerCase()

  if (q.includes('lesão') || q.includes('lesionado') || q.includes('machucar')) {
    return `"Nossa equipe médica está trabalhando para recuperar os atletas o mais rápido possível. Preferimos não arriscar ninguém antes do tempo. É uma situação delicada, mas temos confiança no nosso elenco."`
  }

  if (q.includes('tática') || q.includes('formação') || q.includes('sistema')) {
    return `"Adaptamos nossa tática conforme o adversário. Não revelamos detalhes antes das partidas, mas posso dizer que estamos sempre buscando o equilíbrio entre ataque e defesa."`
  }

  if (q.includes('mercado') || q.includes('contratação') || q.includes('reforço') || q.includes('transfer')) {
    return `"Estamos sempre atentos ao mercado. Se aparecer a oportunidade certa, pelo preço certo, agiremos. Por ora, temos confiança em nosso elenco atual."`
  }

  if (q.includes('título') || q.includes('campeonato') || q.includes('liga')) {
    if (standing <= 3) {
      return `"Estamos bem posicionados, mas ainda é cedo para falar em título. Jogo a jogo é o nosso mantra. O campeonato é muito longo."`
    }
    return `"Precisamos ser realistas sobre nossa posição na tabela. Vamos trabalhar duro para subir e veremos onde chegamos no final."`
  }

  if (q.includes('arbitragem') || q.includes('árbitro') || q.includes('VAR')) {
    return `"Prefiro não falar sobre arbitragem. Tenho o maior respeito pelo trabalho dos árbitros. Precisamos focar no que podemos controlar."`
  }

  if (recentResult === 'win') {
    const responses = [
      `"Vitória merecida. O time trabalhou muito bem, seguiu o plano de jogo e foi recompensado. Estou muito satisfeito com a dedicação de todos."`,
      `"Três pontos importantes. Sabíamos que seria difícil, mas acreditamos em nosso trabalho. O grupo está de parabéns."`,
    ]
    return pick(responses)
  }

  if (recentResult === 'loss') {
    const responses = [
      `"Resultado que não esperávamos. Precisamos analisar friamente o que aconteceu e corrigir os erros para o próximo jogo."`,
      `"Derrota dolorosa. Mas faz parte do futebol. Vamos trabalhar, aprender com os erros e voltar mais fortes."`
    ]
    return pick(responses)
  }

  return `"Estamos trabalhando muito bem. O grupo está comprometido e confiante. Acreditamos que os resultados virão com o nosso trabalho diário."`
}

export function generateSponsorshipNews(club: Club, sponsorName: string, annualValue: number): { headline: string; content: string } {
  const headline = fill(pick(SPONSORSHIP_TEMPLATES), { club: club.name, sponsor: sponsorName })

  const content = `${club.name} anunciou nesta data uma parceria comercial com ${sponsorName}. O contrato, avaliado em €${(annualValue / 1_000_000).toFixed(1)} milhões anuais, entrará em vigor imediatamente.

A diretoria do clube expressou satisfação com o novo parceiro: "Esta parceria representa um importante passo para o clube. Estamos animados com as possibilidades que surgem com este acordo."

A ${sponsorName} também manifestou entusiasmo: "Apoiar o ${club.name} é um privilégio. Acreditamos nos valores do clube e estamos felizes em fazer parte desta família."`,

  return { headline, content }
}

export function generateWeeklyNewsletter(
  clubName: string,
  standing: number,
  recentResults: Array<{ opponent: string; scored: number; conceded: number }>,
  nextOpponent: string | null
): { headline: string; content: string } {
  const wins = recentResults.filter(r => r.scored > r.conceded).length
  const draws = recentResults.filter(r => r.scored === r.conceded).length
  const losses = recentResults.filter(r => r.scored < r.conceded).length

  const form = recentResults.map(r =>
    r.scored > r.conceded ? '🟢' : r.scored === r.conceded ? '🟡' : '🔴'
  ).join(' ')

  const headline = `${clubName}: Retrospecto semanal - ${wins}V ${draws}E ${losses}D`

  const content = `Balanço semanal do ${clubName}

📊 Posição na tabela: ${standing}º lugar
📈 Forma recente: ${form}

${recentResults.map(r => `• vs ${r.opponent}: ${r.scored}-${r.conceded}`).join('\n')}

${nextOpponent
  ? `🔜 Próximo jogo: ${clubName} x ${nextOpponent}`
  : '🔜 Sem jogos previstos na próxima semana'}`

  return { headline, content }
}
