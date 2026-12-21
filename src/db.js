import { MongoClient } from 'mongodb';
import { readFile } from 'fs/promises';
import fs from 'node:fs/promises';

const client = new MongoClient('mongodb://localhost:27017');
const db = client.db('pokedex');
export const pokemons = db.collection('pokemons');

export async function initDb() {
    try {
        await fs.mkdir('./uploads', { recursive: true });

        if (await pokemons.countDocuments() === 0) {
            const dataPath = new URL('../data/pokemons.json', import.meta.url);
            const pokemonsAsObjects = JSON.parse(await readFile(dataPath, 'utf8'));
            await pokemons.insertMany(pokemonsAsObjects);
        }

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

// Run `mongosh pokedex --eval "db.pokemons.drop()"` to reset the database for testing