export type Tab = 'horizon' | 'list' | 'settings';

interface BottomNavProps {
  active: Tab;
  onNavigate: (tab: Tab) => void;
}

export function BottomNav({ active, onNavigate }: BottomNavProps) {
  return (
    <nav class="bottom-nav">
      <button
        class={`bottom-nav-item ${active === 'horizon' ? 'bottom-nav-item--active' : ''}`}
        onClick={() => onNavigate('horizon')}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <line x1="2" y1="13" x2="18" y2="13" />
          <line x1="4" y1="9" x2="16" y2="9" opacity="0.6" />
          <line x1="6" y1="5" x2="14" y2="5" opacity="0.3" />
        </svg>
        <span>Horizon</span>
      </button>
      <button
        class={`bottom-nav-item ${active === 'list' ? 'bottom-nav-item--active' : ''}`}
        onClick={() => onNavigate('list')}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <rect x="3" y="3" width="14" height="14" rx="2" />
          <line x1="3" y1="7.5" x2="17" y2="7.5" />
          <line x1="7" y1="3" x2="7" y2="7.5" />
        </svg>
        <span>Dates</span>
      </button>
      <button
        class={`bottom-nav-item ${active === 'settings' ? 'bottom-nav-item--active' : ''}`}
        onClick={() => onNavigate('settings')}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <circle cx="10" cy="10" r="3" />
          <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" />
        </svg>
        <span>Settings</span>
      </button>
    </nav>
  );
}
