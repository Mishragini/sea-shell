import path from "path"
import os from "os"
import fs from "fs"

const built_in_commands = ["echo ", "type ", "exit ", "pwd ", "cd ", "history "];

//process.env.PATH is the system `PATH` environment variable — a colon-separated list of directories where the OS looks for executables
const path_dirs = process.env.PATH?.split(path.delimiter) || [];

const isExecutable = (full_path: string) => {
    //if the platform is windows
    if (os.platform() === "win32") {
        const exts = process.env.PATHEXT?.split(path.delimiter) || [];
        if (exts.some(ext => path.extname(full_path).toLowerCase() === ext.toLowerCase())) {
            return true;
        }
    } else {
        //check if the file exists
        //fs.accessSync throws if the file isn't executable, but if not catched ,  the loop stops instead of continuing to the next directory.
        try {
            if (fs.existsSync(full_path)) {
                //check if the file is executable
                fs.accessSync(full_path, fs.constants.X_OK);
                return true;
            }
        } catch (error) {
            return false
        }
    }
}

export { built_in_commands, path_dirs, isExecutable }