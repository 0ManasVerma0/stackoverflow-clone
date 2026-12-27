import { NextResponse } from "next/server";
import { Account, Client, ID, Permission, Query, Role } from "node-appwrite";
import env from "@/app/env";
import { answerCollection, db, questionCollection, voteCollection } from "@/models/name";
import { databases } from "@/models/server/config";

const targetCollections = {
  question: questionCollection,
  answer: answerCollection,
};

function respondWithError(error) {
  const status = Number(error?.code || error?.status || 500);
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "Could not save your vote." },
    { status: status >= 400 && status < 600 ? status : 500 }
  );
}

export async function POST(request) {
  const jwt = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!jwt) {
    return NextResponse.json({ error: "Log in to vote." }, { status: 401 });
  }

  try {
    const authClient = new Client()
      .setEndpoint(env.appwrite.endpoint)
      .setProject(env.appwrite.projectId)
      .setJWT(jwt);
    const user = await new Account(authClient).get();
    const { type, typeId, voteStatus } = await request.json();

    if (!targetCollections[type] || typeof typeId !== "string" || !typeId ||
      !["upvoted", "downvoted"].includes(voteStatus)) {
      return NextResponse.json({ error: "Provide a valid vote target and direction." }, { status: 400 });
    }

    const target = await databases.getDocument(db, targetCollections[type], typeId);
    if (target.authorId === user.$id) {
      return NextResponse.json({ error: "You can’t vote on your own post." }, { status: 403 });
    }

    const query = [Query.equal("type", type), Query.equal("typeId", typeId), Query.limit(5000)];
    const currentVotes = await databases.listDocuments(db, voteCollection, query);
    const existingVote = currentVotes.documents.find((vote) => vote.votedById === user.$id);
    let nextVote = voteStatus;

    if (existingVote?.voteStatus === voteStatus) {
      await databases.deleteDocument(db, voteCollection, existingVote.$id);
      nextVote = null;
    } else if (existingVote) {
      await databases.updateDocument(db, voteCollection, existingVote.$id, { voteStatus });
    } else {
      await databases.createDocument(db, voteCollection, ID.unique(), {
        type,
        typeId,
        voteStatus,
        votedById: user.$id,
      }, [
        Permission.read(Role.any()),
        Permission.update(Role.user(user.$id)),
        Permission.delete(Role.user(user.$id)),
      ]);
    }

    const updatedVotes = await databases.listDocuments(db, voteCollection, query);
    const voteResult = updatedVotes.documents.reduce(
      (score, vote) => score + (vote.voteStatus === "upvoted" ? 1 : -1),
      0
    );

    return NextResponse.json({
      data: { voteResult, vote: nextVote },
      message: existingVote ? "Vote updated." : "Vote recorded.",
    });
  } catch (error) {
    return respondWithError(error);
  }
}
