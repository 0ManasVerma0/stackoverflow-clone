import { Query } from "appwrite";
import { databases } from "@/models/client/config";
import { db, voteCollection } from "@/models/name";

export async function getVoteSummaries(type, targetIds, voterId) {
  const ids = [...new Set(targetIds)];
  if (ids.length === 0) return {};

  const response = await databases.listDocuments(db, voteCollection, [
    Query.equal("type", type),
    Query.equal("typeId", ids),
    Query.limit(5000),
  ]);
  const summaries = Object.fromEntries(ids.map((id) => [id, { score: 0, vote: null }]));

  response.documents.forEach((document) => {
    const summary = summaries[document.typeId];
    if (!summary) return;
    summary.score += document.voteStatus === "upvoted" ? 1 : -1;
    if (document.votedById === voterId) summary.vote = document.voteStatus;
  });
  return summaries;
}
