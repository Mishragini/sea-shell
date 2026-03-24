import { createInterface } from "readline";
import { spawn } from "child_process";
import { Readable } from "stream";
import { populateHistory } from "./utils/history";
import { executeInShell } from "./utils/executeHellper";
import { parseArgs, removeSpaceArgs } from "./utils/argsHandler";
import { built_in_commands } from "./utils/common";
import { autoCompletor } from "./utils/autoComplete";

populateHistory();

const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "$ ",
    completer: autoCompletor
});

rl.prompt();
rl.on("line", async (line) => {
    //piping logic
    const command_segments = line.split(" | ")
    let previous_stdout: Readable | null = null
    if (command_segments.length > 1) {
        command_segments.forEach((segment, index) => {
            const is_last = index === command_segments.length - 1;
            let [command, ...args] = parseArgs(segment)
            const args_without_space = removeSpaceArgs(args)
            let data = "";
            //handling built in commands to run in shell itself
            if (command) {
                if (built_in_commands.includes(`${command} `)) {
                    if (previous_stdout) {
                        previous_stdout.on("data", (chunk) => {
                            data += chunk;
                        });
                        previous_stdout.on('end', () => {
                            let child = executeInShell(command, args_without_space, data)
                            if (child?.stdout) {
                                previous_stdout = Readable.from(child.stdout)
                            }
                            // this should be called when the data has been read from previous_stdout
                            if (is_last && previous_stdout) {
                                previous_stdout.pipe(process.stdout)
                                process.stdout.end(() => {
                                    rl.prompt()
                                })
                            }
                        })
                    } else {
                        let child = executeInShell(command, args)
                        if (child?.stdout) {
                            previous_stdout = Readable.from(child.stdout)
                        }
                        if (is_last && previous_stdout) {
                            previous_stdout.pipe(process.stdout)
                            process.stdout.end(() => {
                                rl.prompt()
                            })
                        }
                    }
                } else {
                    const child = spawn(command, args_without_space)

                    if (previous_stdout) {
                        previous_stdout.pipe(child.stdin)
                    }

                    previous_stdout = child.stdout

                    if (is_last) {
                        child.stdout.pipe(process.stdout)
                        child.on('close', () => {
                            rl.prompt()
                        })
                    }
                }
            }

        })
    }

    else {
        let [command, ...args] = parseArgs(line.trim())
        if (command) {
            let { stdout, stderr, exit } = executeInShell(command, args);
            if (exit) {
                rl.close();
                return;
            }
            (stdout.length > 0) && process.stdout.write(stdout)
        }

        rl.prompt();
    }
});