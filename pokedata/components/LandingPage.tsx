'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  BookText,
  Swords,
  Map,
  Crown,
  BarChart2,
  Backpack,
  Gamepad2,
  Archive,
  Heart,
  ArrowRight,
  CheckCircle2,
  Globe,
  Lock,
  Unlock,
  Users,
  type LucideIcon,
} from 'lucide-react'

type Lang = 'pt' | 'en'

const CYAN = '#00E5FF'
const SPRITE = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`

type Feature = { icon: LucideIcon; color: string; title: string; description: string }

const CONTENT = {
  pt: {
    login: 'Entrar',
    ctaHeader: 'Explorar',
    badge: 'Sem conta para explorar',
    heroTitleStart: 'Todos os dados Pokémon em um só lugar. ',
    heroTitleAccent: 'Sem login.',
    heroSubtitle:
      'Pokédex completa, guias de playthrough, treinadores e relatórios abertos para todo mundo. Crie uma conta grátis só quando quiser montar times e organizar suas caixas.',
    heroPrimaryCta: 'Explorar a Pokédex',
    heroSecondaryCta: 'Criar conta grátis',
    previewLabel: 'Exemplo de time',
    previewTitle: 'Time Kanto',
    previewAvg: 'Média do time',
    previewStats: ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'],
    freeBadge: 'Livre para todos',
    freeTitle: 'Explore sem criar conta',
    freeSubtitle: 'Tudo isso está aberto agora. É só entrar e usar.',
    free: [
      { icon: BookText, color: '#EE1515', title: 'Pokédex completa', description: 'Busque qualquer espécie e veja formas, stats, golpes, evoluções e onde encontrar em cada jogo.' },
      { icon: Swords, color: '#00E5FF', title: 'Golpes, habilidades e itens', description: 'Consulta rápida de todos os golpes, habilidades e itens, sem sair da página.' },
      { icon: Map, color: '#C084FC', title: 'Guia de playthrough', description: 'Ginásios, equipes vilãs, Elite 4, rotas, itens e exclusivos de cada jogo.' },
      { icon: Users, color: '#FF8A00', title: 'Treinadores', description: 'Veja os times dos treinadores importantes para se preparar antes da batalha.' },
      { icon: Crown, color: '#FFCC00', title: 'Pokémon Champions', description: 'O elenco disponível no formato competitivo, sempre à mão.' },
      { icon: BarChart2, color: '#FF0055', title: 'Relatórios', description: 'Análise de tipagem e médias de status para entender o que cada grupo de Pokémon faz de melhor.' },
    ] as Feature[],
    accountBadge: 'Com conta grátis',
    accountTitle: 'Só precisa de conta para o que é seu',
    accountSubtitle: 'Times e caixas ficam salvos na sua conta, então aqui sim é preciso entrar.',
    account: [
      { icon: Gamepad2, color: '#00E5FF', title: 'Times personalizados', description: 'Monte seus times com golpes, itens e stats, receba análise de defesa, ataque e dicas, ou sorteie um time.' },
      { icon: Archive, color: '#34D399', title: 'Caixas organizadas', description: 'Organize pela Pokédex Nacional ou por jogo e marque o que você já capturou.' },
      { icon: Heart, color: '#F472B6', title: 'Seu Pokémon no header', description: 'Escolha seu favorito (até shiny). Ele vira seu avatar e o app inteiro usa a cor do tipo dele.' },
    ] as Feature[],
    finalTitle: 'Comece pela Pokédex',
    finalSubtitle: 'Entre agora sem cadastro. Quando quiser salvar times e caixas, a conta leva segundos.',
    perks: ['100% gratuito', 'Funciona no celular e PC', 'Dados de todas as gerações'],
    finalCta: 'Abrir o PokéData',
    finalSecondary: 'Já tenho conta',
    footerTagline: 'Feito por fãs, para treinadores.',
    disclaimer: 'Projeto de fã, não afiliado à Nintendo, Game Freak ou The Pokémon Company.',
  },
  en: {
    login: 'Log in',
    ctaHeader: 'Explore',
    badge: 'No account needed to explore',
    heroTitleStart: 'All the Pokémon data in one place. ',
    heroTitleAccent: 'No login.',
    heroSubtitle:
      'A full Pokédex, playthrough guides, trainers and reports open to everyone. Create a free account only when you want to build teams and organize your boxes.',
    heroPrimaryCta: 'Explore the Pokédex',
    heroSecondaryCta: 'Create free account',
    previewLabel: 'Team example',
    previewTitle: 'Kanto Team',
    previewAvg: 'Team average',
    previewStats: ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'],
    freeBadge: 'Open to everyone',
    freeTitle: 'Explore without an account',
    freeSubtitle: 'All of this is open right now. Just jump in.',
    free: [
      { icon: BookText, color: '#EE1515', title: 'Full Pokédex', description: 'Look up any species and see forms, stats, moves, evolutions and where to find it in each game.' },
      { icon: Swords, color: '#00E5FF', title: 'Moves, abilities & items', description: 'Quick lookup for every move, ability and item, without leaving the page.' },
      { icon: Map, color: '#C084FC', title: 'Playthrough guide', description: 'Gyms, villain teams, Elite Four, routes, items and exclusives for each game.' },
      { icon: Users, color: '#FF8A00', title: 'Trainers', description: 'See the teams of important trainers so you can prepare before the battle.' },
      { icon: Crown, color: '#FFCC00', title: 'Pokémon Champions', description: 'The roster available in the competitive format, always at hand.' },
      { icon: BarChart2, color: '#FF0055', title: 'Reports', description: 'Type analysis and stat averages to see what each group of Pokémon does best.' },
    ] as Feature[],
    accountBadge: 'With a free account',
    accountTitle: 'You only need an account for what’s yours',
    accountSubtitle: 'Teams and boxes are saved to your account, so these are the only places that ask you to sign in.',
    account: [
      { icon: Gamepad2, color: '#00E5FF', title: 'Custom teams', description: 'Build teams with moves, items and stats, get defense, offense and tips analysis, or roll a random team.' },
      { icon: Archive, color: '#34D399', title: 'Organized boxes', description: 'Organize by National Dex or by game and mark what you’ve already caught.' },
      { icon: Heart, color: '#F472B6', title: 'Your Pokémon in the header', description: 'Pick your favorite (even shiny). It becomes your avatar and the whole app takes on its type color.' },
    ] as Feature[],
    finalTitle: 'Start with the Pokédex',
    finalSubtitle: 'Jump in right now with no sign-up. When you want to save teams and boxes, an account takes seconds.',
    perks: ['100% free', 'Works on mobile & desktop', 'Data from every generation'],
    finalCta: 'Open PokéData',
    finalSecondary: 'I already have an account',
    footerTagline: 'Made by fans, for trainers.',
    disclaimer: 'Fan project, not affiliated with Nintendo, Game Freak or The Pokémon Company.',
  },
}

// Preview do time (valores ilustrativos)
const TYPE_COLORS: Record<string, string> = {
  Fire: '#F08030',
  Water: '#6890F0',
  Grass: '#78C850',
  Electric: '#F8D030',
  Ghost: '#705898',
  Poison: '#A040A0',
  Flying: '#A890F0',
  Dragon: '#7038F8',
}
const TEAM = [
  { id: 6, name: 'Charizard', types: ['Fire', 'Flying'] },
  { id: 9, name: 'Blastoise', types: ['Water'] },
  { id: 3, name: 'Venusaur', types: ['Grass', 'Poison'] },
  { id: 25, name: 'Pikachu', types: ['Electric'] },
  { id: 94, name: 'Gengar', types: ['Ghost', 'Poison'] },
  { id: 149, name: 'Dragonite', types: ['Dragon', 'Flying'] },
]
const AVG = [
  { value: 78, color: 'bg-emerald-500' },
  { value: 88, color: 'bg-red-500' },
  { value: 82, color: 'bg-orange-400' },
  { value: 92, color: 'bg-purple-400' },
  { value: 84, color: 'bg-blue-400' },
  { value: 90, color: 'bg-[#00E5FF]' },
]

function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-pixel uppercase ${className}`}>
      <span className="text-poke-red">Poké</span>
      <span className="text-white">Data</span>
    </span>
  )
}

function FeatureCard({ feat, locked }: { feat: Feature; locked?: boolean }) {
  const Icon = feat.icon
  return (
    <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-5 shadow-neo hover:-translate-y-1 transition-all relative">
      {locked && <Lock className="absolute top-4 right-4 w-4 h-4 text-gray-600" strokeWidth={3} />}
      <div className="w-11 h-11 rounded-xl bg-gray-950 flex items-center justify-center mb-4 shadow-inner">
        <Icon className="w-5 h-5" strokeWidth={2.5} style={{ color: feat.color }} />
      </div>
      <h3 className="font-black text-base uppercase tracking-wider text-white mb-1.5">{feat.title}</h3>
      <p className="text-sm text-gray-400 font-semibold leading-relaxed">{feat.description}</p>
    </div>
  )
}

export default function LandingPage() {
  const [lang, setLang] = useState<Lang>('pt')
  const t = CONTENT[lang]

  return (
    <div className="min-h-screen bg-pokemon-pattern text-white relative overflow-hidden selection:bg-[#00E5FF]/30">
      {/* Glow de fundo */}
      <div className="fixed top-[-15%] left-1/2 -translate-x-1/2 w-[700px] h-[360px] bg-[#00E5FF]/10 blur-[130px] rounded-full pointer-events-none z-0" />

      {/* Header — mesma construção do app: faixa colorida + borda grossa */}
      <header className="sticky top-0 z-50 bg-gray-900 border-b-4 border-gray-950">
        <div className="h-1.5 w-full bg-poke-red" />
        <div className="max-w-5xl mx-auto px-5 py-2 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img referrerPolicy="no-referrer"src="/brand/pokeball.png" alt="" className="w-9 h-9 group-hover:rotate-[20deg] transition-transform duration-300" />
            <Wordmark className="text-[11px] sm:text-sm" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setLang(lang === 'pt' ? 'en' : 'pt')}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-gray-800 border-2 border-gray-950 shadow-neo text-xs font-black text-gray-300 hover:text-white hover:border-[#00E5FF] active:translate-y-0.5 active:shadow-none transition-all"
              title={lang === 'pt' ? 'Switch to English' : 'Mudar para Português'}
            >
              <Globe className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span>{lang === 'pt' ? 'EN' : 'PT'}</span>
            </button>
            <Link
              href="/login"
              className="px-2 sm:px-3 py-2 whitespace-nowrap text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-colors"
            >
              {t.login}
            </Link>
            <Link
              href="/pokedata"
              className="hidden sm:inline-block px-3 sm:px-4 py-2 whitespace-nowrap bg-[#00E5FF] text-gray-950 border-2 border-gray-950 rounded-xl text-xs font-black uppercase tracking-widest shadow-neo hover:bg-cyan-400 active:translate-y-0.5 active:shadow-none transition-all"
            >
              {t.ctaHeader}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-5">
        {/* Hero */}
        <section className="pt-14 pb-14 sm:pt-20 sm:pb-20 text-center flex flex-col items-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.18em] bg-[#00E5FF]/10 text-[#00E5FF] border-2 border-[#00E5FF]/30 mb-6">
            <Unlock className="w-3.5 h-3.5" strokeWidth={3} /> {t.badge}
          </span>

          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-wide leading-[1.15] max-w-3xl">
            {t.heroTitleStart}
            <span className="text-poke-yellow">{t.heroTitleAccent}</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-gray-400 font-semibold max-w-2xl leading-relaxed">
            {t.heroSubtitle}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <Link
              href="/pokedata"
              className="w-full sm:w-auto px-8 py-4 bg-[#00E5FF] text-gray-950 border-4 border-gray-950 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 shadow-neo hover:bg-cyan-400 active:translate-y-1 active:shadow-none transition-all"
            >
              {t.heroPrimaryCta} <ArrowRight className="w-5 h-5" strokeWidth={3} />
            </Link>
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-4 bg-gray-800 text-white border-4 border-gray-950 rounded-2xl font-black uppercase tracking-widest text-sm shadow-neo hover:bg-gray-700 active:translate-y-1 active:shadow-none transition-all"
            >
              {t.heroSecondaryCta}
            </Link>
          </div>

          {/* Preview do Time */}
          <div className="mt-14 w-full max-w-md">
            <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-5 text-left shadow-neo relative overflow-hidden">
              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">{t.previewLabel}</p>
                    <h3 className="text-xl font-black uppercase tracking-widest text-white">{t.previewTitle}</h3>
                  </div>
                  <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-950 text-[9px] font-black uppercase tracking-widest text-gray-400">
                    <Lock className="w-3 h-3" strokeWidth={3} /> 6/6
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {TEAM.map((p) => (
                    <div key={p.id} className="bg-gray-950 border-2 border-gray-950 rounded-2xl p-2 flex flex-col items-center shadow-inner">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={SPRITE(p.id)}
                        alt={p.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-md"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <div className="mt-1 flex flex-wrap justify-center gap-1">
                        {p.types.map((ty) => (
                          <span
                            key={ty}
                            className="px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider text-white"
                            style={{ backgroundColor: TYPE_COLORS[ty] }}
                          >
                            {ty}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-gray-950 rounded-2xl p-3 shadow-inner">
                  <p className="text-[9px] font-black uppercase tracking-widest text-gray-500 mb-2">{t.previewAvg}</p>
                  <div className="grid grid-cols-6 gap-2 items-end">
                    {AVG.map((s, i) => (
                      <div key={i} className="flex flex-col items-center justify-end gap-1">
                        <div className={`w-full rounded-sm ${s.color}`} style={{ height: `${Math.round(s.value * 0.6)}px` }} />
                        <span className="text-[8px] font-black uppercase text-gray-500">{t.previewStats[i]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Livre para todos */}
        <section id="recursos" className="py-14 border-t-4 border-gray-950 scroll-mt-24">
          <div className="text-center mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.18em] bg-emerald-500/10 text-emerald-400 border-2 border-emerald-500/30 mb-4">
              <Unlock className="w-3.5 h-3.5" strokeWidth={3} /> {t.freeBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-widest">{t.freeTitle}</h2>
            <p className="text-sm sm:text-base text-gray-400 font-semibold mt-2">{t.freeSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.free.map((f) => (
              <FeatureCard key={f.title} feat={f} />
            ))}
          </div>
        </section>

        {/* Com conta */}
        <section className="py-14 border-t-4 border-gray-950">
          <div className="text-center mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.18em] bg-poke-yellow/10 text-poke-yellow border-2 border-poke-yellow/30 mb-4">
              <Lock className="w-3.5 h-3.5" strokeWidth={3} /> {t.accountBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-widest">{t.accountTitle}</h2>
            <p className="text-sm sm:text-base text-gray-400 font-semibold mt-2 max-w-xl mx-auto">{t.accountSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {t.account.map((f) => (
              <FeatureCard key={f.title} feat={f} locked />
            ))}
          </div>
        </section>

        {/* CTA Final */}
        <section className="py-14">
          <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl shadow-neo p-8 sm:p-12 text-center relative overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/pokeball.png"
              alt=""
              className="absolute -right-10 -bottom-10 w-48 h-48 opacity-10 rotate-12 pointer-events-none"
            />
            <div className="relative z-10">
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-widest mb-3">{t.finalTitle}</h2>
              <p className="text-sm sm:text-base text-gray-400 font-semibold max-w-md mx-auto mb-6">{t.finalSubtitle}</p>
              <div className="flex flex-wrap justify-center gap-4 text-xs font-black uppercase tracking-wider text-gray-400 mb-8">
                {t.perks.map((perk) => (
                  <span key={perk} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#00E5FF]" strokeWidth={3} /> {perk}
                  </span>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/pokedata"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 whitespace-nowrap bg-[#00E5FF] text-gray-950 border-4 border-gray-950 rounded-2xl font-black uppercase tracking-widest text-sm shadow-neo hover:bg-cyan-400 active:translate-y-1 active:shadow-none transition-all"
                >
                  {t.finalCta} <ArrowRight className="w-5 h-5" strokeWidth={3} />
                </Link>
                <Link
                  href="/login"
                  className="w-full sm:w-auto px-8 py-4 whitespace-nowrap bg-gray-900 text-white border-4 border-gray-950 rounded-2xl font-black uppercase tracking-widest text-sm shadow-neo hover:bg-gray-950 active:translate-y-1 active:shadow-none transition-all"
                >
                  {t.finalSecondary}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t-4 border-gray-950 bg-gray-900 py-8 pb-10">
        <div className="max-w-5xl mx-auto px-5 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img referrerPolicy="no-referrer"src="/brand/pokeball.png" alt="" className="w-5 h-5" />
            <Wordmark className="text-[9px]" />
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t.footerTagline}</p>
          <p className="text-[10px] font-bold text-gray-600">{t.disclaimer}</p>
        </div>
      </footer>
    </div>
  )
}
