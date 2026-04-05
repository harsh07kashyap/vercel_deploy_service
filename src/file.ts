import fs from "fs"
import path from "path"

export const getAllFiles=(folderPath:string)=>{
    let results:string[]=[]
    const allFilesAndFolders=fs.readdirSync(folderPath);
    allFilesAndFolders.forEach(file=>{
        const fullFilePath=path.join(folderPath,file)
        if(fs.statSync(fullFilePath).isDirectory()){
            results=results.concat(getAllFiles(fullFilePath))
        }
        else{
            results.push(fullFilePath)
        }
    });
    return results
}