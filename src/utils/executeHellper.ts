import os from "os"
import path from "path"
import fs from "fs"
import { appendOutput, filterRedirectionArg, getFileName, redirectOutput, shouldAppendError, shouldAppendOutput, shouldRedirectError, shouldRedirectOutput } from "./redirectAndAppend";
import { removeSpaceArgs } from "./argsHandler";
import { appendHistoryToFile, hist_file, history, populateHistory, writeHistoryToFile } from "./history";
import { built_in_commands } from "./common";
import { getFullPath } from "./file";
import { execFileSync } from "child_process";

interface ExecRes {
    stdout: string,
    stderr: string,
    exit?: boolean,
}

const printNotFound = (command: string) => {
    return `${command}: not found`;
}

export const executeInShell = (command: string, args: string[], stdinData?: string): ExecRes => {
    const args_without_spaces = removeSpaceArgs(args);

    if (history.length > 0) {
        const last_history_id = history[history.length - 1]?.id || 0;
        history.push({ id: last_history_id + 1, command: [command, ...args_without_spaces].join(" ") })
    } else {
        history.push({ id: 1, command: [command, ...args_without_spaces].join(" ") })
    }


    switch (command) {
        //exit command
        case "exit": {
            if (hist_file) {
                appendHistoryToFile()
            }
            return { stdout: "", stderr: "", exit: true };
        }

        //echo command
        case "echo": {
            const output_index = shouldRedirectOutput(args_without_spaces);
            const error_index = shouldRedirectError(args_without_spaces);
            const append_index = shouldAppendOutput(args_without_spaces);
            const append_error_index = shouldAppendError(args_without_spaces);
            let filtered_args = filterRedirectionArg(args, output_index, error_index, append_index, append_error_index);
            const out_text = filtered_args.join(" ") + "\n";
            try {
                const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                if (file_name) {
                    if (error_index !== -1) {
                        redirectOutput(file_name, "");
                        return { stdout: out_text, stderr: "" };
                    } else if (append_error_index !== -1) {
                        appendOutput(file_name, "");
                        return { stdout: out_text, stderr: "" };
                    } else if (append_index !== -1) {
                        appendOutput(file_name, filtered_args.join(""));
                        return { stdout: "", stderr: "" };
                    } else {
                        redirectOutput(file_name, filtered_args.join(" "));
                        return { stdout: "", stderr: "" };
                    }
                } else {
                    return { stdout: `${args.join("")}\n`, stderr: "" };
                }
            } catch (error) {
                if (error_index !== -1) {
                    const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                    if (file_name) {
                        redirectOutput(file_name, error instanceof Error ? error.message : "");
                    }
                    return { stdout: "", stderr: "" };
                }
            }
            break;
        }

        //type command
        case "type": {
            let type_of = args_without_spaces[0];
            let content = "";
            try {
                if (type_of) {
                    if (built_in_commands.map((cmd) => cmd.trim()).includes(type_of)) {
                        content = `${type_of} is a shell builtin`;
                    } else {
                        const full_path = getFullPath(type_of);
                        if (full_path) {
                            content = `${type_of} is ${full_path}`;
                        } else {
                            content = printNotFound(type_of);
                        }
                    }
                }

                const output_index = shouldRedirectOutput(args_without_spaces);
                const error_index = shouldRedirectError(args_without_spaces);
                const append_index = shouldAppendOutput(args_without_spaces);
                const append_error_index = shouldAppendError(args_without_spaces);
                const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                if (file_name) {
                    if (output_index !== -1) {
                        redirectOutput(file_name, content);
                    } else if (append_index !== -1) {
                        appendOutput(file_name, content);
                        return { stdout: "", stderr: "" };
                    }
                } else {
                    return { stdout: `${content}\n`, stderr: "" };
                }
            } catch (error) {
                const output_index = shouldRedirectOutput(args_without_spaces);
                const error_index = shouldRedirectError(args_without_spaces);
                const append_index = shouldAppendOutput(args_without_spaces);
                const append_error_index = shouldAppendError(args_without_spaces);
                const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                if (file_name) {
                    if (append_error_index !== -1) {
                        appendOutput(file_name, error instanceof Error ? error.message : "Error occurred!");
                        return { stdout: "", stderr: "" };
                    } else if (error_index !== -1) {
                        redirectOutput(file_name, error instanceof Error ? error.message : "Error occurred!");
                        return { stdout: "", stderr: "" };
                    }
                }
            }
            break;
        }

        //pwd command
        case "pwd": {
            const pwd = process.cwd();
            if (pwd) {
                const output_index = shouldRedirectOutput(args_without_spaces);
                const error_index = shouldRedirectError(args_without_spaces);
                const append_index = shouldAppendOutput(args_without_spaces);
                const append_error_index = shouldAppendError(args_without_spaces);
                const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                if (file_name) {
                    if (output_index !== -1) {
                        redirectOutput(file_name, pwd);
                        return { stdout: "", stderr: "" };
                    } else if (append_index !== -1) {
                        appendOutput(file_name, pwd);
                        return { stdout: "", stderr: "" };
                    }
                } else {
                    return { stdout: `${pwd}\n`, stderr: "" };
                }
            }
            break;
        }

        //cd command
        case "cd": {
            let new_dir = args_without_spaces[0] || "";

            if (new_dir === "~") {
                new_dir = os.homedir();
            }

            const new_path = path.resolve(process.cwd(), new_dir);
            try {
                const res = fs.statSync(new_path).isDirectory();
                if (res) {
                    process.chdir(new_path);
                }
            } catch (error) {
                const error_message = `cd: ${new_dir}: No such file or directory`;
                const output_index = shouldRedirectOutput(args_without_spaces);
                const error_index = shouldRedirectError(args_without_spaces);
                const append_index = shouldAppendOutput(args_without_spaces);
                const append_error_index = shouldAppendError(args_without_spaces);
                const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                if (file_name) {
                    if (error_index !== -1) {
                        redirectOutput(file_name, error_message);
                        return { stdout: "", stderr: "" };
                    } else if (append_error_index !== -1) {
                        appendOutput(file_name, error_message);
                        return { stdout: "", stderr: "" };
                    }
                } else {
                    process.stdout.write(error_message + "\n");
                }
            }
            break;
        }

        //cat command
        case "cat": {
            const output_index = shouldRedirectOutput(args_without_spaces);
            const error_index = shouldRedirectError(args_without_spaces);
            const append_index = shouldAppendOutput(args_without_spaces);
            const append_error_index = shouldAppendError(args_without_spaces);
            const files = filterRedirectionArg(args_without_spaces, output_index, error_index, append_index, append_error_index);
            let content = "";
            if (files.length === 0) {
                content = stdinData || "";
            } else {
                for (const file of files) {
                    try {
                        content += fs.readFileSync(file, "utf-8");
                    } catch (error) {
                        const error_message = `cat: ${file}: No such file or directory`;
                        const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                        if (error_index !== -1 && file_name) {
                            redirectOutput(file_name, error_message);
                            return { stdout: content.length > 0 ? content : error_message, stderr: "" };
                        } else if (append_error_index !== -1 && file_name) {
                            appendOutput(file_name, error_message);
                            return { stdout: "", stderr: "" };
                        } else {
                            process.stdout.write(error_message + "\n");
                        }
                    }
                }
            }
            const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
            if (output_index !== -1 && file_name) {
                redirectOutput(file_name, content);
                return { stdout: "", stderr: "" };
            } else if (append_index !== -1 && file_name) {
                appendOutput(file_name, content);
                return { stdout: "", stderr: "" };
            } else {
                return { stdout: content.toString(), stderr: "" };
            }
        }

        //history command
        case "history": {
            let arr: string[] = []
            if (args_without_spaces.length > 0) {
                if (args_without_spaces[0] === "-r") {
                    let file_name = args_without_spaces[1]
                    populateHistory(file_name);
                } else if (args_without_spaces[0] === "-w") {
                    let file_name = args_without_spaces[1]
                    if (file_name) {
                        writeHistoryToFile(file_name)
                    }
                }
                else if (args_without_spaces[0] === "-a") {
                    let file_name = args_without_spaces[1]
                    if (file_name) {
                        appendHistoryToFile(file_name)
                    }
                }
                else {
                    let number = Number(args_without_spaces[0])
                    arr = history.slice(-number).map((element) => `    ${element.id} ${element.command}`);
                }
            } else {
                arr = history.map((element) => `    ${element.id} ${element.command}`);
            }
            //we need to the extra "\n" because the arr.join("\n") does not add a new line to the last element and that makes the last element disappear since the rl.prompt and the last element bleed into the same line
            const stdout = arr.length > 0 ? arr.join("\n") + "\n" : "";
            return { stdout, stderr: "" };
        }

        //check and execute external commands
        default: {
            const output_index = shouldRedirectOutput(args_without_spaces);
            const error_index = shouldRedirectError(args_without_spaces);
            const append_index = shouldAppendOutput(args_without_spaces);
            const append_error_index = shouldAppendError(args_without_spaces);
            let filtered_args = filterRedirectionArg(args_without_spaces, output_index, error_index, append_index, append_error_index);
            try {
                const full_path = getFullPath(command);
                if (full_path) {
                    const content = execFileSync(command, filtered_args, { stdio: ['pipe', 'pipe', 'pipe'], input: stdinData });
                    const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                    if (output_index !== -1 && file_name) {
                        redirectOutput(file_name, content.toString());
                        return { stdout: "", stderr: "" };
                    } else if (append_index !== -1 && file_name) {
                        appendOutput(file_name, content.toString());
                        return { stdout: "", stderr: "" };
                    } else {
                        return { stdout: content.toString(), stderr: "" };
                    }
                } else {
                    const message = `${command}: command not found`;
                    const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                    if (error_index !== -1 && file_name) {
                        redirectOutput(file_name, message);
                        return { stdout: "", stderr: "" };
                    } else if (append_error_index !== -1 && file_name) {
                        appendOutput(file_name, message);
                        return { stdout: "", stderr: "" };
                    } else {
                        process.stdout.write(message + "\n");
                    }
                }
            } catch (error) {
                const message = error instanceof Error ? 'stderr' in error ? String(error.stderr) : error.message : "";
                const file_name = getFileName(args_without_spaces, output_index, error_index, append_index, append_error_index);
                if (error_index !== -1 && file_name) {
                    redirectOutput(file_name, message);
                    return { stdout: "", stderr: "" };
                } else if (append_error_index !== -1 && file_name) {
                    appendOutput(file_name, message);
                    return { stdout: "", stderr: "" };
                } else if (append_index !== -1 && file_name) {
                    appendOutput(file_name, "");
                    return { stdout: message, stderr: "" };
                }
            }
            break;
        }
    }

    return { stdout: "", stderr: "" };
}