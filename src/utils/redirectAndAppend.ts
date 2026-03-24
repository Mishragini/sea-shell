import fs from "fs"
import path from "path"

const getSlicingIndex = (args_length: number, output_index: number, error_index: number, append_index: number, append_error_index: number) => {
    return output_index !== -1 ? output_index
        : error_index !== -1 ? error_index
            : append_index !== -1 ? append_index
                : append_error_index !== -1 ? append_error_index
                    : args_length;
}

const filterRedirectionArg = (args: string[], output_index: number, error_index: number, append_index: number, append_error_index: number) => {
    const slicing_index = getSlicingIndex(args.length, output_index, error_index, append_index, append_error_index)
    return slicing_index !== args.length ? args.slice(0, slicing_index) : args;
}

const shouldAppendError = (args: string[]) => {
    return args.findIndex((arg) => arg === '2>>');
}

const shouldRedirectError = (args: string[]) => {
    return args.findIndex((arg) => arg === '2>');
}

const shouldAppendOutput = (args: string[]) => {
    return args.findIndex((arg) => arg === '>>' || arg === '1>>');
}

const shouldRedirectOutput = (args: string[]) => {
    return args.findIndex((arg) => arg === '>' || arg === '1>');
}

const redirectOutput = (file_name: string, contents: string) => {
    fs.mkdirSync(path.dirname(file_name), { recursive: true })
    if (contents && !contents.endsWith("\n")) {
        contents += "\n";
    }
    fs.writeFileSync(file_name, contents)
}

const appendOutput = (file_name: string, contents: string) => {
    fs.mkdirSync(path.dirname(file_name), { recursive: true })
    if (contents && !contents.endsWith("\n")) {
        contents += "\n";
    }
    fs.appendFileSync(file_name, contents)
}


// Returns the destination file name for any active redirection/append operator.

const getFileName = (
    args: string[],
    output_index: number,
    error_index: number,
    append_index: number,
    append_error_index: number
): string => {
    if (output_index !== -1) return args[output_index + 1] ?? "";
    if (error_index !== -1) return args[error_index + 1] ?? "";
    if (append_index !== -1) return args[append_index + 1] ?? "";
    if (append_error_index !== -1) return args[append_error_index + 1] ?? "";
    return "";
};


export {
    getSlicingIndex,
    getFileName,
    appendOutput,
    redirectOutput,
    shouldRedirectOutput,
    shouldAppendError,
    shouldAppendOutput,
    shouldRedirectError,
    filterRedirectionArg
}