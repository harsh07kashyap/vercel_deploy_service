// import {S3} from "aws-sdk"
import path from "node:path";
import { readFile } from "node:fs/promises";
import fs from "fs";
import {getAllFiles} from "./file"
import {
  S3Client,
  CreateBucketCommand,
  PutObjectCommand,
  ListObjectsV2Command,
  CopyObjectCommand,
  GetObjectCommand,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { writeFileSync } from "node:fs";
const bucketName = "vercel-updated";


const s3Client = new S3Client({
  region: "auto", // Cloudflare R2 requires this
  endpoint: "https://be0c8b69d9737aae917e7485648271e6.r2.cloudflarestorage.com",
  credentials: {
    accessKeyId: "b9215c0161a3d676e2ae0b08445ea87d",
    secretAccessKey:
      "b4df419eff61ddaed2f20be5e34f5c5ad94c255def4151efb7d87a773d8e7f44",
  },
});

// const s3Client=new S3({
//     accessKeyId:"b9215c0161a3d676e2ae0b08445ea87d",
//     secretAccessKey:"b4df419eff61ddaed2f20be5e34f5c5ad94c255def4151efb7d87a773d8e7f44",
//     endpoint:"https://be0c8b69d9737aae917e7485648271e6.r2.cloudflarestorage.com"
// })

// const s3Client=new S3Client({
//     accessKeyId:"b9215c0161a3d676e2ae0b08445ea87d",
//     secretAccessKey:"b4df419eff61ddaed2f20be5e34f5c5ad94c255def4151efb7d87a773d8e7f44",
//     endpoint:"https://be0c8b69d9737aae917e7485648271e6.r2.cloudflarestorage.com"
// })


async function listAllObjects(prefix: string) {
  let allContents: any[] = [];
  let continuationToken: string | undefined = undefined;

  do {
    const response = await s3Client.send(
      new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      })
    ) as any;

    if (response.Contents) {
      allContents.push(...response.Contents);
    }

    continuationToken = response.NextContinuationToken;
  } while (continuationToken);

  return allContents;
}


export async function downloadS3Folder(prefix: string) {

  // ✅ PRODUCTION LISTING (Fetch ALL objects, not just first 1000)
  const contents = await listAllObjects(prefix);

  console.log("Total files found:", contents.length);

  if (!contents || contents.length === 0) {
    console.log("No files found in folder.");
    return;
  }

  for (const content of contents) {
    if (!content.Key) continue;

    // ✅ Skip node_modules folder
    if (content.Key.includes("node_modules")) {
      console.log("Skipping node_modules file:", content.Key);
      continue;
    }

    const obj = await s3Client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: content.Key,
      })
    );

    if (!obj.Body) {
      console.log("No body found for:", content.Key);
      continue;
    }

    // ✅ Save file locally
    const filePath = path.join(__dirname, content.Key);

    // Ensure folders exist
    fs.mkdirSync(path.dirname(filePath), { recursive: true });

    fs.writeFileSync(
      filePath,
      Buffer.from(await obj.Body.transformToByteArray())
    );

    console.log("Downloaded:", content.Key);
  }

  console.log("Files downloaded successfully ✅");
}



async function uploadFile(filename:string,localFilePath:string){
  const fileContent=fs.readFileSync(localFilePath)
  const key=filename.replace(/\\/g,"/")
  console.log("Uploading file:",localFilePath)
  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: fileContent
    }),
  );
}

export function copyFinalDist(id:string){
  const folderPath=path.join(__dirname,`output/${id}/dist`)
  const allFiles = getAllFiles(folderPath);
  allFiles.forEach(file=>{
    uploadFile(`dist/${id}/`+file.slice(folderPath.length+1),file);
  })
}