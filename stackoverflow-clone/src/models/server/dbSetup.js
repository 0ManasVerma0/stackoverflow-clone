import { db } from "../name";
import createQuestionCollection from "./question.collection.js";
import createAnswerCollection from "./answer.collection.js";
import createCommentCollection from "./comment.collection.js";
import createVoteCollection from "./vote.collection.js";

import { databases } from "./config";

export default async function getOrCreateDb(){
    try {
        await databases.get(db)
        console.log("Database connected")
    } catch (error) {
        try {
            await databases.create(db, db)
            console.log("Database created")
            //create collections
            await Promise.all([
                createQuestionCollection(),
                createAnswerCollection(),
                createCommentCollection(),
                createVoteCollection()
            ])
            console.log("Collections created")
            console.log("Database connected")
        } catch (error) {
            console.log("error creating database or collection", error)
        }
    }
    return databases
}