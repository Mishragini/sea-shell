const removeSpaceArgs = (args: string[]) => {
    return args = args.filter((arg: string) => arg !== " ")

}

const parseArgs = (command: string) => {
    //REPL
    let tokens = []
    let curr_token = ""
    const len = command.length
    for (let i = 0; i < len; i++) {
        let curr_ch = command.charAt(i);
        //single quotes
        if (curr_ch === "'") {
            let next_ch = command.charAt(++i)
            while (next_ch !== "'" && i < len - 1) {
                curr_token += next_ch
                next_ch = command.charAt(++i)
            }
            tokens.push(curr_token);
            curr_token = "";
        }
        //space
        else if (curr_ch === " ") {
            let next_ch = command.charAt(i + 1);

            //handle the part where \ adds ' or "
            if (curr_token.startsWith(`'`) || curr_token.startsWith(`"`)) {
                curr_token += curr_ch;
            }
            //checking for consecutive spaces.
            else if (next_ch === " ") {
                while (next_ch !== " " && i < len - 1) {
                    next_ch = command.charAt(i++);
                }
            } else {
                if (curr_token)
                    tokens.push(curr_token)
                // in order to add a single space for a space
                if (tokens.length > 1)
                    tokens.push(" ")
                curr_token = "";
            }
        }
        //double quotes
        else if (curr_ch === `"`) {
            let next_ch = command.charAt(++i);
            while (next_ch !== `"` && i < len - 1) {
                if (next_ch === "\\") {
                    curr_token += command.charAt(++i);
                } else {
                    curr_token += next_ch;
                }
                next_ch = command.charAt(++i);
            }
            tokens.push(curr_token)
            curr_token = ""
        }
        //backslash
        else if (curr_ch === `\\`) {
            const next_ch = command.charAt(++i);
            curr_token += next_ch;
            if (i === len - 1) {
                tokens.push(curr_token);
                curr_token = ""
            }
        }
        else {
            curr_token += curr_ch;
            //pushing the last string
            if (i === len - 1) {
                tokens.push(curr_token)
                curr_token = "";
            }
        }
    }
    return tokens;
}

export { removeSpaceArgs, parseArgs }