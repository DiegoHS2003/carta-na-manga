import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// desmonta o que cada teste renderizou (sem isso, componentes se acumulam entre testes)
afterEach(() => cleanup());
