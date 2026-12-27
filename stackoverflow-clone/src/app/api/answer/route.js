import { answerCollection } from "@/models/name";
import { databases } from "@/models/server/config";
import { NextResponse, NextRequest } from "next/server";
import { ID } from "node-appwrite";
import { useAuthStore } from "@/store/auth";

export async function POST(request) {
    try {
        const { questionId, answer, authorId } = await request.json();
        const response = await databases.createDocument(db, answerCollection, ID.unique(), {
            content: answer,
            authorId: authorId,
            questionId: questionId
        })

        //Increase author reputation
        const prefs = await users.getPrefs(authorId)
        await users.updatePrefs(authorId, {
            reputation: Number(prefs.reputation + 1)
        })
        return NextResponse.json(response, { status: 201 })

    } catch (error) {
        return NextResponse.json({ error: error?.message || "Error creating answer" }, { status: error?.status || error?.code || 500 })
    }
}

export async function DELETE(request) {
    try {
        const { answerId } = await request.json()
        const answer = await databases.getDocument(db, answerCollection, answerId)
        const response = await databases.deleteDocument(db, answerCollection, answerId)

        //decrease the reputation
        const prefs = await users.getPrefs(answer.authorId)
        await users.updatePrefs(answer.authorId, {
            reputation: Number(prefs.reputation) - 1
        })

        return NextResponse.json(
            { data: response },
            { status: 200 }
        )

    } catch (error) {
        return NextResponse.json({ error: error?.message || "Error deleting answer" }, { status: error?.status || error?.code || 500 })
    }
}