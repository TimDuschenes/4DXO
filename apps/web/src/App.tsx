import { LocalGame } from './LocalGame';
import { OnlineGame } from './OnlineGame';
import { About, Home, NotFound } from './pages';
import { useRoute } from './router';

export function App() {
  const route = useRoute();
  switch (route.name) {
    case 'home': return <Home />;
    case 'local': return <LocalGame />;
    case 'about': return <About />;
    case 'game': return <OnlineGame key={route.code} code={route.code} />;
    default: return <NotFound />;
  }
}
