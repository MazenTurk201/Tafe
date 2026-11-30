import { IconBell, IconChat, IconPlus, IconSearch } from './icons';

interface Props {
  query: string;
  onQuery: (v: string) => void;
  onNew: () => void;
  unreadMessages?: boolean;
  unreadAlerts?: boolean;
}

export function Header({ query, onQuery, onNew, unreadMessages = true, unreadAlerts = true }: Props) {
  return (
    <header className="header">
      <div className="logo" aria-label="Onda">
        <span className="logo-o" />
        nda
      </div>

      <label className="search">
        <IconSearch />
        <input
          type="search"
          placeholder="Search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          aria-label="Search reservations by name or phone"
        />
      </label>

      <div className="header-actions">
        <button className="icon-btn" aria-label="Messages" type="button">
          <IconChat />
          {unreadMessages && <span className="dot" />}
        </button>
        <button className="icon-btn" aria-label="Notifications" type="button">
          <IconBell />
          {unreadAlerts && <span className="dot" />}
        </button>
        <button className="btn-primary" type="button" onClick={onNew}>
          <IconPlus width={16} height={16} /> New Reservation
        </button>
      </div>
    </header>
  );
}
