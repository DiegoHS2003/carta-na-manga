import { buildCatalog, FORMATION_IDS, OFFER_SIZE, type FormationId, type Game } from '@cnm/engine';
import { useState } from 'react';
import { ClubShieldsArt } from '../components/ClubShields';
import { FormationPreview } from '../components/FormationPreview';
import { HeroCards } from '../components/HeroCards';
import { LogoMark } from '../components/Logo';
import { PICK_TIME } from '../lib/config';
import { useGame } from '../store/game';

const catalog = buildCatalog();

// os 20 clubes, em ordem alfabética
const SERIE_A = Object.keys(catalog.clubs)
  .filter((id) => catalog.current.some((p) => p.club === id))
  .sort((a, b) => catalog.clubs[a]!.name.localeCompare(catalog.clubs[b]!.name, 'pt-BR'));

const MODES = [
  { bots: 3, icon: '⚡', name: 'Rápido', desc: '3 bots · 1 grupo e final' },
  { bots: 5, icon: '⚽', name: 'Médio', desc: '5 bots · 2 grupos, semi e final' },
  { bots: 7, icon: '🏆', name: 'Completo', desc: '7 bots · 2 grupos, semi e final' },
] as const;

export function Home() {
  const newGame = useGame((s) => s.newGame);
  const [name, setName] = useState(() => localStorage.getItem('cnm:name') ?? '');
  const [formation, setFormation] = useState<FormationId>(() => (localStorage.getItem('cnm:formation') as FormationId) || '4-3-3');
  const [bots, setBots] = useState<3 | 5 | 7>(() => (Number(localStorage.getItem('cnm:bots')) as 3 | 5 | 7) || 7);
  const start = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('cnm:name', name);
    localStorage.setItem('cnm:formation', formation);
    localStorage.setItem('cnm:bots', String(bots));
    newGame(name, formation, bots);
  };
  return (
    <>
      <section className="hero">
        <form className="hero-text" onSubmit={start}>
          <LogoMark size={96} title="Carta na Manga" />
          <div className="kicker">⚽ Brasileirão · com a galera</div>
          <h1>CARTA NA <b>MANGA</b></h1>
          <p>
            Monte seu time com craques do Brasileirão, aposte numa <b>Lenda</b> e dispute o título contra os amigos.
          </p>
          <label className="field">
            <span>Nome do seu time</span>
            <input className="name" maxLength={22} placeholder="Digite o nome do seu time" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="field">
            <span>Formação</span>
            <div className="formation-pick">
              <div className="formation-chips" role="radiogroup" aria-label="Formação">
                {FORMATION_IDS.map((f) => (
                  <button key={f} type="button" role="radio" aria-checked={f === formation} className={`chip ${f === formation ? 'sel' : ''}`} onClick={() => setFormation(f)}>
                    {f}
                  </button>
                ))}
              </div>
              <FormationPreview formation={formation} />
            </div>
          </div>
          <div className="field">
            <span>Tamanho do campeonato</span>
            <div className="size-pick" role="radiogroup" aria-label="Tamanho do campeonato">
              {MODES.map((m) => (
                <button key={m.bots} type="button" role="radio" aria-checked={bots === m.bots} className={`size-opt ${bots === m.bots ? 'sel' : ''}`} onClick={() => setBots(m.bots)}>
                  <b>{m.icon} {m.name}</b>
                  <span>{m.desc}</span>
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="btn big btn-hero">Começar a montagem ▶</button>
        </form>
        <HeroCards />
      </section>
      <ClubShieldsArt clubs={SERIE_A.map((id) => catalog.clubs[id]!)} />
      <section className="steps">
        <div className="step"><b>1</b><i className="step-ic" aria-hidden="true">🃏</i><h3>Monte</h3><p>Um técnico por vez, em ordem de cobra. Na sua vez, abra o pacote, escolha 1 entre {OFFER_SIZE} cartas de posições sorteadas e decida em que vaga do campinho ele joga, em {PICK_TIME}s.</p></div>
        <div className="step"><b>2</b><i className="step-ic" aria-hidden="true">👑</i><h3>Aposte numa lenda</h3><p>Escolha uma posição e vêm 3 lendas do Brasileirão. Pode vir um <span className="t-lenda">Imperador</span>… ou um <span className="t-folc">folclórico</span>.</p></div>
        <div className="step"><b>3</b><i className="step-ic" aria-hidden="true">🏆</i><h3>Dispute</h3><p>Fase de grupos, semi e final contra os amigos. Ajuste a escalação antes de cada jogo, comemore cada gol com a carta de quem marcou e brigue pela artilharia. Empate no mata-mata vai pros pênaltis.</p></div>
      </section>
    </>
  );
}
export type { Game };
