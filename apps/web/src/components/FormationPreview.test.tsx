import { FORMATION_IDS, FORMATIONS } from '@cnm/engine';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FORMATION_INFO, FormationPreview } from './FormationPreview';

describe('<FormationPreview />', () => {
  it.each(FORMATION_IDS)('%s: 11 posições nas linhas certas, com explicação', (f) => {
    const { container } = render(<FormationPreview formation={f} />);
    expect(container.querySelectorAll('.fp-dot')).toHaveLength(11);
    const rows = [...container.querySelectorAll('.prow')].map((r) => [...r.querySelectorAll('.fp-dot')].map((d) => d.textContent));
    expect(rows).toEqual(FORMATIONS[f]);
    expect(container.querySelector('.fp-info')).toHaveTextContent(FORMATION_INFO[f]);
  });
});
