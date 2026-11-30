import type { ComponentType, SVGProps } from 'react';
import type { Floor, FloorIcon } from '@/types';
import { IconBuilding, IconHome, IconLeaf, IconSliders, IconStar } from './icons';

const ICONS: Record<FloorIcon, ComponentType<SVGProps<SVGSVGElement>>> = {
  home: IconHome,
  building: IconBuilding,
  vip: IconStar,
  garden: IconLeaf,
};

interface Props {
  floors: Floor[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onSettings?: () => void;
}

export function FloorTabs({ floors, activeId, onSelect, onSettings }: Props) {
  return (
    <div className="floor-tabs" role="tablist">
      {floors.map((f) => {
        const Icon = ICONS[f.icon];
        return (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={f.id === activeId}
            className={`tab${f.id === activeId ? ' active' : ''}`}
            onClick={() => onSelect(f.id)}
          >
            <Icon width={16} height={16} className={`tab-icon tab-icon-${f.icon}`} />
            {f.name}
          </button>
        );
      })}
      <button type="button" className="tab tab-square" aria-label="Floor settings" onClick={onSettings}>
        <IconSliders width={16} height={16} />
      </button>
    </div>
  );
}
