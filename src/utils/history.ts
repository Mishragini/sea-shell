import fs from "fs";
import path from "path";

interface HistoryEntry {
    id: number,
    command: string
}

let history: HistoryEntry[] = []

const hist_file = process.env.HISTFILE!

let last_appended_history_index = 0;
const populateHistory = (file_name: string = hist_file) => {
    if (file_name) {
        if (fs.existsSync(file_name)) {
            const content_arr = fs.readFileSync(file_name).toString().split("\n").filter(Boolean)
            last_appended_history_index = content_arr.length
            content_arr.forEach((element, index) => {
                history.push({ id: index + 1, command: element })
            })
        }
    }
}

const writeHistoryToFile = (file_name: string = hist_file) => {
    if (!fs.existsSync(file_name)) {
        fs.mkdirSync(path.dirname(file_name), { recursive: true })
    }
    let content = ""
    history.forEach((element) => {
        content += element.command + "\n";
    })
    fs.writeFileSync(file_name, content)
}

const appendHistoryToFile = (file_name: string = hist_file) => {
    if (!fs.existsSync(file_name)) {
        fs.mkdirSync(path.dirname(file_name), { recursive: true })
    }
    let content = ""
    history.slice(last_appended_history_index).forEach((element) => {
        content += element.command + "\n";
    })
    fs.appendFileSync(file_name, content)
    last_appended_history_index = history.length
}


export {history,hist_file,populateHistory,writeHistoryToFile,appendHistoryToFile}