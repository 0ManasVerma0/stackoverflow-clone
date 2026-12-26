import { Client, Avatars, Storage, Databases, Storage, Users } from 'node-appwrite';
import env from '@/app/env';

const client = new Client()
    .setEndpoint(env.appwrite.endpoint)
    .setProject(env.appwrite.projectId)
    .setKey(env.appwrite.apiKey);

const databases = new Databases(client);
const avatars = new Avatars(client);
const storage = new Storage(client);
const users = new Users(client)

export {databases, avatars, storage, client, users}
