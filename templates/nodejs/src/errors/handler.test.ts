import { AppError, ErrorType } from '.';
import { errorHandler } from './handler';


describe('errors', () => {
    describe('errorHandler', () => {
        /* eslint-disable jest/prefer-mock-return-shorthand */
        const reply = {
            code: vitest.fn().mockImplementation(() => reply),
            send: vitest.fn().mockImplementation(() => reply)
        };
            /* eslint-enable jest/prefer-mock-return-shorthand */

        beforeEach(() => {
            vitest.clearAllMocks();
        });

        it('should handle Error', () => {
            const error = new Error('some error');
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            errorHandler(error, undefined as any, reply as any);

            expect(reply.code).not.toHaveBeenCalled();
            expect(reply.send).toHaveBeenCalledWith(error);
        });

        it('should handle AppError', () => {
            const error = new AppError(ErrorType.BAD_REQUEST, 'some msg');
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            errorHandler(error, undefined as any, reply as any);

            expect(reply.code).toHaveBeenCalledWith(error.type);
            expect(reply.send).toHaveBeenCalledWith({ success: false, error: error.message });
        });
    });
});
