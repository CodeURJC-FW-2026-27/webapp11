import { pokemons } from './db.js';

// ============================================================================
// SERVER-SIDE VALIDATION FOR POKÉMON (Rubric Items 6, 7)
// ============================================================================
export async function validatePokemon(pokemon, originalId) {
    let errors = [];

    // 1. Name validation: required and must begin with an uppercase letter
    if (!pokemon.name?.trim()) {
        errors.push("El nombre del Pokémon es obligatorio");
    }

    if (pokemon.name?.trim() && !/^[A-ZÁÉÍÓÚÑ]/.test(pokemon.name.trim())) {
        errors.push("El nombre del Pokémon debe comenzar por mayúscula");
    }

    // 2. Type validation: required
    if (!pokemon.type) {
        errors.push("El tipo del Pokémon es obligatorio");
    }

    // 3. Description validation: required and bounded between 10 and 500 characters
    if (!pokemon.description?.trim()) {
        errors.push("La descripción es obligatoria");
    }

    if (pokemon.description?.trim() &&
        (pokemon.description.trim().length < 10 ||
        pokemon.description.trim().length > 500)) {
        errors.push("La descripción debe tener entre 10 y 500 caracteres");
    }

    // 4. Image presence check: required
    if (!pokemon.image) {
        errors.push("La imagen es obligatoria");
    }

    // 5. Pokédex number: must be a positive integer
    if (!Number.isInteger(pokemon.pokedexNumber) || pokemon.pokedexNumber <= 0) {
        errors.push("El número de Pokédex debe ser un entero positivo");
    }

    // 6. Generation: integer between 1 and 9
    if (!Number.isInteger(pokemon.generation) || pokemon.generation < 1 || pokemon.generation > 9) {
        errors.push("La generación debe estar entre 1 y 9");
    }

    // 7. Height: finite number between 0.1 and 100 meters
    if (!Number.isFinite(pokemon.height) || pokemon.height < 0.1 || pokemon.height > 100) {
        errors.push("La altura debe estar entre 0.1 y 100 metros");
    }

    // 8. Weight: finite number between 0.1 and 1000 kg
    if (!Number.isFinite(pokemon.weight) || pokemon.weight < 0.1 || pokemon.weight > 1000) {
        errors.push("El peso debe estar entre 0.1 y 1000 kg");
    }

    // 9. Check duplicate Pokédex number in MongoDB (excluding self if editing)
    if (Number.isInteger(pokemon.pokedexNumber) && pokemon.pokedexNumber > 0) {
        const existingNumber = await pokemons.findOne({
            pokedexNumber: pokemon.pokedexNumber,
            _id: { $ne: originalId ?? null }
        });

        if (existingNumber) {
            errors.push("Ya existe un Pokémon con ese número de Pokédex");
        }
    }

    // 10. Check duplicate Pokémon name in MongoDB (case-insensitive, excluding self if editing)
    if (pokemon.name?.trim()) {
        const escapedName = pokemon.name.trim()
            .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        const existingName = await pokemons.findOne({
            name: { $regex: `^${escapedName}$`, $options: 'i' },
            _id: { $ne: originalId ?? null }
        });

        if (existingName) {
            errors.push("Ya existe un Pokémon con ese nombre");
        }
    }

    return errors;
}

// ============================================================================
// SERVER-SIDE VALIDATION FOR ABILITIES / MOVES (Rubric Item 15)
// ============================================================================
export async function validateAbility(pokemonId, ability, originalAbilityId) {
    let errors = [];

    // Required text fields
    if (!ability.name?.trim()) {
        errors.push("El nombre del movimiento es obligatorio");
    }

    if (!ability.type?.trim()) {
        errors.push("El tipo del movimiento es obligatorio");
    }

    if (!ability.category?.trim()) {
        errors.push("La categoría del movimiento es obligatoria");
    }

    if (!ability.description?.trim()) {
        errors.push("La descripción del movimiento es obligatoria");
    }

    // Power: integer between 0 and 5050
    if (!Number.isInteger(ability.power) || ability.power < 0 || ability.power > 5050) {
        errors.push("La potencia debe estar entre 0 y 5050");
    }

    // Accuracy: integer between 30 and 100
    if (!Number.isInteger(ability.accuracy) || ability.accuracy < 30 || ability.accuracy > 100) {
        errors.push("La precisión debe estar entre 30 y 100");
    }

    // PP: integer between 1 and 160
    if (!Number.isInteger(ability.pp) || ability.pp < 1 || ability.pp > 160) {
        errors.push("Los PP deben estar entre 1 y 160");
    }

    // Verify parent Pokémon exists in MongoDB
    const pokemon = await pokemons.findOne({
        pokedexNumber: Number(pokemonId)
    });

    if (!pokemon) {
        errors.push("El Pokémon no existe");
        return errors;
    }

    // Check duplicated ability name within this Pokémon's moves array
    if (hasAbilityName(pokemon, ability.name, originalAbilityId)) {
        errors.push("Ya existe un movimiento con ese nombre en este Pokémon");
    }

    return errors;
}

export function hasAbilityName(pokemon, name, originalAbilityId) {
    if (!name?.trim()) return false;
    const normalizedName = name.trim().toLowerCase();
    return (pokemon.abilities || []).some(item =>
        item.name?.trim().toLowerCase() === normalizedName &&
        (originalAbilityId == null || String(item.id) !== String(originalAbilityId))
    );
}
