import { createRoot } from 'react-dom/client';


vitest.mock('./App.tsx', () => ({
    default: () => null
}));

vitest.mock('react-dom/client', () => ({
    createRoot: vitest.fn(() => ({
        render: vitest.fn()
    }))
}));

describe('main bootstrap', () => {
    beforeEach(() => {
        vitest.resetModules();
        vitest.clearAllMocks();
        document.body.innerHTML = '';
    });

    it('renders the app when #root exists', async () => {
        document.body.innerHTML = '<div id="root"></div>';

        await import('./main.tsx');

        expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'));
    });

    it('does not render when #root is missing', async () => {
        await import('./main.tsx');

        expect(createRoot).not.toHaveBeenCalled();
    });
});
