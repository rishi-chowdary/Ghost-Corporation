import { Client, ClientOptions, Collection } from "discord.js";
export interface BotCommand {
    data: {
        name: string;
        description: string;
        toJSON: () => any;
    };
    execute: (interaction: any) => Promise<void>;
}
export declare class GhostClient extends Client {
    commands: Collection<string, BotCommand>;
    constructor(options?: ClientOptions);
    loadEvents(): Promise<void>;
    loadCommands(): Promise<void>;
}
export default GhostClient;
