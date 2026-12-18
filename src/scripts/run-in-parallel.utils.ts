const pkgColors = [ 'bgBlue', 'bgMagenta', 'bgGreen', 'bgCyan', 'bgRed', 'bgYellow' ] as const;
const cmdColors = [ 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan' ] as const;
const pkgIndexes: string[] = [];
const cmdIndexes: string[] = [];
export const getPackageColor = (packageDirName: string) => {
    let index = pkgIndexes.indexOf(packageDirName);
    if (index < 0) { index = pkgIndexes.push(packageDirName) - 1; }
    return pkgColors[index % pkgColors.length];
};
export const getScriptColor = (packageDirName: string, scriptName: string) => {
    const key = scriptName // `${packageDirName}:${scriptName}`;
    let index = cmdIndexes.indexOf(key);
    if (index < 0) { index = cmdIndexes.push(key) - 1; }
    return cmdColors[index % cmdColors.length];
};

export function pipeOutput(stream: NodeJS.ReadableStream, output: NodeJS.WritableStream, prefix: string) {
    let buffer = '';
    
    stream.setEncoding('utf8');
    
    stream.on('data', chunk => {
        buffer += chunk;
        
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop()!;
        
        for (const line of lines) {
            output.write(`${prefix} ${line}\n`);
        }
    });
    
    stream.on('end', () => {
        if (buffer) {
            process.stdout.write(`${prefix} ${buffer}\n`);
        }
    });
}

export function padBothSides(string: string, maxLength: number) {
    const left = Math.floor((maxLength - string.length) / 2);
    
    return string.padEnd(maxLength - left).padStart(maxLength);
}
