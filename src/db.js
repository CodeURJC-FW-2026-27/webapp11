import { MongoClient } from 'mongodb';
import { readFile } from 'fs/promises';
import fs from 'node:fs/promises';

const client = new MongoClient('mongodb://localhost:27017');
const db = client.db('pokedex');
export const pokemons = db.collection('pokemons');

export async function initDb() {
    try {
        // 1. Ensure runtime uploads directory exists
        await fs.mkdir('./uploads', { recursive: true });

        // 2. Reset collection and populate with all Pokémon from JSON on every startup
        const dataPath = new URL('../data/pokemons.json', import.meta.url);
        const pokemonsAsObjects = JSON.parse(await readFile(dataPath, 'utf8'));

        await pokemons.deleteMany({});
        await pokemons.insertMany(pokemonsAsObjects);

        // 3. Copy initial sample images from 'data/images/' to './uploads/'
        const images = await fs.readdir(new URL('../data/images/', import.meta.url));

        for (const image of images) {
            const source = new URL(`../data/images/${image}`, import.meta.url);
            const destination = `./uploads/${image}`;

            try {
                await fs.copyFile(source, destination, fs.constants.COPYFILE_EXCL);
            } catch (error) {
                if (error.code !== 'EEXIST') {
                    throw error;
                }
            }
        }
    } catch (error) {
        console.error('Error initializing database:', error);
    }
}