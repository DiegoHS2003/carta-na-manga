import type { Manager } from '@cnm/engine';
import { ManagerAvatar } from './ManagerAvatar';

export function OrderStrip({ order, index, managers }: { order: number[]; index: number; managers: Manager[] }) {
  return (
    <ol className="ostrip" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
      {order.map((id, k) => {
        const m = managers[id] as Manager;
        const st = k < index ? 'done' : k === index ? 'now' : '';
        return (
          <li key={id} className={`ochip ${st} ${m.human ? 'me' : ''}`} aria-current={k === index ? 'true' : undefined}>
            <ManagerAvatar id={m.id} name={m.name} size={20} />
            <em>{m.human ? 'Você' : m.name}</em>
            {k < index && <span aria-hidden="true">✓</span>}
          </li>
        );
      })}
    </ol>
  );
}
