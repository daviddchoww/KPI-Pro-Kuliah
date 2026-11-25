import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// vitest dijalankan dengan globals: false, jadi auto-cleanup RTL tidak aktif.
afterEach(() => cleanup());
