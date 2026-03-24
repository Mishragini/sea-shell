import path from "path"
import fs from "fs"
import { built_in_commands, isExecutable, path_dirs } from "./common"

let tabpress_count = 0;

const getLCP = (res: string[]) => {
    let lcp = [res[0]?.trim()];
    const lcp_len = lcp[0]?.length;
    for (const match of res.slice(1)) {
        if (match.trim().length === lcp_len) { lcp.push(match.trim()) }
    }
    return lcp;
}

const checkPathForAutocompletion = (prefix: string) => {
    const result: string[] = []
    for (const dir of path_dirs) {
        try {
            //read the files in the path directory
            const files = fs.readdirSync(dir)
            const matches = files.filter((file) => file.startsWith(prefix))
            for (const match of matches) {
                const full_path = path.join(dir, match)
                const executable = isExecutable(full_path)
                if (executable) {
                    result.push(match + " ")
                }
            }
        } catch (error) {
            //skip directories that can't be read
            continue;
        }

    }
    return result
}

const autoCompleteFileName = (prefix: string) => {
    let res = []
    try {
        const cwd = process.cwd()
        const files = fs.readdirSync(cwd, { recursive: true }) as string[]
        for (const file of files) {
            if (file.startsWith(prefix) || !prefix) {
                //checking if it is directory to include path sep
                if (fs.statSync(file).isDirectory()) {
                    res.push(file + path.sep)
                } else {
                    res.push(file + " ")
                }
            }
        }
    } catch (error) {
    }
    return res.sort();
}

const autoCompletor = (str: string) => {
    const endsWithSpace = str.endsWith(" ")
    const args = str.trim().split(" ")
    const str_to_autocomplete = args[args.length - 1] || ""
    tabpress_count++;
    const current_count = tabpress_count;
    let result: string[] = []

    //handling filename completion
    if (args.length > 1 || endsWithSpace) {
        result = endsWithSpace ? autoCompleteFileName("") : autoCompleteFileName(str_to_autocomplete)
        let new_res: string[] = []
        result.forEach((res) => {
            let prefix;
            if (args.length === 1) {
                prefix = args[0]
            } else {
                prefix = args.slice(0, args.length - 1).join(" ");
            }
            new_res.push(prefix + " " + res)
        })
        if (result.length === 1 || (result.length > 0 && endsWithSpace)) {
            result = new_res
            tabpress_count = 0;
            return [[result[0]], str]
        }
        else {
            if (current_count === 2) {
                //manually handling the output the completor of nodejs  was adding empty new lines
                process.stdout.write(`\n${result.join(" ")} \n\$ ${str}`);
                //this return should not print anything right???
                return [[], str];
            } else {
                process.stdout.write("\x07");
                if (result.length > 1) {
                    const normalised_res = result.sort().map((res) => {
                        try {
                            if (res.trim().endsWith(path.sep)) return res.slice(0, res.length - 1)
                            else if (fs.statSync(path.resolve(process.cwd(), res.trim())).isFile()) {
                                return res.replace(path.extname(res), '')
                            }
                            else return res
                        } catch (error) {
                            return res
                        }
                    })
                    const lcp = getLCP(normalised_res)
                    if (lcp.length === 1) {
                        tabpress_count = 0;
                        return [[args.slice(0, args.length - 1).join(" ") + " " + lcp[0]?.trim()], str]
                    }
                }
                return [[], str]
            }
        }
    }
    //commad completion
    else {
        const built_in_res = built_in_commands.filter((val) => val.startsWith(str_to_autocomplete))
        result = built_in_res.length > 0 ? built_in_res : checkPathForAutocompletion(str_to_autocomplete);
        if (result.length > 0) {
            if (result.length === 1) {
                tabpress_count = 0;
                return [result.sort(), str]
            } else {
                if (current_count === 2) {
                    tabpress_count = 0;
                    //manually handling the output the completor of nodejs  was adding empty new lines
                    process.stdout.write(`\n${result.sort().join(" ")}`)
                    process.stdout.write(`\n\$ ${str}`)
                    return [[], str]
                } else {
                    process.stdout.write("\x07");
                    const lcp = getLCP(result.sort())
                    if (lcp.length === 1) {
                        tabpress_count = 0;
                        return [[lcp[0]], str]
                    } else {
                        //process.stdout.write(`\n${lcp.join(" ")}`)
                        //process.stdout.write(`\n\$ ${str}`)
                        return [[], str]
                    }
                }
            }
        }
        else {
            //bell returned in the array doesn't work
            process.stdout.write("\x07");
            tabpress_count = 0;
            return [[str], str]
        }
    }
}

export { autoCompletor }