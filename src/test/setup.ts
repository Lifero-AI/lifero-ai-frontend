import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom n'implémente pas le défilement : le fil de discussion l'utilise pour suivre les nouveaux messages.
Element.prototype.scrollIntoView = vi.fn();

afterEach(() => cleanup());
