import type { Asset } from './index';
import { AssetError, getAssetBuffer, getAssetJSON, getAssetText } from './index';


vitest.mock('node:fs/promises', () => ({
    // eslint-disable-next-line @typescript-eslint/require-await
    async readFile(path: URL, options?: string) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const fileName = path.pathname.split('/').at(-1)!;
        const data = {
            'hello.json': '{ "some": "data" }',
            'hello.txt': 'some text\n'
        };
        if (fileName in data) {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            return options ? data[fileName as keyof typeof data] : Buffer.from(data[fileName as keyof typeof data]);
        }
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw { code: 'ENOENT', mocked: true, path, options };
    }
}));

const MockedAsset = {
    /* eslint-disable @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/naming-convention */
    MOCK_JSON: 'hello.json' as unknown as Asset,
    MOCK_TEXT: 'hello.txt' as unknown as Asset,
    MOCK_NO_FILE: 'nonexitent.file' as unknown as Asset
    /* eslint-enable @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/naming-convention */
};

describe('assets', () => {
    describe('getAssetText', () => {
        it('returns text', async () => {
            await expect(getAssetText(MockedAsset.MOCK_JSON))
                .resolves.toBe('{ "some": "data" }');
        });

        it('throws on error', async () => {
            await expect(getAssetText(MockedAsset.MOCK_NO_FILE))
                .rejects.toMatchObject({ code: 'ENOENT' });
        });
    });

    describe('getAssetBuffer', () => {
        it('returns buffer', async () => {
            const result = await getAssetBuffer(MockedAsset.MOCK_TEXT);

            expect(result).toBeInstanceOf(Buffer);
            expect(result).toStrictEqual(Buffer.from('some text\n'));
        });

        it('throws on error', async () => {
            await expect(getAssetBuffer(MockedAsset.MOCK_NO_FILE))
                .rejects.toMatchObject({ code: 'ENOENT' });
        });
    });

    describe('getAssetJSON', () => {
        it('returns json', async () => {
            await expect(getAssetJSON(MockedAsset.MOCK_JSON))
                .resolves.toStrictEqual({ some: 'data' });
        });

        it('returns validated json', async () => {
            await expect(
                getAssetJSON(
                    MockedAsset.MOCK_JSON,
                    (arg): arg is { some: string } =>
                        // eslint-disable-next-line jest/no-conditional-in-test
                        typeof arg === 'object' && !!arg && 'some' in arg && typeof arg.some === 'string'
                )
            ).resolves.toStrictEqual({ some: 'data' });
        });

        it('returns asserted json', async () => {
            await expect(
                getAssetJSON(
                    MockedAsset.MOCK_JSON,
                    (arg): asserts arg is { some: string } => {
                        // eslint-disable-next-line jest/no-conditional-in-test
                        if (typeof arg !== 'object' || !arg || !('some' in arg) || typeof arg.some !== 'string') {
                            throw new Error('not some string');
                        }
                    }
                )
            ).resolves.toStrictEqual({ some: 'data' });
        });

        it('throw on non-json data', async () => {
            try {
                await getAssetJSON(MockedAsset.MOCK_TEXT);

                expect.fail();
            } catch (error) {
                // eslint-disable-next-line jest/no-conditional-expect
                expect.assert(error instanceof AssetError);
                // eslint-disable-next-line jest/no-conditional-expect
                expect(error.message).toBe('[AssetError::JsonParseError] JSON parse error');
            }
        });

        it('throws when validation fails', async () => {
            try {
                await getAssetJSON(
                    MockedAsset.MOCK_JSON,
                    (arg): arg is string => typeof arg === 'string'
                );

                expect.fail();
            } catch (error) {
                // eslint-disable-next-line jest/no-conditional-expect
                expect.assert(error instanceof AssetError);
                // eslint-disable-next-line jest/no-conditional-expect
                expect(error.message).toBe('[AssetError::JSONValidationError] JSON validation error');
            }
        });

        it('throws when assertion fails', async () => {
            const cause = new Error('not string');
            try {
                await getAssetJSON(
                    MockedAsset.MOCK_JSON,
                    (arg): asserts arg is string => {
                        // eslint-disable-next-line jest/no-conditional-in-test
                        if (typeof arg !== 'string') {
                            throw cause;
                        }
                    }
                );

                expect.fail();
            } catch (error) {
                // eslint-disable-next-line jest/no-conditional-expect
                expect.assert(error instanceof AssetError);
                // eslint-disable-next-line jest/no-conditional-expect
                expect(error.message).toBe('[AssetError::JSONValidationError] JSON validation error');
                // eslint-disable-next-line jest/no-conditional-expect
                expect(error.cause).toBe(cause);
            }
        });

        it('throws on error', async () => {
            await expect(getAssetJSON(MockedAsset.MOCK_NO_FILE))
                .rejects.toMatchObject({ code: 'ENOENT' });
        });
    });
});
