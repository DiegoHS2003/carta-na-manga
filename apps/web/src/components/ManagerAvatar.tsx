import { initials, managerColor } from '../lib/managers';

export function ManagerAvatar({ id, name, size = 22 }: { id: number; name: string; size?: number }) {
  return (
    <span className="mgr-av" aria-hidden="true" style={{ '--mc': managerColor(id), width: size, height: size, fontSize: size * 0.42 } as React.CSSProperties}>
      {initials(name)}
    </span>
  );
}
