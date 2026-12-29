import { Link } from 'react-router-dom';
import SenseBotLogo from './SenseBotLogo';

export default function SiteHeader({ children }) {
  return (
    <header className="border-b border-zinc-800">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2">
        <Link to="/Dashboard" aria-label="Sense Bot, ir para a mesa">
          <SenseBotLogo className="h-14 w-14" />
        </Link>
        {children}
      </div>
    </header>
  );
}
