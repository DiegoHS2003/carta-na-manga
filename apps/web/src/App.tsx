import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { Backdrop } from './components/Backdrop';
import { MobileTeamBar } from './components/MobileTeamBar';
import { Toasts } from './components/Toasts';
import { YourTurn } from './components/YourTurn';
import { TopBar } from './components/TopBar';
import { Champion } from './screens/Champion';
import { Draft } from './screens/Draft';
import { Credits } from './screens/Credits';
import { Gallery } from './screens/Gallery';
import { PhotoList } from './screens/PhotoList';
import { Home } from './screens/Home';
import { Hub } from './screens/Hub';
import { Legends } from './screens/Legends';
import { Live } from './screens/Live';
import { useGame, useGameData } from './store/game';

const PARAMS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const GALLERY = PARAMS.has('galeria');
const CREDITS = PARAMS.has('creditos');
const CARDS = PARAMS.has('cartas');

export function App() {
  const screen = useGame((s) => s.screen);
  const reset = useGame((s) => s.reset);
  const game = useGameData();
  // cada tela nova começa do topo
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [screen]);
  const goHome = () => {
    if (!game || confirm('Sair da partida e voltar ao início?')) reset();
  };
  return (
    <div id="app">
      <Backdrop />
      <TopBar screen={screen} onHome={goHome} />
      <AnimatePresence mode="wait">
        <motion.div key={screen} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
          {screen === 'home' && (CARDS ? <PhotoList /> : CREDITS ? <Credits /> : GALLERY ? <Gallery /> : <Home />)}
          {game && screen === 'draft' && <Draft game={game} />}
          {game && screen === 'legends' && <Legends game={game} />}
          {game && screen === 'hub' && <Hub game={game} />}
          {game && screen === 'live' && <Live game={game} />}
          {game && screen === 'champion' && <Champion game={game} />}
        </motion.div>
      </AnimatePresence>
      <footer className="footer">
        Elencos e overalls provisórios · Fotos: Wikimedia Commons, licenças livres — <a href="?creditos">créditos das fotos</a> · Lendas sem foto por direito de imagem · Escudos e nomes são marcas dos respectivos clubes · Projeto de fã, sem fins lucrativos e sem vínculo com clubes ou a CBF
        <div className="footer-credit">Desenvolvido por <b>Diego Henrique</b> e <b>Luiz Fernando</b></div>
      </footer>
      {game && (screen === 'draft' || screen === 'legends' || screen === 'hub') && <MobileTeamBar game={game} />}
      <YourTurn />
      <Toasts />
    </div>
  );
}
