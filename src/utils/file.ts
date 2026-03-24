import path from "path"
import { isExecutable, path_dirs } from "./common";

const getFullPath = (command: string) => {
    let full_path = "";

    for (const dir of path_dirs) {
        full_path = path.join(dir, command);
        //check if the file exists and is executable
        const executable = isExecutable(full_path)
        if (executable) {
            return full_path
        }
    }
}

export { getFullPath }