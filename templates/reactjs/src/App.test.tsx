import { render, waitFor, screen } from '@testing-library/react';

import App from './App';


test('App renders', async () => {
    vitest.stubGlobal(
        'fetch',
        vitest.fn().mockResolvedValue({
            ok: true,
            text: () => Promise.resolve('Hello, world!')
        })
    );

    const { container } = render(<App />);

    expect(container).not.toBeEmptyDOMElement();

    expect(screen.getByText(/Loading/)).toBeInTheDocument();

    await waitFor(() => {
        expect(screen.getByText(/Hello, world!/)).toBeInTheDocument();
    });
});

test('App handles failed requests', async () => {
    // eslint-disable-next-line @stylistic/curly-newline
    const consoleErrorSpy = vitest.spyOn(console, 'error').mockImplementation(() => { /* empty */ });

    vitest.stubGlobal(
        'fetch',
        vitest.fn().mockResolvedValueOnce({
            ok: false,
            text: () => Promise.resolve('bad')
        })
    );

    render(<App />);

    await waitFor(() => {
        expect(screen.getByText(/Response: Error/)).toBeInTheDocument();
    });

    consoleErrorSpy.mockRestore();
});
