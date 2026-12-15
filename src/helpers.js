import { POKEMON_TYPES } from './constants.js';

// ============================================================================
// CENTRALIZED ERROR RENDERING HELPER (Rubric Items 8, 28)
// ============================================================================
export function renderError(res, statusCode, { formName, title, errorType, message, errors, actionUrl, actionText }) {
    return res.status(statusCode).render('error', {
        pageTitle: title,
        isDynamic: true,
        iconClass: 'fa-circle-exclamation text-danger',
        formName,
        title,
        badgeClass: 'bg-danger text-white',
        errorType,
        message,
        hasErrorDetails: Array.isArray(errors) && errors.length > 0,
        errorDetails: errors || [],
        actionUrl,
        actionText,
        backUrl: '/',
        backText: 'Volver a la Pokédex'
    });
}

// ----------------------------------------------------------------------------
// FORM DATA EXTRACTION HELPER FOR POKÉMON
// ----------------------------------------------------------------------------
export function parsePokemonFormData(req, existingPokemon) {
    let selectedType = POKEMON_TYPES[req.body.type];

    return {
        name: req.body.name,
        pokedexNumber: Number(req.body.pokedexNumber),
        formattedNumber: String(req.body.pokedexNumber).padStart(4, '0'),
        type: req.body.type,
        typeLabel: selectedType?.label || '',
        typeIcon: selectedType?.icon || '',
        generation: Number(req.body.generation),
        height: Number(req.body.height),
        weight: Number(req.body.weight),
        description: req.body.description,
        image: req.file ? req.file.filename : existingPokemon?.image,
        abilities: existingPokemon?.abilities || []
    };
}

// ----------------------------------------------------------------------------
// FORM DATA EXTRACTION HELPER FOR ABILITIES / MOVES
// ----------------------------------------------------------------------------
export function parseAbilityFormData(req, existingAbility) {
    let selectedType = POKEMON_TYPES[req.body.type?.toLowerCase()];

    return {
        id: existingAbility?.id || req.body.id || String(Date.now()),
        name: req.body.name,
        type: req.body.type,
        typeLabel: selectedType?.label || existingAbility?.typeLabel || req.body.type,
        typeIcon: selectedType?.icon || existingAbility?.typeIcon || '',
        category: req.body.category,
        power: Number(req.body.power),
        accuracy: Number(req.body.accuracy),
        pp: Number(req.body.pp),
        description: req.body.description,
        iconClass: existingAbility?.iconClass || 'fa-solid fa-bolt text-warning',
        image: req.file ? req.file.filename : (existingAbility?.image || 'abilities.svg'),
        imageUploaded: req.file ? true : (existingAbility?.imageUploaded || false)
    };
}