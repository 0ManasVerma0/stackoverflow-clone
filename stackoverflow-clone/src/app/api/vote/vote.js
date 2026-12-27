import { NextResponse, NextRequest } from "next/server";
import { databases, users } from "@/models/server/config";
import { ID, Query } from "node-appwrite";
import { useAuthStore } from "@/store/auth";
import { answerCollection, db, questionCollection, voteCollection } from "@/models/name";


export async function POST(request) {
    try {
        const { voteById, voteStatus, type, typeId } = await request.json();
        const response = await databases.getDocument(db, voteCollection, [
            Query.equal("type", type),
            Query.equal("typeId", typeId),
            Query.equal("voteById", voteById)
        ])

        if (response.document.length > 0) {
            await databases.getDocument(db, voteCollection, response.document[0].$id)
            //decrease the reputation of question/answer author
            const questionOranswer = await databases.getDocument(
                db,
                type === "question" ? questionCollection : answerCollection,
                typeId
            )
            const authorPrefs = await users.getPrefs(questionOranswer.authorId)
            await users.updatePrefs(questionOranswer.authorId, {
                reputation:
                    response.document[0].voteStatus === "upvoted"
                        ? Number(authorPrefs.reputation) - 1
                        : Number(authorPrefs.reputation) + 1
            })

            //if previous vote does not exists or voteStatus is changed
            if (response.document[0]?.voteStatus !== voteStatus) {
                const doc = databases.getDocument(db, voteCollection, ID.unique(), {
                    type,
                    typeId,
                    voteStatus,
                    voteById
                })
                //increase/decrease the reputation of the author accordingly
                const questionOranswer = await databases.getDocument(db,
                    type === "question" ? questionCollection : answerCollection,
                    typeId
                )
                const authorPrefs = await users.getPrefs(questionOranswer.authorId);
                //if vote was present
                if (response.documents[0]) {
                    await users.updatePrefs(questionOranswer.authorId, {
                        reputation:
                            // that means prev vote was "upvoted" and new value is "downvoted" so we have to decrease the reputation
                            response.documents[0].voteStatus === "upvoted"
                                ? Number(authorPrefs.reputation) - 1
                                : Number(authorPrefs.reputation) + 1,
                    });
                } else {
                    await users.updatePrefs(questionOranswer.authorId, {
                        reputation:
                            // that means prev vote was "upvoted" and new value is "downvoted" so we have to decrease the reputation
                            voteStatus === "upvoted"
                                ? Number(authorPrefs.reputation) + 1
                                : Number(authorPrefs.reputation) - 1,
                    });
                }

                const [upvotes, downvotes] = await Promise.all([
                    databases.listDocuments(db, voteCollection, [
                        Query.equal("type", type),
                        Query.equal("typeId", typeId),
                        Query.equal("voteStatus", "upvoted"),
                        Query.equal("votedById", votedById),
                        Query.limit(1), // for optimization as we only need total
                    ]),
                    databases.listDocuments(db, voteCollection, [
                        Query.equal("type", type),
                        Query.equal("typeId", typeId),
                        Query.equal("voteStatus", "downvoted"),
                        Query.equal("votedById", votedById),
                        Query.limit(1), // for optimization as we only need total
                    ]),
                ]);

                return NextResponse.json(
                    {
                        data: { document: doc, voteResult: upvotes.total - downvotes.total },
                        message: response.documents[0] ? "Vote Status Updated" : "Voted",
                    },
                    {
                        status: 201,
                    }
                );
            }

            const [upvotes, downvotes] = await Promise.all([
                databases.listDocuments(db, voteCollection, [
                    Query.equal("type", type),
                    Query.equal("typeId", typeId),
                    Query.equal("voteStatus", "upvoted"),
                    Query.equal("votedById", votedById),
                    Query.limit(1), // for optimization as we only need total
                ]),
                databases.listDocuments(db, voteCollection, [
                    Query.equal("type", type),
                    Query.equal("typeId", typeId),
                    Query.equal("voteStatus", "downvoted"),
                    Query.equal("votedById", votedById),
                    Query.limit(1), // for optimization as we only need total
                ]),
            ]);

            return NextResponse.json(
                {
                    data: {
                        document: null, voteResult: upvotes.total - downvotes.total
                    },
                    message: "Vote Withdrawn",
                },
                {
                    status: 200,
                }
            );

        }



    } catch (error) {
        return NextResponse.json(
            { message: error?.message || "Error deleting the message" },
            { status: error?.status || error?.code || 500 }
        )
    }
}