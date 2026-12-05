import {
    Client,
    Account,
    TablesDB,
    Storage,
    ID,
    Query
} from "appwrite";

export const APPWRITE_CONFIG = {
    endpoint: import.meta.env.VITE_APPWRITE_ENDPOINT,
    projectId: import.meta.env.VITE_APPWRITE_PROJECT_ID,
    databaseId: import.meta.env.VITE_APPWRITE_DATABASE_ID,

    tables: {
        users: import.meta.env.VITE_TABLE_USERS,
        classes: import.meta.env.VITE_TABLE_CLASSES,
        subjects: import.meta.env.VITE_TABLE_SUBJECTS,
        assignments: import.meta.env.VITE_TABLE_ASSIGNMENTS,
        submissions: import.meta.env.VITE_TABLE_SUBMISSIONS,
        consultations: import.meta.env.VITE_TABLE_CONSULTATIONS
    }
};

export const DATABASE_ID = APPWRITE_CONFIG.databaseId;
export const TABLE_USERS_ID = APPWRITE_CONFIG.tables.users;

const client = new Client()
    .setEndpoint(APPWRITE_CONFIG.endpoint)
    .setProject(APPWRITE_CONFIG.projectId);

export const account = new Account(client);
export const tablesDB = new TablesDB(client);
export const storage = new Storage(client);

export { client, ID, Query };