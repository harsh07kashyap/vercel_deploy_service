import express from "express"
import { createClient } from "redis"
// import {commandOptions} from "redis"
import { downloadS3Folder, copyFinalDist } from "./aws"
import {buildProject} from "./utils"
const subscriber=createClient({
    socket: {
    host: "127.0.0.1",
    port: 6379,
}},
)
subscriber.connect()

const publisher=createClient({
    socket: {
    host: "127.0.0.1",
    port: 6379,
}},)
publisher.connect()


async function main(){
    console.log("Worker started, waiting for jobs...");
    while(1){
        console.log("entered while loop...");
        const response=await subscriber.brPop(
            'build-queue',0
        );
        if (!response) {
            console.log("Queue empty, waiting...");
            continue;
        }
        const id=response.element;
        // console.log("Job received:", response.element);
        await downloadS3Folder(`output/${response.element}/`);
        await buildProject(response.element);
        await copyFinalDist(response.element);
        publisher.hSet("status",id,"deployed")
        console.log("All deployment process completed for job:", id);
    }
}
main();