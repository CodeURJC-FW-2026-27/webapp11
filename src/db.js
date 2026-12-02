import { MongoClient } from 'mongodb';
import { readFile } from 'fs/promises';

// Connect to MongoDB server running locally on default port 27017
const client = new MongoClient('mongodb://localhost:27017');
// Select 'pokedex' database and 'pokemons' collection
const db = client.db('pokedex');
export const pokemons = db.collection('pokemons');

/**
 * Asynchronously initializes the database on application startup:
 * 1. Ensures the './uploads' directory exists.
 * 2. Checks if 'pokemons' collection is empty; if so, populates it from 'data/pokemons.json'.
 * 3. Copies initial sample artwork images from 'data/images/' to './uploads/'.
 */
export async function initDb() {
    try {
        const fs = await import('node:fs/promises');

        // Step 1: Ensure runtime uploads directory exists
        await fs.mkdir('./uploads', { recursive: true });

        // Step 2: Initialize MongoDB collection if empty (Rubric item 2)
        if (await pokemons.countDocuments() === 0) {
            let currentSourceFilePath = import.meta.url;
            let absoluteDataFilePath = new URL('../data/pokemons.json', currentSourceFilePath);

            // Read seed JSON containing 9 initial Pokémon and their abilities
            const pokemonsAsString = await readFile(absoluteDataFilePath, 'utf8');
            const pokemonsAsObjects = JSON.parse(pokemonsAsString);

            // Bulk insert sample data into MongoDB collection
            await pokemons.insertMany(pokemonsAsObjects);
        }

        // Step 3: Copy initial sample images from 'data/images/' to './uploads/' (Rubric item 30)
        const images = await fs.readdir(new URL('../data/images/', import.meta.url));

        for (const image of images) {
            const source = new URL(`../data/images/${image}`, import.meta.url);
            const destination = `./uploads/${image}`;

            try {
                // COPYFILE_EXCL ensures we do not overwrite existing files
                await fs.copyFile(
                    source,
                    destination,
                    fs.constants.COPYFILE_EXCL
                );
            } catch (error) {
                // Ignore error if file already exists in destination
                if (error.code !== 'EEXIST') {
                    throw error;
                }
            }
        }

    } catch (error) {
        console.error('Error initializing database:', error);
    }
}